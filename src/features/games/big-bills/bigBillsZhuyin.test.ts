import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  BILL_LEVELS,
  CHANGE_KINDS,
  PAY_KINDS,
  SIDE_OPTIONS,
  askText,
  billHints,
  billTask,
  boardLabel,
  demoMoney,
  exchangeLine,
  exchanged,
  findingLine,
  foundLine,
  givenText,
  lookLine,
  maxSwaps,
  measureWord,
  moneyName,
  retryLine,
  trayText,
  type Money,
  type TrayStatus,
} from '../../../engine/math/bigBills';

const STATUSES: TrayStatus[] = ['empty', 'short', 'exact', 'over'];

/** Every sentence the game can show or say. */
export function allBillLines(): string[] {
  const out = new Set<string>([
    ...BILL_LEVELS,
    ...SIDE_OPTIONS.map((o) => o.label),
    ...[...PAY_KINDS, ...CHANGE_KINDS].map((k) => `放一${measureWord(k)}${moneyName(k)}`),
    '拿回來',
    '全部拿回來',
    '放錢',
    '換一換',
    '付錢',
    '找給客人',
    '再想想',
    '下一個',
    '完成這一小段',
    '客人給你',
    '左邊',
    '右邊',
    '元',
    '按「換一換」，可以把小的錢換成大的。',
    '盤子放滿了。拿回來一些，或換成大一點的錢。',
  ]);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 300; seed++) {
        const t = billTask(level, seed, slot);
        const add = (s: string | null) => s && out.add(s);
        [askText(t), givenText(t), lookLine(t), boardLabel(t), ...billHints(t)].forEach(add);
        if (t.kind === 'count' || t.kind === 'trade') {
          for (const v of t.options) add(retryLine(t, String(v)));
          add(foundLine(t));
        }
        if (t.kind === 'trade') add(boardLabel(t, { tray: [t.to] }));
        if (t.kind === 'purses') {
          for (const v of ['left', 'same', 'right']) add(retryLine(t, v));
          for (let k = 0; k <= maxSwaps(t); k++) {
            add(boardLabel(t, { swaps: k }));
            add(exchangeLine(exchanged(t, k).last));
          }
          add(foundLine(t));
        }
        if (t.kind === 'pay' || t.kind === 'change') {
          const trays: Money[][] = [[], demoMoney(t), [10], [100, 50], [500, 100, 50, 10], [1000]];
          for (const tray of trays) {
            add(boardLabel(t, { tray }));
            add(retryLine(t, '', tray));
          }
          for (const st of STATUSES) add(trayText(t, st));
          add(foundLine(t, t.kind === 'pay' ? [100, 50, 10] : [10, 50, 100]));
        }
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'big-bills');
  if (act) [act.name, act.invite].forEach((s) => out.add(s));
  for (const id of ['C10', 'C11', 'C12']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  const idea = PLAY_IDEAS.find((p) => p.id === 'c-toy-bills');
  if (idea) [idea.title, idea.materials, ...idea.steps, idea.say].forEach((s) => out.add(s));
  out.add(STAGES.find((s) => s.id === 'C')!.description);
  out.add(STRAND_GUIDE.C);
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

describe('皮夾: zhuyin', () => {
  const lines = allBillLines();

  it('has a reading for every hanzi', () => {
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ (數大錢, 先數紙鈔, 一張一張數, 往上數); only 數字 and 個數 (nouns) are ㄕㄨˋ', () => {
    const noun = (r: At) => r.after === '字' || r.before === '個';
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
  });

  it('還 is ㄏㄞˊ (還不夠, 還不到, 還沒有, 還是空的)', () => {
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
  });

  it('子 is neutral in 盤子 and 孩子', () => {
    expect(wrongly(lines, '子', (r) => r.reading === '˙ㄗ')).toEqual([]);
  });

  it('著 in 接著 and 寫著 is neutral; 一 keeps its own tone', () => {
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
  });

  it('鈔 ㄔㄠ, 夾 ㄐㄧㄚˊ, 張 ㄓㄤ, 換 ㄏㄨㄢˋ, 找 ㄓㄠˇ, 給 ㄍㄟˇ, 錢 ㄑㄧㄢˊ, 和 ㄏㄜˊ, 百 ㄅㄞˇ, 長 ㄔㄤˊ (長條)', () => {
    const want: Record<string, string> = { 鈔: 'ㄔㄠ', 夾: 'ㄐㄧㄚˊ', 張: 'ㄓㄤ', 換: 'ㄏㄨㄢˋ', 找: 'ㄓㄠˇ', 給: 'ㄍㄟˇ', 錢: 'ㄑㄧㄢˊ', 和: 'ㄏㄜˊ', 百: 'ㄅㄞˇ', 長: 'ㄔㄤˊ', 壺: 'ㄏㄨˊ', 傘: 'ㄙㄢˇ' };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });

  it('當 is ㄉㄤ when someone plays a part (孩子當客人), ㄉㄤˋ in 當作', () => {
    expect(wrongly(lines, '當', (r) => r.reading === (r.after === '作' ? 'ㄉㄤˋ' : 'ㄉㄤ'))).toEqual([]);
  });
});
