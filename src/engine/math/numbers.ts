// Pure number helpers. No UI code here — everything is unit tested.

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/**
 * Convert a non-negative integer (0–9999) into Taiwan Mandarin reading,
 * e.g. 13 → 十三, 20 → 二十, 105 → 一百零五, 110 → 一百一十.
 */
export function numberToChinese(n: number): string {
  if (!Number.isInteger(n)) throw new Error(`numberToChinese expects an integer, got ${n}`);
  if (n < 0) return '負' + numberToChinese(-n);
  if (n < 10) return DIGITS[n];
  if (n < 20) return '十' + (n % 10 === 0 ? '' : DIGITS[n % 10]);
  if (n > 9999) return String(n);
  const units: Array<[number, string]> = [
    [1000, '千'],
    [100, '百'],
    [10, '十'],
    [1, ''],
  ];
  let out = '';
  let pendingZero = false;
  let started = false;
  for (const [value, unit] of units) {
    const d = Math.floor(n / value) % 10;
    if (d === 0) {
      if (started) pendingZero = true;
      continue;
    }
    if (pendingZero) out += '零';
    pendingZero = false;
    out += DIGITS[d] + unit;
    started = true;
  }
  return out;
}

export interface PlaceValue {
  hundreds: number;
  tens: number;
  ones: number;
}

export function placeValue(n: number): PlaceValue {
  if (!Number.isInteger(n) || n < 0) throw new Error(`placeValue expects a non-negative integer, got ${n}`);
  return {
    hundreds: Math.floor(n / 100),
    tens: Math.floor(n / 10) % 10,
    ones: n % 10,
  };
}

export function fromPlaceValue(tens: number, ones: number, hundreds = 0): number {
  return hundreds * 100 + tens * 10 + ones;
}

/** Spatial comparison result: matches the fixed UI order 左邊｜一樣多｜右邊. */
export type CompareResult = 'left' | 'same' | 'right';

export function compareQuantities(left: number, right: number): CompareResult {
  if (left === right) return 'same';
  return left > right ? 'left' : 'right';
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function isEven(n: number): boolean {
  return Math.abs(n) % 2 === 0;
}
