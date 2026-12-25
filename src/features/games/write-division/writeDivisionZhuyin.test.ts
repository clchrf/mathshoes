import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  DIV_LEVELS,
  REM_NOTE,
  UNDO_LABEL,
  askText,
  bedWords,
  divChoices,
  divHints,
  divTask,
  equationLead,
  findingLine,
  foundLine,
  lookLine,
  pictureLabel,
  quotientOf,
  retryLine,
  statusLine,
  stepLabel,
} from '../../../engine/math/writeDivision';

/** Every sentence the game can show or say, and its grown-up texts. */
function allLines(): string[] {
  const out = new Set<string>([...DIV_LEVELS, REM_NOTE, UNDO_LABEL, '發一圈', '裝一袋', '下一個', '完成這一小段', '乘法花圃：每排 6 朵。']);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 200; seed++) {
        const t = divTask(level, seed, slot);
        [askText(t), lookLine(t), foundLine(t), stepLabel(t), pictureLabel(t), pictureLabel(t, true), equationLead(t, false), equationLead(t, true), bedWords(t), ...divHints(t)].forEach((s) => out.add(s));
        for (let s = 0; s <= quotientOf(t); s++) for (const last of ['step', 'undo', 'shown', null] as const) [statusLine(t, s, last), statusLine(t, s, last, true)].forEach((x) => out.add(x));
        for (const o of divChoices(t)) [o.label, retryLine(t, o.value)].forEach((s) => out.add(s));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'write-division');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  const stage = STAGES.find((s) => s.id === 'I');
  if (stage) [stage.title, stage.description, STRAND_GUIDE.I].forEach((s) => out.add(s));
  for (const id of ['I13', 'I14', 'I15', 'I16']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  for (const i of PLAY_IDEAS.filter((p) => p.id === 'i-write-division')) [i.title, i.materials, i.say, ...i.steps].forEach((s) => out.add(s));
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
/** Readings of all hanzi in `text`, space-separated. */
const read = (text: string) =>
  annotate(text)
    .flatMap((t) => (t.kind === 'han' ? [t.reading] : []))
    .join(' ');

describe('寫成除法: zhuyin (教育部《國語辭典簡編本》 readings)', () => {
  const lines = allLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(1000);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('the words of division, as in the dictionary', () => {
    // each checked against dict_concised_2014_20260929 on 2026-12-25
    const words: Record<string, string> = {
      除法: 'ㄔㄨˊ ㄈㄚˇ',
      餘數: 'ㄩˊ ㄕㄨˋ',
      乘法: 'ㄔㄥˊ ㄈㄚˇ',
      數量: 'ㄕㄨˋ ㄌㄧㄤˋ',
      故事: 'ㄍㄨˋ ㄕˋ',
      這個: 'ㄓㄜˋ ˙ㄍㄜ',
      接近: 'ㄐㄧㄝ ㄐㄧㄣˋ',
      問號: 'ㄨㄣˋ ㄏㄠˋ',
      花圃: 'ㄏㄨㄚ ㄆㄨˇ',
      所以: 'ㄙㄨㄛˇ ㄧˇ',
      因為: 'ㄧㄣ ㄨㄟˋ',
      最後: 'ㄗㄨㄟˋ ㄏㄡˋ',
      平分: 'ㄆㄧㄥˊ ㄈㄣ',
      剩下: 'ㄕㄥˋ ㄒㄧㄚˋ',
      袋子: 'ㄉㄞˋ ˙ㄗ',
      那裡: 'ㄋㄚˋ ㄌㄧˇ',
      除數: 'ㄔㄨˊ ㄕㄨˋ',
      陳: 'ㄔㄣˊ',
    };
    for (const [w, r] of Object.entries(words)) expect(read(w), w).toBe(r);
    // single characters with one reading in the dictionary (除 ㄔㄨˊ, 餘 ㄩˊ, 倍 ㄅㄟˋ, 尾 ㄨㄟˇ, 題 ㄊㄧˊ) and the game's own
    const want: Record<string, string> = { 除: 'ㄔㄨˊ', 餘: 'ㄩˊ', 倍: 'ㄅㄟˋ', 尾: 'ㄨㄟˇ', 題: 'ㄊㄧˊ', 叫: 'ㄐㄧㄠˋ', 做: 'ㄗㄨㄛˋ', 式: 'ㄕˋ', 袋: 'ㄉㄞˋ', 裝: 'ㄓㄨㄤ', 滿: 'ㄇㄢˇ', 夠: 'ㄍㄡˋ', 乘: 'ㄔㄥˊ', 圈: 'ㄑㄩㄢ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('polyphones by context: 數 the verb ㄕㄨˇ, the noun ㄕㄨˋ (餘數、數量、袋數、除數); 個 neutral only in 這個; 空 ㄎㄨㄥ; 讀 ㄉㄨˊ; 分 ㄈㄣ (部分 ㄈㄣˋ); 還 ㄏㄞˊ; 了、著 neutral', () => {
    expect(lines.some((s) => s.includes('數一數'))).toBe(true);
    expect(lines.some((s) => s.includes('餘數'))).toBe(true);
    // the noun: 餘數, 數量, 袋數, 份數, 除數 and 兩個數 (交換, 有沒有寫反); everything else is the verb
    // (數一數, 再數有幾袋, 數到那裡, 往下數到, 幾個幾個數)
    const noun = (r: At) => '餘袋除份'.includes(r.before) || r.after === '量' || (r.before === '個' && '交有'.includes(r.after));
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(wrongly(lines, '個', (r) => r.reading === (r.before === '這' ? '˙ㄍㄜ' : 'ㄍㄜˋ'))).toEqual([]);
    expect(lines.some((s) => s.includes('是空的'))).toBe(true);
    expect(wrongly(lines, '空', (r) => r.reading === 'ㄎㄨㄥ')).toEqual([]);
    expect(wrongly(lines, '讀', (r) => r.reading === 'ㄉㄨˊ')).toEqual([]);
    // 部分 ㄅㄨˋ ㄈㄣˋ (N-3-6 的一部分, for grown-ups); 平分、分到、分裝 ㄈㄣ
    expect(wrongly(lines, '分', (r) => r.reading === (r.before === '部' ? 'ㄈㄣˋ' : 'ㄈㄣ'))).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '少', (r) => r.reading === 'ㄕㄠˇ')).toEqual([]);
    expect(wrongly(lines, '只', (r) => r.reading === 'ㄓˇ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    // 因為 ㄨㄟˋ (the strand's 以熟練為目標 is ㄨㄟˊ)
    expect(wrongly(lines, '為', (r) => r.before !== '因' || r.reading === 'ㄨㄟˋ')).toEqual([]);
    expect(wrongly(lines, '和', (r) => r.reading === 'ㄏㄜˊ')).toEqual([]);
  });
});
