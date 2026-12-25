import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  PACK_LEVELS,
  UNDO_LABEL,
  askText,
  findingLine,
  foundLine,
  fullSteps,
  lookLine,
  packChoices,
  packHints,
  packTask,
  pictureLabel,
  retryLine,
  statusLine,
  stepLabel,
  tagsWords,
  thinkLine,
} from '../../../engine/math/packShare';

/** Every sentence the game can show or say, and its grown-up texts. */
function allLines(): string[] {
  const out = new Set<string>([...PACK_LEVELS, UNDO_LABEL, '發一圈', '裝一袋', '下一個', '完成這一小段']);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 200; seed++) {
        const t = packTask(level, seed, slot);
        [askText(t), lookLine(t), foundLine(t), stepLabel(t), pictureLabel(t), pictureLabel(t, true), ...packHints(t)].forEach((s) => out.add(s));
        const think = thinkLine(t);
        if (think) out.add(`想一想：${think}`);
        for (let s = 0; s <= fullSteps(t); s++) {
          for (const last of ['step', 'undo', null] as const) out.add(statusLine(t, s, last));
          out.add(tagsWords(t, s, 3, false));
        }
        for (const o of packChoices(t)) [o.label, retryLine(t, o.value)].forEach((s) => out.add(s));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'pack-and-share');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  const stage = STAGES.find((s) => s.id === 'I');
  if (stage) [stage.title, stage.description, STRAND_GUIDE.I].forEach((s) => out.add(s));
  for (const id of ['I5', 'I6', 'I7', 'I8']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  for (const i of PLAY_IDEAS.filter((p) => p.id === 'i-pack-snacks')) [i.title, i.materials, i.say, ...i.steps].forEach((s) => out.add(s));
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

describe('裝一裝、分一分: zhuyin (教育部《國語辭典簡編本》 readings)', () => {
  const lines = allLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(300);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('the words of sharing and packing, as in the dictionary', () => {
    const words: Record<string, string> = {
      草莓: 'ㄘㄠˇ ㄇㄟˊ',
      籃子: 'ㄌㄢˊ ˙ㄗ',
      袋子: 'ㄉㄞˋ ˙ㄗ',
      盤子: 'ㄆㄢˊ ˙ㄗ',
      平分: 'ㄆㄧㄥˊ ㄈㄣ',
      剩下: 'ㄕㄥˋ ㄒㄧㄚˋ',
      餅乾: 'ㄅㄧㄥˇ ㄍㄢ',
      拿回來: 'ㄋㄚˊ ㄏㄨㄟˊ ㄌㄞˊ',
      番茄: 'ㄈㄢ ㄑㄧㄝˊ',
      餘數: 'ㄩˊ ㄕㄨˋ',
      詞: 'ㄘˊ',
    };
    for (const [w, r] of Object.entries(words)) expect(read(w), w).toBe(r);
    const want: Record<string, string> = { 袋: 'ㄉㄞˋ', 裝: 'ㄓㄨㄤ', 發: 'ㄈㄚ', 滿: 'ㄇㄢˇ', 夠: 'ㄍㄡˋ', 籃: 'ㄌㄢˊ', 莓: 'ㄇㄟˊ', 剩: 'ㄕㄥˋ', 乘: 'ㄔㄥˊ', 隻: 'ㄓ', 顆: 'ㄎㄜ', 片: 'ㄆㄧㄢˋ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('polyphones by context: 圈 ㄑㄩㄢ (一圈、圈起來); 分 ㄈㄣ; 數 the verb ㄕㄨˇ, the noun ㄕㄨˋ; 還 ㄏㄞˊ; 和 ㄏㄜˊ; 了 neutral; 少 ㄕㄠˇ; 一 keeps its own tone', () => {
    expect(lines.some((s) => s.includes('一圈'))).toBe(true);
    expect(lines.some((s) => s.includes('圈起來'))).toBe(true);
    expect(wrongly(lines, '圈', (r) => r.reading === 'ㄑㄩㄢ')).toEqual([]);
    expect(wrongly(lines, '分', (r) => r.reading === 'ㄈㄣ')).toEqual([]);
    // 數 the noun is ㄕㄨˋ in 數量、份數、餘數 and 兩個數交換 (the strand's guide); everywhere else it is the verb (數一數, 再數有幾袋, 四個四個數)
    const noun = (r: At) => r.after === '量' || r.before === '份' || r.before === '餘' || (r.before === '個' && r.after === '交');
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '和', (r) => r.reading === 'ㄏㄜˊ')).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '少', (r) => r.reading === 'ㄕㄠˇ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '好', (r) => r.reading === 'ㄏㄠˇ')).toEqual([]);
    expect(wrongly(lines, '要', (r) => r.reading === 'ㄧㄠˋ')).toEqual([]);
    expect(wrongly(lines, '只', (r) => r.reading === 'ㄓˇ')).toEqual([]);
  });
});
