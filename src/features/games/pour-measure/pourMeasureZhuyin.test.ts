import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS, STAGES } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../grownups/content/playIdeas';
import { ACTIVITIES } from '../../../world/activities';
import {
  CHANGE_OPTIONS,
  POUR_LEVELS,
  SHAPE_NAME,
  SHAPES,
  SIDE_OPTIONS,
  askText,
  boardLabel,
  findingLine,
  foundEquation,
  foundLine,
  lookLine,
  optionLabel,
  pourHints,
  pourSlotTask,
  retryLine,
} from '../../../engine/math/pourMeasure';
import { amountText } from '../../../engine/math/units';

/** Every sentence the game can show or say. */
export function allPourLines(): string[] {
  const out = new Set<string>([
    ...POUR_LEVELS,
    ...SIDE_OPTIONS.map((o) => o.label),
    ...CHANGE_OPTIONS.map((o) => o.label),
    ...SHAPES.map((k) => SHAPE_NAME[k]),
    // buttons, captions and notes (PourMeasure.game.tsx, PourBoard.tsx, MeasuringCup.tsx)
    '重新裝滿',
    '把左邊倒進右邊',
    '倒掉',
    '倒一杯',
    '用小杯子倒一杯',
    '用大杯子倒一杯',
    '左邊也用小杯子量',
    '右邊也用小杯子量',
    '把瓶子倒進量杯',
    '倒回去',
    '倒在一起',
    '放大看',
    '縮小看',
    '倒水',
    '看量杯',
    '倒了一杯。',
    '倒了一杯。滿了。',
    '倒掉了，空了。',
    '左邊也用小杯子量了。',
    '右邊也用小杯子量了。',
    '瓶子又裝滿水了。',
    '倒在一起了。',
    '倒回去了。',
    '倒了',
    '小杯子',
    '大杯子',
    '你選的',
    '倒出的水',
    '量杯',
    '直式',
    '公升',
    '毫升',
    '1 公升',
    '加',
    '減',
    '確定',
    '重新選',
    '再想想',
    '下一個',
    '完成這一小段',
    '左邊',
    '右邊',
  ]);
  const add = (s: string | null | undefined) => s && out.add(s);
  for (let level = 0; level < 4; level++) {
    add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 120; seed++) {
        const t = pourSlotTask(level, seed, slot);
        [askText(t), lookLine(t), foundLine(t), foundEquation(t), ...pourHints(t)].forEach(add);
        for (const poured of [0, 1, 2, 8]) for (const tags of [false, true]) add(boardLabel(t, { poured, tags }));
        const values = 'options' in t ? t.options.map(String) : t.kind === 'big-cup' ? ['fewer', 'same', 'more'] : ['left', 'same', 'right'];
        for (const v of values) {
          add(optionLabel(t, v));
          add(retryLine(t, v));
        }
        if (t.kind === 'pour') {
          add(`${SHAPE_NAME[t.left.shape]}又裝滿水了。`);
        }
        if (t.kind === 'sub') {
          add(`倒出 ${amountText(t.b)}`);
          add(`倒出 ${amountText(t.b)}了。`);
        }
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'pour-measure');
  if (act) [act.name, act.invite, act.purpose].forEach(add);
  for (const id of ['K1', 'K2', 'K3', 'K4']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach(add);
    add(SKILL_GUIDE[id]);
  }
  for (const id of ['k-pour-water', 'k-litre-cup']) {
    const idea = PLAY_IDEAS.find((p) => p.id === id);
    if (idea) [idea.title, idea.materials, ...idea.steps, idea.say].forEach(add);
  }
  add(STAGES.find((s) => s.id === 'K')!.description);
  add(STRAND_GUIDE.K);
  return [...out];
}

type At = { before: string; before2: string; after: string; after2: string; reading: string | null | undefined };
/** Readings of one character in a sentence (in order), with its neighbours in the text. */
function readings(text: string, ch: string): At[] {
  const toks = annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>;
  const read = toks.filter((t) => t.kind === 'han' && t.char === ch).map((t) => t.reading);
  const at = [...text].flatMap((c, i, all) => (c === ch ? [{ before: all[i - 1] ?? '', before2: all.slice(Math.max(0, i - 2), i).join(''), after: all[i + 1] ?? '', after2: all.slice(i + 1, i + 3).join('') }] : []));
  return at.map((r, k) => ({ ...r, reading: read[k] }));
}
/** Lines where some `ch` is not read as `ok` says. */
const wrongly = (lines: string[], ch: string, ok: (r: At) => boolean) => lines.filter((s) => readings(s, ch).some((r) => !ok(r)));

describe('倒一倒: zhuyin', () => {
  const lines = allPourLines();

  it('has a reading for every hanzi', () => {
    expect(lines.length).toBeGreaterThan(300);
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('倒 is ㄉㄠˋ (pour) everywhere: 倒一杯, 倒進, 倒在一起, 倒出, 倒掉, 倒回去', () => {
    expect(wrongly(lines, '倒', (r) => r.reading === 'ㄉㄠˋ')).toEqual([]);
  });

  it('量 to measure is ㄌㄧㄤˊ (量杯, 用杯子量, 量過了, 量一量); the amount is ㄌㄧㄤˋ (容量, 重量, 量感)', () => {
    const noun = (r: At) => r.before === '容' || r.before === '重' || r.after === '感';
    expect(wrongly(lines, '量', (r) => r.reading === (noun(r) ? 'ㄌㄧㄤˋ' : 'ㄌㄧㄤˊ'))).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ (數一數, 數杯數, 一杯一杯數, 五個一數); the noun is ㄕㄨˋ (杯數, 公升數, 數字)', () => {
    const noun = (r: At) => r.before === '杯' || r.before === '升' || r.before === '位' || r.before === '名' || r.after === '字';
    expect(wrongly(lines, '數', (r) => r.reading === (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ'))).toEqual([]);
    expect(lines.some((s) => s.includes('數杯數'))).toBe(true);
  });

  it('空 ㄎㄨㄥ, 還 ㄏㄞˊ, 得 in 裝得 neutral, 只 ㄓˇ, 一 keeps its own tone', () => {
    expect(wrongly(lines, '空', (r) => r.reading === 'ㄎㄨㄥ')).toEqual([]);
    expect(wrongly(lines, '還', (r) => r.reading === 'ㄏㄞˊ')).toEqual([]);
    expect(wrongly(lines, '得', (r) => r.reading === '˙ㄉㄜ')).toEqual([]);
    expect(wrongly(lines, '只', (r) => r.reading === 'ㄓˇ')).toEqual([]);
    expect(wrongly(lines, '一', (r) => r.reading === 'ㄧ')).toEqual([]);
    // 杯子, 瓶子, 罐子, 鍋子, 盒子: the 子 is neutral
    expect(wrongly(lines, '子', (r) => r.reading === '˙ㄗ')).toEqual([]);
  });

  it('the new words: 保溫瓶, 水壺, 罐子, 鍋子, 牛奶盒, 毫升, 縮小', () => {
    const read = (s: string) => annotate(s).flatMap((t) => (t.kind === 'han' ? [t.reading] : []));
    expect(read('保溫瓶')).toEqual(['ㄅㄠˇ', 'ㄨㄣ', 'ㄆㄧㄥˊ']);
    expect(read('水壺')).toEqual(['ㄕㄨㄟˇ', 'ㄏㄨˊ']);
    expect(read('罐子')).toEqual(['ㄍㄨㄢˋ', '˙ㄗ']);
    expect(read('鍋子')).toEqual(['ㄍㄨㄛ', '˙ㄗ']);
    expect(read('牛奶盒')).toEqual(['ㄋㄧㄡˊ', 'ㄋㄞˇ', 'ㄏㄜˊ']);
    expect(read('毫升')).toEqual(['ㄏㄠˊ', 'ㄕㄥ']);
    expect(read('縮小看')).toEqual(['ㄙㄨㄛ', 'ㄒㄧㄠˇ', 'ㄎㄢˋ']);
  });
});
