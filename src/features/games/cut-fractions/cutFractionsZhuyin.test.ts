import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  CUT_LEVELS,
  FOODS,
  FOOD_NAME,
  SIDE_OPTIONS,
  YES_NO_OPTIONS,
  askText,
  cutHints,
  cutTask,
  findingLine,
  foundLine,
  fracValue,
  lookLine,
  pictureLabel,
  retryLine,
  stagePicture,
  type FracTask,
  type View,
} from '../../../engine/math/cutFractions';

const VIEW: View = { cuts: 1, shaded: 0, chosen: null, hint: 0, solved: false };

/** The wrong things a child can confirm on a task (every option but the answer; a few shaded counts). */
function slips(t: FracTask): Array<{ chosen: string; shaded?: number }> {
  switch (t.kind) {
    case 'even':
      return YES_NO_OPTIONS.map((o) => ({ chosen: o.value }));
    case 'compare':
      return SIDE_OPTIONS.map((o) => ({ chosen: o.value }));
    case 'shade':
      return Array.from({ length: t.d }, (_, i) => ({ chosen: String(i + 1), shaded: i + 1 }));
    case 'units':
      return t.options.map((k) => ({ chosen: String(k) }));
    default:
      return t.options.map((r) => ({ chosen: fracValue(r) }));
  }
}

/** Every sentence the game can show or say, and the captions in its pictures. */
export function allCutLines(): string[] {
  const out = new Set<string>([
    ...CUT_LEVELS,
    ...SIDE_OPTIONS.map((o) => o.label),
    ...YES_NO_OPTIONS.map((o) => o.label),
    ...FOODS.map((f) => FOOD_NAME[f]),
    '切成幾份',
    '減少切成幾份',
    '增加切成幾份',
    '擦一份',
    '塗一份',
    '塗顏色',
    '確定',
    '重新選',
    '再想想',
    '下一個',
    '完成這一小段',
    '你選的',
    '你塗的',
    '上面',
    '下面',
  ]);
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 150; seed++) {
        const t = cutTask(level, seed, slot);
        const add = (s: string | null | undefined) => s && out.add(s);
        [askText(t), lookLine(t), foundLine(t), ...cutHints(t)].forEach(add);
        const views: View[] = [VIEW, { ...VIEW, hint: 3 }, { ...VIEW, solved: true }, { ...VIEW, cuts: t.kind === 'cut' ? t.d : 1 }];
        for (const s of slips(t)) {
          add(retryLine(t, s.chosen, s.shaded ?? 0));
          views.push({ ...VIEW, chosen: s.chosen, shaded: s.shaded ?? 0 });
        }
        if (t.kind === 'cut') for (let c = 1; c <= 12; c++) views.push({ ...VIEW, cuts: c });
        if (t.kind === 'shade') for (let c = 0; c <= t.d; c++) views.push({ ...VIEW, shaded: c });
        for (const v of views) {
          add(pictureLabel(t, v));
          for (const lane of stagePicture(t, v).lanes) add(lane.caption);
        }
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'cut-fractions');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  for (const id of ['J1', 'J2', 'J3', 'J4']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  for (const idea of PLAY_IDEAS.filter((p) => p.strand === 'J')) [idea.title, idea.materials, ...idea.steps, idea.say].forEach((s) => out.add(s));
  out.add(STAGES.find((s) => s.id === 'J')!.description);
  out.add(STRAND_GUIDE.J);
  return [...out];
}

type At = { before: string; before4: string; after: string; reading: string | null | undefined };
/** Readings of one character in a sentence (in order), with its neighbours in the text. */
function readings(text: string, ch: string): At[] {
  const toks = annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>;
  const read = toks.filter((t) => t.kind === 'han' && t.char === ch).map((t) => t.reading);
  const at = [...text].flatMap((c, i, all) => (c === ch ? [{ before: all[i - 1] ?? '', before4: all.slice(Math.max(0, i - 4), i).join(''), after: all[i + 1] ?? '' }] : []));
  return at.map((r, k) => ({ ...r, reading: read[k] }));
}
/** Lines where some `ch` is not read as `ok` says. */
const wrongly = (lines: string[], ch: string, ok: (r: At) => boolean) => lines.filter((s) => readings(s, ch).some((r) => !ok(r)));

describe('切一切: zhuyin', () => {
  const lines = allCutLines();

  it('has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(200);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });
});

describe('切一切: polyphones (教育部《國語辭典簡編本》)', () => {
  const lines = allCutLines();

  it('數 the verb is ㄕㄨˇ (數一數, 數有幾個, 一份一份數); the noun is ㄕㄨˋ (分數, 份數, 格數, 上下的數)', () => {
    const noun = (r: At) => r.before !== '' && '分份格的'.includes(r.before) && r.before4 !== '一份一份';
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(lines.some((s) => s.includes('數一數'))).toBe(true);
  });

  it('分 is ㄈㄣ (平分, 幾分之一, 分數) except in 部分 ㄅㄨˋ ㄈㄣˋ', () => {
    expect(wrongly(lines, '分', (r) => r.reading === (r.before === '部' ? 'ㄈㄣˋ' : 'ㄈㄣ'))).toEqual([]);
    expect(lines.some((s) => s.includes('塗色的部分'))).toBe(true);
  });

  it('切 ㄑㄧㄝ (切一切 too: not 一切 ㄑㄧㄝˋ), 得 ˙ㄉㄜ (切得一樣大, 看得出來)', () => {
    expect(wrongly(lines, '切', (r) => r.reading === 'ㄑㄧㄝ')).toEqual([]);
    expect(lines.some((s) => s.includes('切一切'))).toBe(true);
    expect(wrongly(lines, '得', (r) => r.reading === '˙ㄉㄜ')).toEqual([]);
  });

  it('還 ㄏㄞˊ, 著 in 接著 neutral, 一 keeps its own tone, 長 ㄔㄤˊ', () => {
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '著', (r) => r.reading === '˙ㄓㄜ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    expect(wrongly(lines, '長', (r) => r.reading === 'ㄔㄤˊ')).toEqual([]);
  });

  it('蔥油餅, 吐司, 蛋糕, 塗, 擦, 斜線, 虛線, 號碼, 剩, 越 … read as the dictionary has them', () => {
    const want: Record<string, string> = {
      蔥: 'ㄘㄨㄥ',
      油: 'ㄧㄡˊ',
      餅: 'ㄅㄧㄥˇ',
      吐: 'ㄊㄨˇ',
      司: 'ㄙ',
      蛋: 'ㄉㄢˋ',
      糕: 'ㄍㄠ',
      塗: 'ㄊㄨˊ',
      擦: 'ㄘㄚ',
      斜: 'ㄒㄧㄝˊ',
      虛: 'ㄒㄩ',
      線: 'ㄒㄧㄢˋ',
      號: 'ㄏㄠˋ',
      碼: 'ㄇㄚˇ',
      剩: 'ㄕㄥˋ',
      越: 'ㄩㄝˋ',
      半: 'ㄅㄢˋ',
      平: 'ㄆㄧㄥˊ',
      份: 'ㄈㄣˋ',
      條: 'ㄊㄧㄠˊ',
      張: 'ㄓㄤ',
      和: 'ㄏㄜˊ',
      都: 'ㄉㄡ',
      少: 'ㄕㄠˇ',
      好: 'ㄏㄠˇ',
      中: 'ㄓㄨㄥ',
      了: '˙ㄌㄜ',
      對: 'ㄉㄨㄟˋ',
      齊: 'ㄑㄧˊ',
      較: 'ㄐㄧㄠˋ',
    };
    const off = Object.entries(want).flatMap(([ch, r]) => wrongly(lines, ch, (x) => x.reading === r).map((s) => `${ch}: ${s}`));
    expect(off).toEqual([]);
  });

  it('never says 真分數, 假分數 or 帶分數 to the child', () => {
    const child = lines.filter((s) => !s.includes('不寫成帶分數') && !s.includes('真分數／假分數'));
    expect(child.filter((s) => /真分數|假分數|帶分數|又.分之/.test(s))).toEqual([]);
  });
});
