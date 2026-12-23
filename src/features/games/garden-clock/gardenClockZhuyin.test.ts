import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { ACTIVITIES } from '../../../world/activities';
import {
  CLOCK_LEVELS,
  askText,
  clockHints,
  clockLabel,
  clockOptions,
  clockTask,
  dayLabel,
  findingLine,
  foundLine,
  givenText,
  hoursText,
  lookLine,
  retryLine,
  type HoursAt,
} from '../../../engine/math/gardenClock';

const AT: HoursAt[] = ['before', 'at', 'past'];

/** Every sentence the game can show or say. */
function allClockLines(): string[] {
  const out = new Set<string>([
    ...CLOCK_LEVELS,
    '往回一小時',
    '往前一小時',
    '往回 一小時',
    '往前 一小時',
    '撥時鐘',
    '撥好了',
    '再想想',
    '下一個',
    '完成這一小段',
    '用「往回一小時」和「往前一小時」撥時鐘。',
  ]);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 300; seed++) {
        const t = clockTask(level, seed, slot);
        const add = (s: string | null) => s && out.add(s);
        [askText(t), givenText(t), lookLine(t), foundLine(t), ...clockHints(t)].forEach(add);
        for (const o of clockOptions(t)) [o.label, o.speak ?? null, retryLine(t, o.value)].forEach(add);
        if (t.kind === 'sky' || t.kind === 'strip') add(dayLabel(t));
        else for (const turns of [-4, -1, 0, 1, 2, 3, 4, 5]) [clockLabel(t, { turns }), clockLabel(t, { turns, solved: true })].forEach(add);
        if (t.kind === 'set') for (let k = -6; k <= 6; k++) add(retryLine(t, '', k));
        if (t.kind === 'hours') AT.forEach((a) => add(hoursText(t, a)));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'garden-clock');
  if (act) [act.name, act.invite].forEach((s) => out.add(s));
  for (const id of ['G6', 'G7', 'G8', 'G9']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  out.add(STAGES.find((s) => s.id === 'G')!.description);
  out.add(STRAND_GUIDE.G);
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

describe('花園時鐘: zhuyin', () => {
  const lines = allClockLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(200);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ (數一數, 要數的是, 數短針); only 數字 and 數學 (nouns) are ㄕㄨˋ', () => {
    expect(lines.some((s) => s.includes('數字'))).toBe(true);
    expect(wrongly(lines, '數', (r) => r.reading === (r.after === '字' || r.after === '學' ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
  });

  it('長 in 長針 and 比較長 is ㄔㄤˊ; 時針-like words: 針 ㄓㄣ, 時 ㄕˊ, 鐘 ㄓㄨㄥ', () => {
    expect(wrongly(lines, '長', (r) => r.reading === 'ㄔㄤˊ')).toEqual([]);
    const want: Record<string, string> = { 針: 'ㄓㄣ', 鐘: 'ㄓㄨㄥ', 撥: 'ㄅㄛ', 點: 'ㄉㄧㄢˇ', 半: 'ㄅㄢˋ', 午: 'ㄨˇ', 塗: 'ㄊㄨˊ', 弧: 'ㄏㄨˊ', 爬: 'ㄆㄚˊ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
    // 時 is ㄕˊ everywhere here (時鐘, 小時, 時間, 時候)
    expect(wrongly(lines, '時', (r) => r.reading === 'ㄕˊ')).toEqual([]);
  });

  it('上 is neutral only in 晚上; 上午, 往上 keep ㄕㄤˋ', () => {
    expect(wrongly(lines, '上', (r) => r.reading === (r.before === '晚' ? '˙ㄕㄤ' : 'ㄕㄤˋ'))).toEqual([]);
  });

  it('候 is neutral in 時候, 方 in 地方; 著 in 指著 is neutral; 還 is ㄏㄞˊ; 一 keeps its own tone', () => {
    expect(wrongly(lines, '候', (r) => r.reading === '˙ㄏㄡ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '方', (r) => r.reading === (r.before === '地' ? '˙ㄈㄤ' : 'ㄈㄤ'))).toEqual([]);
  });

  it('中 ㄓㄨㄥ, 和 ㄏㄢˋ, 圈 ㄑㄩㄢ, 差 ㄔㄚ, 只 ㄓˇ, 頭 ㄊㄡˊ', () => {
    const want: Record<string, string> = { 中: 'ㄓㄨㄥ', 和: 'ㄏㄢˋ', 圈: 'ㄑㄩㄢ', 差: 'ㄔㄚ', 只: 'ㄓˇ', 頭: 'ㄊㄡˊ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });
});
