import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  PIECE_NAME,
  PLACES,
  PLACE_HEAD,
  SIDE_OPTIONS,
  THOU_LEVELS,
  askText,
  boardLabel,
  findingLine,
  foundLine,
  lookLine,
  noPieces,
  numberName,
  piecesOf,
  retryLine,
  stepPartPieces,
  stepSign,
  taskPieces,
  thouHints,
  thouTask,
  unpackOne,
  packOne,
} from '../../../engine/math/thousands';

/** Every sentence the game can show or say. */
export function allThouLines(): string[] {
  const out = new Set<string>([
    ...THOU_LEVELS,
    ...SIDE_OPTIONS.map((o) => o.label),
    ...PLACES.flatMap((k) => [PLACE_HEAD[k], `拿走一個${PIECE_NAME[k]}`, `放一個${PIECE_NAME[k]}`]),
    '拆開一個千',
    '裝一箱',
    '裝箱',
    '裝積木',
    '全部拿走',
    '聽數字',
    '確定',
    '再想想',
    '下一個',
    '完成這一小段',
    '你選的',
    '你裝的',
    '左邊',
    '右邊',
    '十個百裝成一個千。',
    '一個千拆開，變成十個百。',
  ]);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 200; seed++) {
        const t = thouTask(level, seed, slot);
        const add = (s: string | null) => s && out.add(s);
        [askText(t), lookLine(t), boardLabel(t, taskPieces(t)), foundLine(t), ...thouHints(t)].forEach(add);
        if (t.kind === 'step') {
          add(stepSign(t));
          add(boardLabel(t, stepPartPieces(t)));
          add(boardLabel(t, piecesOf(t.answer)));
        }
        if (t.kind === 'compare') for (const v of ['left', 'same', 'right']) if (v !== t.answer) add(retryLine(t, v));
        if ('options' in t) for (const v of t.options) add(retryLine(t, String(v)));
        if (t.kind === 'build') {
          add(numberName(t.n));
          for (const n of [t.n % 1000 || 5, t.n + 1, 9999]) add(retryLine(t, '', piecesOf(n)));
          add(boardLabel(t, noPieces()));
          add(boardLabel(t, piecesOf(t.n)));
        }
        if (t.kind === 'unpack') add(boardLabel(t, unpackOne(taskPieces(t)!)));
        if (t.kind === 'pack' && !t.bills) add(boardLabel(t, packOne(taskPieces(t)!)));
        if (t.kind === 'write') for (const v of t.options) add(boardLabel(t, piecesOf(v)));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'thousands');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  for (const id of ['E7', 'E8', 'E9', 'E10']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  const idea = PLAY_IDEAS.find((p) => p.id === 'e-four-digits');
  if (idea) [idea.title, idea.materials, ...idea.steps, idea.say].forEach((s) => out.add(s));
  out.add(STAGES.find((s) => s.id === 'E')!.description);
  out.add(STRAND_GUIDE.E);
  return [...out];
}

type At = { before: string; before2: string; before3: string; after: string; reading: string | null | undefined };
/** Readings of one character in a sentence (in order), with its neighbours in the text. */
function readings(text: string, ch: string): At[] {
  const toks = annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>;
  const read = toks.filter((t) => t.kind === 'han' && t.char === ch).map((t) => t.reading);
  const at = [...text].flatMap((c, i, all) => (c === ch ? [{ before: all[i - 1] ?? '', before2: all.slice(Math.max(0, i - 2), i).join(''), before3: all.slice(Math.max(0, i - 3), i).join(''), after: all[i + 1] ?? '' }] : []));
  return at.map((r, k) => ({ ...r, reading: read[k] }));
}
/** Lines where some `ch` is not read as `ok` says. */
const wrongly = (lines: string[], ch: string, ok: (r: At) => boolean) => lines.filter((s) => readings(s, ch).some((r) => !ok(r)));

describe('千的倉庫: zhuyin', () => {
  const lines = allThouLines();

  it('has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(200);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ (數一數, 一千一千數, 往回數, 接著數下去); the noun is ㄕㄨˋ (數字, 位數, 數名, 一個數, 兩個數)', () => {
    const noun = (r: At) => r.after === '字' || r.after === '名' || (r.before !== '' && '位的了寫'.includes(r.before)) || (/[一兩]個$/.test(r.before2) && !/個[一兩]個$/.test(r.before3));
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(lines.some((s) => s.includes('一千一千數'))).toBe(true);
  });

  it('還 ㄏㄞˊ, 著 in 接著 neutral, 一 keeps its own tone', () => {
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
  });

  it('倉庫 ㄘㄤ ㄎㄨˋ, 拆 ㄔㄞ, 箱 ㄒㄧㄤ, 疊 ㄉㄧㄝˊ, 層 ㄘㄥˊ, 當成 ㄉㄤˋ, 為止 ㄨㄟˊ, 倒過來 ㄉㄠˋ … (教育部《國語辭典簡編本》)', () => {
    const want: Record<string, string> = {
      倉: 'ㄘㄤ',
      庫: 'ㄎㄨˋ',
      拆: 'ㄔㄞ',
      箱: 'ㄒㄧㄤ',
      疊: 'ㄉㄧㄝˊ',
      層: 'ㄘㄥˊ',
      框: 'ㄎㄨㄤ',
      千: 'ㄑㄧㄢ',
      萬: 'ㄨㄢˋ',
      零: 'ㄌㄧㄥˊ',
      位: 'ㄨㄟˋ',
      少: 'ㄕㄠˇ',
      好: 'ㄏㄠˇ',
      中: 'ㄓㄨㄥ',
      間: 'ㄐㄧㄢ',
      當: 'ㄉㄤˋ',
      為: 'ㄨㄟˊ',
      倒: 'ㄉㄠˋ',
      據: 'ㄐㄩˋ',
      曆: 'ㄌㄧˋ',
      籤: 'ㄑㄧㄢ',
      都: 'ㄉㄡ',
      空: 'ㄎㄨㄥ',
      和: 'ㄏㄜˊ',
      塊: 'ㄎㄨㄞˋ',
      積: 'ㄐㄧ',
    };
    for (const [ch, r] of Object.entries(want)) expect(wrongly(lines, ch, (x) => x.reading === r), ch).toEqual([]);
  });
});
