import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../../components/zhuyin/annotate';
import { SKILLS } from '../../../curriculum/skills/skills';
import { SKILL_GUIDE } from '../../grownups/content/skillGuide';
import { ACTIVITIES } from '../../../world/activities';
import {
  CHANGE_OPTIONS,
  MEASURE_LEVELS,
  askText,
  boardLabel,
  checkLine,
  compareOptions,
  findingLine,
  foundLine,
  givenText,
  laneText,
  lookLine,
  measureHints,
  measureTask,
  retryLine,
  type LaneStatus,
} from '../../../engine/math/measure';

const LANES: LaneStatus[] = ['empty', 'short', 'exact', 'over'];

/** Every sentence the game can show or say. */
function allLines(): string[] {
  const out = new Set<string>([...MEASURE_LEVELS, ...CHANGE_OPTIONS.map((o) => o.label), '兩個的左邊沒有對齊。', '對齊左邊', '拿走一隻', '放一隻鞋', '下一個', '完成這一小段']);
  for (const ask of ['longer', 'shorter'] as const) compareOptions(ask).forEach((o) => out.add(o.label));
  for (let level = 0; level < 4; level++) {
    out.add(findingLine(level));
    for (let slot = 0; slot < 4; slot++)
      for (let seed = 1; seed <= 300; seed++) {
        const t = measureTask(level, seed, slot);
        const add = (s: string | null) => s && out.add(s);
        [askText(t), givenText(t), lookLine(t), foundLine(t), boardLabel(t, false), boardLabel(t, true), ...measureHints(t)].forEach(add);
        const values = t.kind === 'compare' ? ['top', 'same', 'bottom'] : t.kind === 'fewer' ? ['fewer', 'same', 'more'] : t.options.map(String);
        for (const v of values) for (const lane of LANES) add(retryLine(t, v, lane));
        if (t.kind === 'fewer') {
          add(checkLine(t));
          add(`按「放一隻鞋」，用${t.second}號鞋排到右邊。`);
        }
        if (t.kind !== 'compare') for (const lane of LANES) add(laneText(lane, t.bar));
      }
  }
  const act = ACTIVITIES.find((a) => a.id === 'measure');
  if (act) [act.name, act.invite, act.purpose].forEach((s) => out.add(s));
  for (const id of ['B7', 'B8', 'B9']) {
    const sk = SKILLS.find((s) => s.id === id);
    if (sk) [sk.name, sk.description].forEach((s) => out.add(s));
    out.add(SKILL_GUIDE[id]);
  }
  return [...out];
}

/** Readings of one character in a sentence (in order), with its neighbours in the text. */
function readings(text: string, ch: string) {
  const toks = annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>;
  const read = toks.filter((t) => t.kind === 'han' && t.char === ch).map((t) => t.reading);
  const at = [...text].flatMap((c, i, all) => (c === ch ? [{ before: all[i - 1] ?? '', after: all[i + 1] ?? '' }] : []));
  return at.map((r, k) => ({ ...r, reading: read[k] }));
}

describe('量一量: zhuyin', () => {
  const lines = allLines();

  it('has a reading for every hanzi', () => {
    expect(lines.flatMap((s) => missingReadings(s))).toEqual([]);
  });

  it('量 is the verb ㄌㄧㄤˊ everywhere (量一量, 用尺量, 鞋子來量)', () => {
    const wrong = lines.filter((s) => readings(s, '量').some((r) => r.reading !== 'ㄌㄧㄤˊ'));
    expect(wrong).toEqual([]);
  });

  it('長 is ㄔㄤˊ (長短, 一樣長, 幾公分長)', () => {
    const wrong = lines.filter((s) => readings(s, '長').some((r) => r.reading !== 'ㄔㄤˊ'));
    expect(wrong).toEqual([]);
  });

  it('數 the verb is ㄕㄨˇ; only 數字, 步數（, 隻數越 (nouns) are ㄕㄨˋ', () => {
    const noun = (r: { before: string; after: string }) => r.after === '字' || (r.before === '步' && r.after === '（') || (r.before === '隻' && r.after === '越');
    const wrong = lines.filter((s) => readings(s, '數').some((r) => r.reading !== (noun(r) ? 'ㄕㄨˋ' : 'ㄕㄨˇ')));
    expect(wrong).toEqual([]);
  });

  it('得 after a verb is neutral (伸得比較遠, 停得比較近)', () => {
    const wrong = lines.filter((s) => readings(s, '得').some((r) => r.reading !== '˙ㄉㄜ'));
    expect(wrong).toEqual([]);
  });
});
