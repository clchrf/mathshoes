// 太空任務 pure logic. Two missions with the same controls:
//  加燃料 — make ten (the tank is a vertical ten frame)
//  飛到星球 — add/subtract tens and ones on a vertical 0–100 number line
// Progress = planets visited (participation); retries are unlimited.
import { jumpExpression, jumpPath, positionAfter, type Rand } from '../playground/games/logic';

export { jumpPath, positionAfter };

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

export const PLANETS = ['月球', '火星', '木星', '土星', '天王星', '海王星'] as const;

/** Planet the next trip goes to. */
export function nextPlanet(visited: number): string {
  return PLANETS[visited % PLANETS.length];
}

/** How many planets in the strip are lit (1–6 once anything is visited). */
export function litPlanets(visited: number): number {
  return visited === 0 ? 0 : ((visited - 1) % PLANETS.length) + 1;
}

// ── 加燃料 ──────────────────────────────────────────────────
export const TANK = 10;
export type FuelMode = 'see' | 'think';
export type FuelStatus = 'short' | 'exact' | 'over';

/** Fuel already in the tank: 1–9. */
export function newFuel(rand: Rand = Math.random): number {
  return 1 + pick(rand, TANK - 1);
}

export function fuelStatus(have: number, add: number): FuelStatus {
  const s = have + add;
  return s === TANK ? 'exact' : s < TANK ? 'short' : 'over';
}

export function fuelPrompt(have: number, mode: FuelMode): string {
  return mode === 'see'
    ? `油箱裡有 ${have} 格燃料。火箭要剛好 ${TANK} 格才能發射。加燃料，加好了按「發射」。`
    : `油箱裡有 ${have} 格燃料。要再加幾格，才會剛好 ${TANK} 格？先想一想，再按「發射」。`;
}

/** Result after pressing 發射. */
export function fuelResult(have: number, add: number, planet: string): string {
  const s = have + add;
  const st = fuelStatus(have, add);
  if (st === 'exact') return `${have} 格加 ${add} 格，剛好 ${TANK} 格。發射成功，火箭飛向${planet}！${have}＋${add}＝${TANK}`;
  if (st === 'short') return `${have} 格加 ${add} 格是 ${s} 格，還不到 ${TANK} 格，火箭飛不起來。再加一點。`;
  return `${have} 格加 ${add} 格是 ${s} 格，比 ${TANK} 格多，油箱裝不下。少加一點。`;
}

/** Strategy hint: look at the empty cells (picture help), never the number. */
export function fuelHint(mode: FuelMode): string {
  return mode === 'see'
    ? '看看油箱：還有幾格是空的？空幾格，就加幾格。'
    : '想一想：油箱滿了是 10 格，現在有幾格？空的格子有幾格？可以伸出手指頭幫忙數。';
}

// ── 飛到星球 ────────────────────────────────────────────────
export const LINE_MIN = 0;
export const LINE_MAX = 100;
export type FlightMode = 'tens' | 'any';

export interface Flight {
  start: number;
  target: number;
}

export function newFlight(mode: FlightMode, rand: Rand = Math.random): Flight {
  for (;;) {
    if (mode === 'tens') {
      const start = 10 * pick(rand, 11);
      const target = 10 * pick(rand, 11);
      if (Math.abs(target - start) >= 20) return { start, target };
    } else {
      const start = pick(rand, 101);
      const target = pick(rand, 101);
      const d = Math.abs(target - start);
      // needs both tens and ones
      if (d >= 12 && d % 10 !== 0) return { start, target };
    }
  }
}

/** The planned move from the two engines (tens first, then ones). */
export function planJumps(tens: number, ones: number): number[] {
  return [tens * 10, ones].filter((j) => j !== 0);
}

export function staysOnMap(position: number, jumps: number[]): boolean {
  let p = position;
  for (const j of jumps) {
    p += j;
    if (p < LINE_MIN || p > LINE_MAX) return false;
  }
  return true;
}

export function flightExpression(start: number, jumps: number[]): string {
  return jumpExpression(start, jumps);
}

export function engineLabel(value: number, unit: 10 | 1): string {
  if (value === 0) return '不動';
  return `${value > 0 ? '往上' : '往下'} ${Math.abs(value) * unit}`;
}

export function flightPrompt(f: Flight, planet: string): string {
  return `火箭在 ${f.start}，${planet}在 ${f.target}。要往上還是往下？大引擎一次飛 10，小引擎一次飛 1。`;
}

/** After a launch: where the rocket is now, relative to the planet (no distance given). */
export function flightResult(f: Flight, jumps: number[], planet: string): string {
  const pos = positionAfter(f.start, jumps);
  if (pos === f.target) return `剛好到${planet}！${flightExpression(f.start, jumps)}`;
  const where = pos < f.target ? '上面' : '下面';
  return `火箭停在 ${pos}。${planet}在 ${f.target}，在火箭的${where}。從這裡繼續飛。`;
}

/** Strategy hint (提示策略): which way, then tens before ones. Never the distance. */
export function flightHint(target: number, position: number): string {
  const dir = target > position ? '往上' : '往下';
  return `${target} 在 ${position} 的${dir === '往上' ? '上面' : '下面'}，所以${dir}飛。先用大引擎十個十個飛，看看會經過哪些數；快到了，再用小引擎一個一個飛。`;
}
