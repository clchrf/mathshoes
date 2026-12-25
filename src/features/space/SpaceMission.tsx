import { Button } from '../../components/accessibility/Button';
import { Segmented, Stepper } from '../../components/accessibility/Controls';
import { FrogSays } from '../../components/branding/Brand';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { playChime } from '../../components/speech/sfx';
import { BALL_EDGE } from '../../components/math/Item';
import { FROG, NEUTRAL } from '../../design/palette';
import { useMotionAllowed, useSettings } from '../settings/SettingsContext';
import { Stage, usePersistentState } from '../toolbox/activityKit';
import {
  LINE_MAX,
  PLANETS,
  TANK,
  engineLabel,
  flightExpression,
  flightHint,
  flightPrompt,
  flightResult,
  fuelHint,
  fuelPrompt,
  fuelResult,
  fuelStatus,
  jumpPath,
  litPlanets,
  newFlight,
  newFuel,
  nextPlanet,
  planJumps,
  positionAfter,
  staysOnMap,
  type Flight,
  type FlightMode,
  type FuelMode,
} from './spaceLogic';
import { usePieces } from '../world/usePieces';
import { PieceEnd } from '../world/PieceEnd';
import { SPACE_FINDING } from '../world/pieceFindings';
import './space.css';

type Mission = 'fuel' | 'flight';

interface SpaceState {
  mission: Mission;
  /** planets reached so far (participation; retries are unlimited) */
  visited: number;
  planet: string;
  hint: boolean;
  // 加燃料
  fuelMode: FuelMode;
  have: number;
  add: number;
  /** the amount added at the last launch, or null since the last change */
  tried: number | null;
  // 飛到星球
  flightMode: FlightMode;
  flight: Flight;
  jumps: number[];
  tens: number;
  ones: number;
  offMap: boolean;
}

function newRound(s: SpaceState, patch: Partial<SpaceState> = {}): SpaceState {
  const next = { ...s, ...patch };
  return {
    ...next,
    planet: nextPlanet(next.visited),
    hint: false,
    have: newFuel(),
    add: 0,
    tried: null,
    flight: newFlight(next.flightMode),
    jumps: [],
    tens: 0,
    ones: 0,
    offMap: false,
  };
}

const INITIAL: SpaceState = newRound({
  mission: 'fuel',
  visited: 0,
  planet: PLANETS[0],
  hint: false,
  fuelMode: 'see',
  have: 6,
  add: 0,
  tried: null,
  flightMode: 'tens',
  flight: { start: 20, target: 50 },
  jumps: [],
  tens: 0,
  ones: 0,
  offMap: false,
});

/**
 * 太空任務: two missions with the same controls (adjust with −/＋, then 發射).
 *  加燃料 — the tank is a vertical ten frame: fill it to exactly 10.
 *  飛到星球 — big engine = tens, small engine = ones, on a vertical 0–100 line.
 * Every trip that reaches its goal lights up a planet. No timer, no score.
 */
export default function SpaceMission() {
  const { settings } = useSettings();
  const motion = useMotionAllowed();
  const [s, setS] = usePersistentState<SpaceState>('play:space', INITIAL);
  const piece = usePieces('classic', 'space');
  // 下一個任務 after a trip that reached its goal counts for the short piece; 換一個任務 does not
  const nextTrip = (completed: boolean) => piece.next(completed, () => setS(newRound(s)));

  const arrive = (next: SpaceState): SpaceState => {
    playChime(settings.soundEffects);
    return { ...next, visited: next.visited + 1 };
  };

  if (piece.ended) return <PieceEnd piece={piece} finding={SPACE_FINDING[s.mission]} />;
  return (
    <Stage label="太空任務" className="space-game">
      <Segmented<Mission>
        scanGroup="tools"
        legend="選一個任務"
        value={s.mission}
        onChange={(mission) => setS(newRound(s, { mission }))}
        options={[
          { value: 'fuel', label: '加燃料' },
          { value: 'flight', label: '飛到星球' },
        ]}
      />
      <PlanetLog visited={s.visited} />
      {s.mission === 'fuel' ? (
        <FuelMission s={s} setS={setS} arrive={arrive} motion={motion} next={nextTrip} last={piece.last} />
      ) : (
        <FlightMission s={s} setS={setS} arrive={arrive} motion={motion} next={nextTrip} last={piece.last} />
      )}
    </Stage>
  );
}

interface MissionProps {
  s: SpaceState;
  setS: (s: SpaceState) => void;
  arrive: (s: SpaceState) => SpaceState;
  motion: boolean;
  /** go on to a new trip; completed = this one reached its goal */
  next: (completed: boolean) => void;
  /** reaching the goal finishes the short piece */
  last: boolean;
}

// ── 加燃料 ──────────────────────────────────────────────────
function FuelMission({ s, setS, arrive, motion, next, last }: MissionProps) {
  const launchedOk = s.tried !== null && fuelStatus(s.have, s.tried) === 'exact';
  // what the tank shows: live in 看著加, only after launching in 先想再加
  const shown = s.fuelMode === 'see' ? s.have + s.add : s.have + (s.tried ?? 0);
  const message = s.tried !== null ? fuelResult(s.have, s.tried, s.planet) : fuelPrompt(s.have, s.fuelMode);

  const launch = () => {
    const next = { ...s, tried: s.add };
    setS(fuelStatus(s.have, s.add) === 'exact' ? arrive(next) : next);
  };

  return (
    <>
      <Segmented<FuelMode>
        scanGroup="tools"
        legend="怎麼加燃料？"
        value={s.fuelMode}
        onChange={(fuelMode) => setS(newRound(s, { fuelMode }))}
        options={[
          { value: 'see', label: '看著加' },
          { value: 'think', label: '先想再加' },
        ]}
      />
      <div className="space-scene space-scene--fuel">
        <Rocket launched={launchedOk} motion={motion} />
        <FuelTank have={s.have} filled={shown} hideNew={s.fuelMode === 'think' && s.tried === null} />
      </div>

      <FrogSays mood={launchedOk ? 'happy' : s.tried !== null ? 'thinking' : 'default'} size={56} live>
        {message}
      </FrogSays>
      {s.hint && !launchedOk && (
        <p className="town-hint space-hint" role="note">
          <Zh speak>{fuelHint(s.fuelMode)}</Zh>
        </p>
      )}

      {!launchedOk && (
        <div className="tool-controls">
          <Stepper label="加燃料" value={s.add} min={0} max={TANK} format={(v) => `${v} 格`} onChange={(add) => setS({ ...s, add, tried: null })} decreaseLabel="少一格" increaseLabel="多一格" size="lg" />
        </div>
      )}
      <MissionButtons
        done={launchedOk}
        onUndo={() => setS({ ...s, add: 0, tried: null })}
        undoDisabled={s.add === 0}
        onGo={launch}
        goLabel="發射"
        goDisabled={s.add === 0 || s.tried === s.add}
        onHint={() => setS({ ...s, hint: true })}
        hintShown={s.hint}
        onNext={() => next(launchedOk)}
        nextLabel={last ? '完成這一小段' : '下一個任務'}
      />
    </>
  );
}

function FuelTank({ have, filled, hideNew }: { have: number; filled: number; hideNew: boolean }) {
  const inTank = Math.min(TANK, filled);
  const spilled = Math.max(0, filled - TANK);
  const label = hideNew ? `油箱一共 ${TANK} 格，裡面有 ${have} 格燃料` : `油箱一共 ${TANK} 格，裡面有 ${inTank} 格燃料${spilled ? `，還有 ${spilled} 格裝不下` : ''}`;
  // rows listed top → bottom; cell index counts from the bottom-left
  return (
    <div className="space-tank-wrap">
      {spilled > 0 && (
        <div className="space-spill">
          <span className="space-spill__balls">
            {Array.from({ length: spilled }, (_, i) => (
              <Fuel key={i} />
            ))}
          </span>
          <Zh>裝不下</Zh>
        </div>
      )}
      <div className="space-tank" role="img" aria-label={label}>
        {Array.from({ length: 5 }, (_, r) => {
          const row = 4 - r;
          return [0, 1].map((c) => {
            const idx = row * 2 + c;
            return (
              <span key={idx} className={`space-tank__cell ${idx < have ? 'is-old' : idx < inTank ? 'is-new' : ''}`}>
                {idx < inTank && <Fuel />}
              </span>
            );
          });
        })}
      </div>
      <span className="space-tank__label">
        <Zh>燃料</Zh>
      </span>
    </div>
  );
}

function Fuel() {
  return (
    <svg className="space-fuel" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx={20} cy={20} r={16} fill={FROG.body} stroke={BALL_EDGE} strokeWidth={2} />
    </svg>
  );
}

function Rocket({ launched = false, motion, small = false }: { launched?: boolean; motion: boolean; small?: boolean }) {
  return (
    <svg className={`space-rocket ${small ? 'space-rocket--small' : ''} ${launched ? 'is-launched' : ''} ${motion ? '' : 'no-motion'}`} viewBox="-18 -4 76 150" aria-hidden="true" focusable="false">
      {launched && <path className="space-rocket__flame" d="M12 120h16l-8 24Z" fill={FROG.body} stroke={NEUTRAL.surface} strokeWidth={2.5} strokeLinejoin="round" />}
      <path d="M20 0C38 18 42 60 38 112H2C-2 60 2 18 20 0Z" fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={3} />
      <circle cx={20} cy={44} r={10} fill={FROG.body} stroke={NEUTRAL.ink} strokeWidth={3} />
      <path d="M2 84L-14 116H2ZM38 84L54 116H38Z" fill={FROG.body} stroke={NEUTRAL.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d="M10 112h20l-3 10h-14Z" fill={NEUTRAL.sunken} stroke={NEUTRAL.ink} strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}

// ── 飛到星球 ────────────────────────────────────────────────
function FlightMission({ s, setS, arrive, motion, next, last }: MissionProps) {
  const pos = positionAfter(s.flight.start, s.jumps);
  const arrived = pos === s.flight.target;
  const planned = planJumps(s.tens, s.ones);
  const message = s.offMap
    ? '這樣會飛出地圖（0 到 100）。換一個飛法。'
    : s.jumps.length > 0
      ? flightResult(s.flight, s.jumps, s.planet)
      : flightPrompt(s.flight, s.planet);

  const launch = () => {
    if (!staysOnMap(pos, planned)) {
      setS({ ...s, offMap: true });
      return;
    }
    const next = { ...s, jumps: [...s.jumps, ...planned], tens: 0, ones: 0, offMap: false };
    setS(positionAfter(next.flight.start, next.jumps) === next.flight.target ? arrive(next) : next);
  };
  const engine = (patch: Partial<SpaceState>) => setS({ ...s, ...patch, offMap: false });

  return (
    <>
      <Segmented<FlightMode>
        scanGroup="tools"
        legend="飛多遠？"
        value={s.flightMode}
        onChange={(flightMode) => setS(newRound(s, { flightMode }))}
        options={[
          { value: 'tens', label: '整十的地方' },
          { value: 'any', label: '任何地方' },
        ]}
      />
      <div className="space-scene space-scene--flight">
        <VerticalLine flight={s.flight} jumps={s.jumps} position={pos} planet={s.planet} arrived={arrived} motion={motion} />
      </div>
      {s.jumps.length > 0 && (
        <p className="space-expression num" data-speak={flightExpression(s.flight.start, s.jumps)} data-speak-kind="content">
          {flightExpression(s.flight.start, s.jumps)}
        </p>
      )}

      <FrogSays mood={arrived ? 'happy' : s.offMap ? 'thinking' : 'default'} size={56} live>
        {message}
      </FrogSays>
      {s.hint && !arrived && (
        <p className="town-hint space-hint" role="note">
          <Zh speak>{flightHint(s.flight.target, pos)}</Zh>
        </p>
      )}

      {!arrived && (
        <div className="tool-controls tool-controls--pair">
          <Stepper label="大引擎（十）" value={s.tens} min={-10} max={10} format={(v) => engineLabel(v, 10)} onChange={(tens) => engine({ tens })} decreaseLabel="往下" increaseLabel="往上" size="lg" />
          <Stepper label="小引擎（一）" value={s.ones} min={-9} max={9} format={(v) => engineLabel(v, 1)} onChange={(ones) => engine({ ones })} decreaseLabel="往下" increaseLabel="往上" size="lg" />
        </div>
      )}
      <MissionButtons
        done={arrived}
        onUndo={() => engine({ tens: 0, ones: 0 })}
        undoDisabled={s.tens === 0 && s.ones === 0}
        onGo={launch}
        goLabel="發射"
        goDisabled={planned.length === 0}
        onHint={() => setS({ ...s, hint: true })}
        hintShown={s.hint}
        onNext={() => next(arrived)}
        nextLabel={last ? '完成這一小段' : '下一個任務'}
        extra={!arrived && s.jumps.length > 0 ? <Button label="回到起點" icon="replay" variant="secondary" onClick={() => setS({ ...s, jumps: [], offMap: false })} /> : null}
      />
    </>
  );
}

function VerticalLine({ flight, jumps, position, planet, arrived, motion }: { flight: Flight; jumps: number[]; position: number; planet: string; arrived: boolean; motion: boolean }) {
  const pct = (v: number) => `${(v / LINE_MAX) * 100}%`;
  const label = `直的數線，從 0 到 100。火箭在 ${position}，${planet}在 ${flight.target}。`;
  return (
    <div className={`space-line ${motion ? '' : 'no-motion'}`} role="img" aria-label={label}>
      <div className="space-line__axis" />
      {Array.from({ length: 21 }, (_, i) => i * 5).map((v) => (
        <span key={v} className={`space-line__tick ${v % 10 === 0 ? 'is-major' : ''}`} style={{ bottom: pct(v) }}>
          {v % 10 === 0 && <span className="space-line__num num">{v}</span>}
        </span>
      ))}
      {jumpPath(flight.start, jumps).map((j, i) => (
        <span
          key={i}
          // a new jump grows from where the rocket was (scaleY, no layout)
          className={`space-line__jump ${j.to < j.from ? 'is-down' : ''}`}
          style={{ bottom: pct(Math.min(j.from, j.to)), height: `calc(${pct(Math.abs(j.to - j.from))})`, left: `${58 + (i % 6) * 9}px` }}
        />
      ))}
      <div className={`space-line__planet ${arrived ? 'is-reached' : ''}`} style={{ bottom: pct(flight.target) }}>
        <span className="space-line__guide" />
        <span className="space-planet" />
        <span className="space-line__tag">
          <Zh>{planet}</Zh> <span className="num">{flight.target}</span>
        </span>
      </div>
      {/* the track is as tall as the line, so translateY(-n%) lifts the rocket to n: it flies by transform only */}
      <div className="space-line__rocket-track" style={{ transform: `translateY(-${pct(position)})` }}>
        <div className="space-line__rocket">
          <Rocket small motion={motion} />
          <span className="space-line__tag space-line__tag--rocket num">{position}</span>
        </div>
      </div>
    </div>
  );
}

// ── shared ──────────────────────────────────────────────────
function MissionButtons({
  done,
  onUndo,
  undoDisabled,
  onGo,
  goLabel,
  goDisabled,
  onHint,
  hintShown,
  onNext,
  nextLabel,
  extra,
}: {
  done: boolean;
  onUndo: () => void;
  undoDisabled: boolean;
  onGo: () => void;
  goLabel: string;
  goDisabled: boolean;
  onHint: () => void;
  hintShown: boolean;
  onNext: () => void;
  /** the label of the button after a reached goal: 下一個任務 (or 完成這一小段) */
  nextLabel: string;
  extra?: React.ReactNode;
}) {
  if (done) {
    return (
      <div className="tool-actions">
        <Button label={nextLabel} iconAfter="arrow-right" variant="primary" size="lg" onClick={onNext} />
      </div>
    );
  }
  return (
    <>
      <div className="space-go">
        <Button label="重新選" icon="reselect" variant="ghost" disabled={undoDisabled} onClick={onUndo} />
        <Button label={goLabel} icon="check" variant="primary" size="lg" disabled={goDisabled} onClick={onGo} />
      </div>
      <div className="tool-actions">
        <Button label="提示" icon="hint" variant="secondary" disabled={hintShown} onClick={onHint} />
        {extra}
      </div>
      <div className="skip-row" data-scan-group="tools">
        <Button label="換一個任務" icon="swap" onClick={onNext} />
      </div>
    </>
  );
}

function PlanetLog({ visited }: { visited: number }) {
  const lit = litPlanets(visited);
  const all = visited > 0 && lit === PLANETS.length;
  return (
    <div className="space-log">
      <h2 className="space-log__title">
        <Zh>{all ? '你走遍了整個星系！' : '探索過的星球'}</Zh>
      </h2>
      <ul className="space-log__list list-plain">
        {PLANETS.map((p, i) => {
          const on = i < lit;
          return (
            <li key={p} className={`space-log__item ${on ? 'is-on' : ''}`} data-speak={`${p}，${on ? '去過了' : '還沒去'}`} data-speak-kind="ui">
              <span className="space-log__dot" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              <Zh>{p}</Zh>
              <span className="sr-only">{on ? '去過了' : '還沒去'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
