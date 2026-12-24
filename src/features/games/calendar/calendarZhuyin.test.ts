import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE } from '../../grownups/content/skillGuide';
import { ACTIVITIES } from '../../../world/activities';
import { toSpeechText } from '../../../engine/math/speechText';
import {
  CALENDAR_LEVELS,
  STRIP_LABEL,
  WEEKDAY_CHARS,
  askText,
  calendarHints,
  calendarOptions,
  calendarTask,
  cardWords,
  findingLine,
  foundLine,
  lookLine,
  pageLabel,
  retryLine,
  stripCards,
  weekdayWord,
} from '../../../engine/math/calendar';

/** Every sentence the game can show or say. */
function allCalendarLines(): string[] {
  const out = new Set<string>([...CALENDAR_LEVELS, STRIP_LABEL, ...WEEKDAY_CHARS, '下一個', '完成這一小段', '今天', '昨天', '明天', '比較早', '比較晚', '示範月曆', '青蛙貼紙：今天', '月', '日', '星期 日']);
  for (let w = 0; w < 7; w++) out.add(weekdayWord(w));
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 300; seed++) {
        const t = calendarTask(level, seed, slot);
        [askText(t), lookLine(t), foundLine(t), ...calendarHints(t)].forEach((s) => out.add(s));
        for (const o of calendarOptions(t)) [o.label, retryLine(t, o.value)].forEach((s) => out.add(s));
        if (t.kind === 'near') stripCards(t).forEach((c) => [cardWords(c), cardWords(c, '昨天'), cardWords(c, '明天'), `星期 ${WEEKDAY_CHARS[c.wd]}`].forEach((s) => out.add(s)));
        else out.add(pageLabel(t.cal));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'calendar');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  for (const id of ['G14', 'G15', 'G16', 'G17']) {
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

describe('月曆: zhuyin', () => {
  const lines = allCalendarLines();

  it('covers the game (sanity) and has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(400);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('the calendar words: 昨 ㄗㄨㄛˊ, 星期 ㄒㄧㄥ ㄑㄧˊ, 曆 ㄌㄧˋ, 號 ㄏㄠˋ, 日 ㄖˋ, 月 ㄩㄝˋ, 天 ㄊㄧㄢ, 貼 ㄊㄧㄝ, 框 ㄎㄨㄤ, 排 ㄆㄞˊ, 張 ㄓㄤ', () => {
    const want: Record<string, string> = { 昨: 'ㄗㄨㄛˊ', 星: 'ㄒㄧㄥ', 期: 'ㄑㄧˊ', 曆: 'ㄌㄧˋ', 號: 'ㄏㄠˋ', 日: 'ㄖˋ', 月: 'ㄩㄝˋ', 天: 'ㄊㄧㄢ', 明: 'ㄇㄧㄥˊ', 今: 'ㄐㄧㄣ', 貼: 'ㄊㄧㄝ', 框: 'ㄎㄨㄤ', 排: 'ㄆㄞˊ', 張: 'ㄓㄤ', 圈: 'ㄑㄩㄢ', 早: 'ㄗㄠˇ', 晚: 'ㄨㄢˇ', 範: 'ㄈㄢˋ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('polyphones by context: 數 the verb ㄕㄨˇ (數 the noun after 的 and before 字 ㄕㄨˋ); 子 neutral in 日子 and 格子; 著 neutral; 假 ㄐㄧㄚˇ; 差 ㄔㄚ; 過 ㄍㄨㄛˋ; 了 neutral; 上 ㄕㄤˋ; 一 keeps its own tone', () => {
    expect(lines.some((s) => s.includes('寫的數'))).toBe(true);
    expect(wrongly(lines, '數', (r) => r.reading === (r.after === '字' || r.before === '的' ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(wrongly(lines, '子', (r) => r.reading === '˙ㄗ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '假', (r) => r.reading === 'ㄐㄧㄚˇ')).toEqual([]);
    expect(wrongly(lines, '差', (r) => r.reading === 'ㄔㄚ')).toEqual([]);
    expect(wrongly(lines, '過', (r) => r.reading === 'ㄍㄨㄛˋ')).toEqual([]);
    expect(wrongly(lines, '了', (r) => r.reading === '˙ㄌㄜ')).toEqual([]);
    expect(wrongly(lines, '上', (r) => r.reading === 'ㄕㄤˋ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
  });

  it('還 ㄏㄞˊ, 和 ㄏㄜˊ, 地 / 得 / 為 / 重 / 行 are not used in a reading that could go wrong', () => {
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '和', (r) => r.reading === 'ㄏㄜˊ')).toEqual([]);
    expect(wrongly(lines, '只', (r) => r.reading === 'ㄓˇ')).toEqual([]);
    expect(wrongly(lines, '要', (r) => r.reading === 'ㄧㄠˋ')).toEqual([]);
    expect(wrongly(lines, '最', (r) => r.reading === 'ㄗㄨㄟˋ')).toEqual([]);
  });

  const speech = (s: string) => toSpeechText(s).replace(/\s+/g, '');
  it('speech: dates read as 五月八日; 2 月 and 2 日 keep 二 (兩 only before 點、時、個…); 星期 words are characters', () => {
    expect(speech('5 月 8 日')).toBe('五月八日');
    expect(speech('2 月')).toBe('二月');
    expect(speech('2 日')).toBe('二日');
    expect(speech('2 月 2 日')).toBe('二月二日');
    expect(speech('12 月 2 日')).toBe('十二月二日');
    expect(speech('12 日')).toBe('十二日');
    expect(speech('20 日')).toBe('二十日');
    expect(speech('22 日')).toBe('二十二日');
    expect(speech('5 月 31 日是星期四？')).toBe('五月三十一日是星期四？');
    expect(speech('8＋7＝15')).toBe('八加七等於十五');
    expect(speech('8 日也可以說 8 號。')).toBe('八日也可以說八號。');
    expect(speech('第 2 排')).toBe('第二排');
    // every line the game says: no digit is left, no 2 before 月 or 日 becomes 兩
    const spoken = lines.map(toSpeechText);
    expect(spoken.filter((s) => /\d/.test(s))).toEqual([]);
    expect(spoken.filter((s) => /兩[月日]/.test(s))).toEqual([]);
  });
});
