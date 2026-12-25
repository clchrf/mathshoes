// Pure number helpers. No UI code here — everything is unit tested.

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/**
 * Convert an integer into Taiwan Mandarin reading, e.g. 13 → 十三,
 * 20 → 二十, 105 → 一百零五, 110 → 一百一十, 10005 → 一萬零五,
 * 301200 → 三十萬一千二百. Groups of four digits under 萬 and 億 (up to
 * 9999 億); larger numbers come back as digits. A leading 2 stays 二 here
 * (二千, 二萬): toSpeechText turns it into 兩 where Taiwan says 兩.
 */
export function numberToChinese(n: number): string {
  if (!Number.isInteger(n)) throw new Error(`numberToChinese expects an integer, got ${n}`);
  if (n < 0) return '負' + numberToChinese(-n);
  if (n < 10) return DIGITS[n];
  if (n < 20) return '十' + (n % 10 === 0 ? '' : DIGITS[n % 10]);
  if (n < 10000) return groupToChinese(n);
  if (n >= 1e12) return String(n);
  // 億, 萬 and the last four digits; a group under 1000 after a bigger one
  // (or after a group of zeros) starts with one 零: 一萬零五, 一億零三百萬.
  const groups: Array<[number, string]> = [
    [Math.floor(n / 1e8), '億'],
    [Math.floor(n / 1e4) % 1e4, '萬'],
    [n % 1e4, ''],
  ];
  let out = '';
  let pendingZero = false;
  for (const [g, unit] of groups) {
    if (g === 0) {
      if (out) pendingZero = true;
      continue;
    }
    if (out && (pendingZero || g < 1000)) out += '零';
    pendingZero = false;
    // the first group reads 十五萬 (like 十五); later ones keep the 一: 一億一十五萬
    out += (out ? groupToChinese(g) : numberToChinese(g)) + unit;
  }
  return out;
}

/** One group of up to four digits, 一 kept before 十 (110 → 一百一十, 15 → 一十五). */
function groupToChinese(n: number): string {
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
