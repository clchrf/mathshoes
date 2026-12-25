import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { HOME_TASKS } from '../../../world/journey';
import { ACTIVITIES } from '../../../world/activities';
import { toSpeechText } from '../../../engine/math/speechText';
import {
  GROUPS_LEVELS,
  TURN_OPTIONS,
  askText,
  findingLine,
  foundLine,
  groupsHints,
  groupsOptions,
  groupsTask,
  lookLine,
  pictureLabel,
  retryLine,
  totalsWords,
} from '../../../engine/math/equalGroups';

/** Every sentence the game can show or say, and its grown-up texts. */
function allLines(): string[] {
  const out = new Set<string>([...GROUPS_LEVELS, ...TURN_OPTIONS.map((o) => o.label), '下一個', '完成這一小段', '小青蛙', '大青蛙', '轉一轉', '轉回來']);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 200; seed++) {
        const t = groupsTask(level, seed, slot);
        [askText(t), lookLine(t), foundLine(t), ...groupsHints(t)].forEach((s) => out.add(s));
        for (const turned of [false, true]) {
          for (const solved of [false, true]) out.add(pictureLabel(t, { turned, solved }));
          out.add(totalsWords(t, 3, false, turned));
        }
        for (const o of groupsOptions(t)) [o.label, retryLine(t, o.value)].forEach((s) => out.add(s));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'equal-groups');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  const stage = STAGES.find((s) => s.id === 'I');
  if (stage) [stage.title, stage.description, STRAND_GUIDE.I].forEach((s) => out.add(s));
  for (const id of ['I1', 'I2', 'I3', 'I4']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  for (const i of PLAY_IDEAS.filter((p) => p.strand === 'I')) [i.title, i.materials, i.say, ...i.steps].forEach((s) => out.add(s));
  for (const h of HOME_TASKS.filter((x) => x.strand === 'I')) out.add(h.text);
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

describe('一雙一雙: zhuyin', () => {
  const lines = allLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(300);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('the multiplication words: 乘 ㄔㄥˊ, 倍 ㄅㄟˋ, 雙 ㄕㄨㄤ, 隻 ㄓ, 盒 ㄏㄜˊ, 朵 ㄉㄨㄛˇ, 瓣 ㄅㄢˋ, 份 ㄈㄣˋ, 排 ㄆㄞˊ, 段 ㄉㄨㄢˋ, 跳 ㄊㄧㄠˋ, 式 ㄕˋ', () => {
    const want: Record<string, string> = { 乘: 'ㄔㄥˊ', 倍: 'ㄅㄟˋ', 雙: 'ㄕㄨㄤ', 隻: 'ㄓ', 盒: 'ㄏㄜˊ', 朵: 'ㄉㄨㄛˇ', 瓣: 'ㄅㄢˋ', 份: 'ㄈㄣˋ', 排: 'ㄆㄞˊ', 段: 'ㄉㄨㄢˋ', 跳: 'ㄊㄧㄠˋ', 式: 'ㄕˋ', 顆: 'ㄎㄜ', 蛋: 'ㄉㄢˋ', 框: 'ㄎㄨㄤ', 號: 'ㄏㄠˋ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('polyphones by context: 數 the verb ㄕㄨˇ, the noun ㄕㄨˋ; 轉 ㄓㄨㄢˇ; 了 neutral; 少 ㄕㄠˇ; 一 keeps its own tone; 和 ㄏㄜˊ; 還 ㄏㄞˊ; 長 ㄔㄤˊ', () => {
    expect(lines.some((s) => s.includes('三個三個數'))).toBe(true);
    expect(lines.some((s) => s.includes('十個十個數'))).toBe(true);
    // 數 the noun is ㄕㄨˋ: after 的 (旁邊寫的數), in 數量 and 份數, and 兩個數交換 (the grown-ups' guide); 餘數 (寫成除法's play idea)
    expect(lines.some((s) => s.includes('寫的數'))).toBe(true);
    const noun = (r: At) => r.before === '的' || r.after === '量' || r.before === '份' || r.before === '餘' || (r.before === '個' && r.after === '交');
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(wrongly(lines, '轉', (r) => r.reading === 'ㄓㄨㄢˇ')).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '少', (r) => r.reading === 'ㄕㄠˇ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '和', (r) => r.reading === 'ㄏㄜˊ')).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '長', (r) => r.reading === 'ㄔㄤˊ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '要', (r) => r.reading === 'ㄧㄠˋ')).toEqual([]);
    expect(wrongly(lines, '好', (r) => r.reading === 'ㄏㄠˇ')).toEqual([]);
    expect(wrongly(lines, '得', (r) => r.reading === '˙ㄉㄜ')).toEqual([]);
  });

  const speech = (s: string) => toSpeechText(s).replace(/\s+/g, '');
  it('speech: 3 × 4 = 12 → 三乘以四等於十二; 3 的 4 倍 → 三的四倍; 2 倍 → 兩倍, 2 的 3 倍 keeps 二; 2 雙, 2 朵, 2 段 → 兩; 4 個 3 → 四個三, 2 個 3 → 兩個三', () => {
    expect(speech('3 × 4 = 12')).toBe('三乘以四等於十二');
    expect(speech('2 × 3 = 6')).toBe('二乘以三等於六');
    expect(speech('3 × 2 = 6')).toBe('三乘以二等於六');
    expect(speech('3 + 4 = 7')).toBe('三加四等於七');
    expect(speech('3 的 4 倍')).toBe('三的四倍');
    expect(speech('2 倍')).toBe('兩倍');
    expect(speech('是 2 倍')).toBe('是兩倍');
    expect(speech('2 的 3 倍')).toBe('二的三倍');
    expect(speech('3 的 2 倍')).toBe('三的兩倍');
    expect(speech('2 的 2 倍')).toBe('二的兩倍');
    expect(speech('12 倍')).toBe('十二倍');
    expect(speech('2 雙鞋')).toBe('兩雙鞋');
    expect(speech('每雙 2 隻')).toBe('每雙兩隻');
    expect(speech('2 朵花')).toBe('兩朵花');
    expect(speech('前面 2 段是 4 格')).toBe('前面兩段是四格');
    expect(speech('4 個 3')).toBe('四個三');
    expect(speech('2 個 3')).toBe('兩個三');
    expect(speech('3 個 2')).toBe('三個二');
    expect(speech('數到第 2 雙是 4 隻')).toBe('數到第二雙是四隻');
    expect(speech('2、4、6')).toBe('二、四、六');
    expect(speech('12、24')).toBe('十二、二十四');
    // every line the game says: no digit and no math sign is left
    const spoken = lines.map(toSpeechText);
    expect(spoken.filter((s) => /[\d×=+]/.test(s))).toEqual([]);
    // 「2 的 3 倍」 keeps 二: no line reads 兩的
    expect(spoken.filter((s) => /兩的/.test(s))).toEqual([]);
  });
});
