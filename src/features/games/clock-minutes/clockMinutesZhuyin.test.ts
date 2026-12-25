import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE } from '../../grownups/content/skillGuide';
import { ACTIVITIES } from '../../../world/activities';
import {
  MINUTES_LEVELS,
  PRESSES,
  askText,
  clockLabel,
  findingLine,
  foundLine,
  lookLine,
  minutesHints,
  minutesOptions,
  minutesTask,
  pressWord,
  retryLine,
} from '../../../engine/math/clockMinutes';

/** Every sentence the game can show or say. */
function allMinutesLines(): string[] {
  const out = new Set<string>([...MINUTES_LEVELS, ...PRESSES.map(pressWord), '撥時鐘', '撥好了', '再想想', '下一個', '完成這一小段', '用「往回」和「往前」的按鈕撥時鐘。']);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 300; seed++) {
        const t = minutesTask(level, seed, slot);
        const add = (s: string | null) => s && out.add(s);
        [askText(t), lookLine(t), foundLine(t), ...minutesHints(t), clockLabel(t), clockLabel(t, { solved: true })].forEach(add);
        for (const o of minutesOptions(t)) [o.label, retryLine(t, o.value)].forEach(add);
        if (t.kind === 'set') for (let k = -60; k <= 60; k++) [clockLabel(t, { turns: k }), k !== 0 ? retryLine(t, '', k) : null].forEach(add);
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'clock-minutes');
  if (act) [act.name, act.invite].forEach((s) => out.add(s));
  for (const id of ['G10', 'G11', 'G12', 'G13']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  return [...out];
}

type At = { before: string; after: string; reading: string | null | undefined };
/** Readings of one character in a sentence (in order), with its neighbours in the text. */
function readings(text: string, ch: string): At[] {
  const toks = annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>;
  const read = toks.filter((t) => t.kind === 'han' && t.char === ch).map((t) => t.reading);
  const at = [...text].flatMap((c, i, all) => (c === ch ? [{ before: all[i - 1] ?? '', after: all[i + 1] ?? '' }] : []));
  return at.map((r, k) => ({ ...r, reading: read[k] }));
}
/** Lines where some `ch` is not read as `ok` says. */
const wrongly = (lines: string[], ch: string, ok: (r: At) => boolean) => lines.filter((s) => readings(s, ch).some((r) => !ok(r)));

describe('幾點幾分: zhuyin', () => {
  const lines = allMinutesLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(400);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ (五個五個數、一格一格數、數到); only 數字 (the noun) is ㄕㄨˋ', () => {
    expect(lines.some((s) => s.includes('數字'))).toBe(true);
    expect(wrongly(lines, '數', (r) => r.reading === (r.after === '字' ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
  });

  it('分 of minutes is ㄈㄣ; 長 in 長針 and 比較長 is ㄔㄤˊ; 時 ㄕˊ; 點 ㄉㄧㄢˇ; 格 ㄍㄜˊ', () => {
    const want: Record<string, string> = { 分: 'ㄈㄣ', 長: 'ㄔㄤˊ', 時: 'ㄕˊ', 點: 'ㄉㄧㄢˇ', 格: 'ㄍㄜˊ', 針: 'ㄓㄣ', 鐘: 'ㄓㄨㄥ', 撥: 'ㄅㄛ', 塗: 'ㄊㄨˊ', 剛: 'ㄍㄤ', 圈: 'ㄑㄩㄢ', 課: 'ㄎㄜˋ', 寫: 'ㄒㄧㄝˇ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('著 in 指著 is neutral; 了 is neutral; 還 is ㄏㄞˊ; 一 keeps its own tone; 上 in 課本上 is ㄕㄤˋ', () => {
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '上', (r) => r.reading === 'ㄕㄤˋ')).toEqual([]);
  });

  it('中 ㄓㄨㄥ, 和 ㄏㄢˋ, 好 ㄏㄠˇ, 過 ㄍㄨㄛˋ, 後 ㄏㄡˋ, 色 ㄙㄜˋ, 號 ㄏㄠˋ, 地 ㄉㄧˋ, 大 ㄉㄚˋ', () => {
    const want: Record<string, string> = { 中: 'ㄓㄨㄥ', 和: 'ㄏㄢˋ', 好: 'ㄏㄠˇ', 過: 'ㄍㄨㄛˋ', 後: 'ㄏㄡˋ', 色: 'ㄙㄜˋ', 號: 'ㄏㄠˋ', 大: 'ㄉㄚˋ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
    // 地方 has a neutral 方; 地 is ㄉㄧˋ
    expect(wrongly(lines, '地', (r) => r.reading === 'ㄉㄧˋ')).toEqual([]);
    expect(wrongly(lines, '方', (r) => r.reading === (r.before === '地' ? '˙ㄈㄤ' : 'ㄈㄤ'))).toEqual([]);
  });
});
