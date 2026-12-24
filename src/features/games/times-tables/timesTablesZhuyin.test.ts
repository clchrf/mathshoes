import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import { toSpeechText } from '../../../engine/math/speechText';
import {
  CHOOSE_ASK,
  CHOOSE_LINE,
  MIX_LABEL,
  PRACTICE_ROWS,
  TIMES_LEVELS,
  askText,
  cellSpeech,
  findingLine,
  foundLine,
  lookLine,
  pictureLabel,
  practiceTask,
  retryLine,
  rowName,
  timesHints,
  timesOptions,
  timesTask,
  totalsWords,
  type TimesTask,
} from '../../../engine/math/timesTables';

/** Every task the game can make (rungs 0–2 over many seeds; rung 3 for every row). */
export function allTasks(): TimesTask[] {
  const out: TimesTask[] = [];
  for (let level = 0; level < 3; level++) for (let slot = 0; slot < 4; slot++) for (let seed = 1; seed <= 150; seed++) out.push(timesTask(level, seed, slot));
  for (const row of [...PRACTICE_ROWS, 'mix' as const]) for (let slot = 0; slot < 4; slot++) for (let seed = 1; seed <= 40; seed++) out.push(practiceTask(row, seed, slot));
  return out;
}

/** Every sentence the game can show or say, and its grown-up texts. */
export function allLines(): string[] {
  const out = new Set<string>([...TIMES_LEVELS, CHOOSE_ASK, CHOOSE_LINE, MIX_LABEL, '下一個', '完成這一小段', '換一排', ...PRACTICE_ROWS.map((r) => `${r} 的乘法`), rowName('mix')]);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (const r of PRACTICE_ROWS) out.add(findingLine(level, r));
  }
  for (const t of allTasks()) {
    [askText(t), lookLine(t), foundLine(t), pictureLabel(t, false), pictureLabel(t, true), totalsWords(t.a, t.b, 3, false), ...timesHints(t)].forEach((s) => out.add(s));
    for (const o of timesOptions(t)) if (o.value !== String(t.a * t.b)) out.add(retryLine(t, o.value));
    for (let k = 1; k <= 10; k++) [cellSpeech(t.a, k, false), cellSpeech(t.a, k, true)].forEach((s) => out.add(s));
  }
  const act = ACTIVITIES.find((a) => a.id === 'times-tables');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  const stage = STAGES.find((s) => s.id === 'I');
  if (stage) [stage.title, stage.description, STRAND_GUIDE.I].forEach((s) => out.add(s));
  for (const id of ['I9', 'I10', 'I11', 'I12']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  for (const i of PLAY_IDEAS.filter((p) => p.id === 'i-times-rows')) [i.title, i.materials, i.say, ...i.steps].forEach((s) => out.add(s));
  // the screen-reader words of the table's hint-3 marks (TimesTables.game.tsx)
  ['每一格的個位都圈起來了。', '每一格的十位下面畫了線，個位圈起來了。', '每兩格中間寫著 + 6。', '3 × 4 和 4 × 3 這兩格框起來了。'].forEach((s) => out.add(s));
  return [...out].filter(Boolean);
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

describe('乘法花圃: zhuyin', () => {
  const lines = allLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(500);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('the new words, as in 國語辭典簡編本: 花圃 ㄏㄨㄚ ㄆㄨˇ, 熟練 ㄕㄡˊ ㄌㄧㄢˋ, 把握 ㄅㄚˇ ㄨㄛˋ; and 乘 ㄔㄥˊ, 朵 ㄉㄨㄛˇ, 排 ㄆㄞˊ, 格 ㄍㄜˊ, 框 ㄎㄨㄤ, 位 ㄨㄟˋ, 圈 ㄑㄩㄢ, 混 ㄏㄨㄣˋ, 背 ㄅㄟˋ', () => {
    const read = (text: string) =>
      annotate(text)
        .flatMap((t) => (t.kind === 'han' ? [t.reading] : []))
        .join(' ');
    expect(read('乘法花圃')).toBe('ㄔㄥˊ ㄈㄚˇ ㄏㄨㄚ ㄆㄨˇ');
    expect(read('熟練')).toBe('ㄕㄡˊ ㄌㄧㄢˋ');
    expect(read('有把握')).toBe('ㄧㄡˇ ㄅㄚˇ ㄨㄛˋ');
    // 以熟練為目標: 為 is 作為 (ㄨㄟˊ), not 因為
    expect(read('以熟練為目標')).toBe('ㄧˇ ㄕㄡˊ ㄌㄧㄢˋ ㄨㄟˊ ㄇㄨˋ ㄅㄧㄠ');
    expect(wrongly(lines, '為', (x) => x.reading === 'ㄨㄟˊ')).toEqual([]);
    expect(wrongly(lines, '地', (x) => x.reading === '˙ㄉㄜ')).toEqual([]);
    const want: Record<string, string> = { 乘: 'ㄔㄥˊ', 圃: 'ㄆㄨˇ', 熟: 'ㄕㄡˊ', 握: 'ㄨㄛˋ', 朵: 'ㄉㄨㄛˇ', 排: 'ㄆㄞˊ', 格: 'ㄍㄜˊ', 框: 'ㄎㄨㄤ', 位: 'ㄨㄟˋ', 圈: 'ㄑㄩㄢ', 混: 'ㄏㄨㄣˋ', 號: 'ㄏㄠˋ', 線: 'ㄒㄧㄢˋ', 背: 'ㄅㄟˋ', 練: 'ㄌㄧㄢˋ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('polyphones by context: 數 the verb ㄕㄨˇ (the noun ㄕㄨˋ in 數字、寫的數、分數、數量、份數); 種 ㄓㄨㄥˋ (to plant) and ㄓㄨㄥˇ (kinds); 了 neutral; 少 ㄕㄠˇ; 一 keeps its own tone; 和 ㄏㄜˊ; 還 ㄏㄞˊ; 會 ㄏㄨㄟˋ; 著 neutral; 要 ㄧㄠˋ; 好 ㄏㄠˇ', () => {
    expect(lines.some((s) => s.includes('五個五個數'))).toBe(true);
    expect(lines.some((s) => s.includes('一排一排數'))).toBe(true);
    expect(lines.some((s) => s.includes('寫的數'))).toBe(true);
    // the noun: 數字, 寫的數, 分數, 數量, 份數, 兩個數交換 (the grown-ups' guide)
    const noun = (r: At) => r.before === '的' || r.after === '字' || r.before === '分' || r.after === '量' || r.before === '份' || (r.before === '個' && r.after === '交');
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(lines.some((s) => s.includes('一排一排種'))).toBe(true);
    // 種 to plant (一排一排種) is ㄓㄨㄥˋ; the measure word (好幾種、這三種) is ㄓㄨㄥˇ
    expect(wrongly(lines, '種', (r) => r.reading === (r.before === '排' ? 'ㄓㄨㄥˋ' : 'ㄓㄨㄥˇ'))).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '少', (r) => r.reading === 'ㄕㄠˇ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '和', (r) => r.reading === 'ㄏㄜˊ')).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '會', (r) => r.reading === 'ㄏㄨㄟˋ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '要', (r) => r.reading === 'ㄧㄠˋ')).toEqual([]);
    expect(wrongly(lines, '好', (r) => r.reading === 'ㄏㄠˇ')).toEqual([]);
  });

  const speech = (s: string) => toSpeechText(s).replace(/\s+/g, '');
  it('speech: 6 × 4 = 24 → 六乘以四等於二十四; 20 + 4 → 二十加四; 30 − 3 → 三十減三; 2 排 → 兩排, 2 的乘法 keeps 二', () => {
    expect(speech('6 × 4 = 24')).toBe('六乘以四等於二十四');
    expect(speech('20 + 4')).toBe('二十加四');
    expect(speech('20 + 4 = 24')).toBe('二十加四等於二十四');
    expect(speech('30 − 3 = 27')).toBe('三十減三等於二十七');
    expect(speech('5 × 4 = 20。6 × 4 是多少？')).toBe('五乘以四等於二十。六乘以四是多少？');
    expect(speech('2 × 6 = 12')).toBe('二乘以六等於十二');
    expect(speech('10 × 3 = 30')).toBe('十乘以三等於三十');
    expect(speech('9 × 10 = 90')).toBe('九乘以十等於九十');
    expect(speech('2 排花，每排 2 朵')).toBe('兩排花，每排兩朵');
    expect(speech('2 的乘法')).toBe('二的乘法');
    expect(speech('2 × 2 = 4')).toBe('二乘以二等於四');
    expect(speech('6 個 2')).toBe('六個二');
    expect(speech('2 個 6')).toBe('兩個六');
    expect(speech('數到第 2 排是 4 朵')).toBe('數到第二排是四朵');
    expect(speech('每排少 2 朵')).toBe('每排少兩朵');
    expect(speech('十位 2 多 1 是 3')).toBe('十位二多一是三');
    expect(speech('每兩格中間寫著 + 6。')).toBe('每兩格中間寫著加六。');
    expect(speech('5、10、15')).toBe('五、十、十五');
    // every line the game says: no digit and no math sign is left
    const spoken = lines.map(toSpeechText);
    expect(spoken.filter((s) => /[\d×=+−?]/.test(s))).toEqual([]);
  });
});
