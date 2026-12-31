// The grade-3 skills written down in batch 0 (docs/ROADMAP.md): batches 1–3
// need I13–I16, E7–E10, J1–J4, K1–K8 and G18–G21. They are planned until
// their activity ships (batch 1: I13–I16 in 寫成除法, E7–E10 in 千的倉庫; batch 2: J1–J4 in 切一切; 試用中), have real prerequisites, a grown-up guide line, and every
// character reads the way 教育部《國語辭典簡編本》 has it.
import { describe, expect, it } from 'vitest';
import { annotate, missingReadings } from '../../components/zhuyin/annotate';
import { SKILL_GUIDE, STRAND_GUIDE } from '../../features/grownups/content/skillGuide';
import { PLAY_IDEAS } from '../../features/grownups/content/playIdeas';
import { ACTIVITIES } from '../../world/activities';
import { TRAJECTORY } from '../../world/journey';
import { SKILLS, SKILL_BY_ID, STAGES } from './skills';

const range = (p: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${p}${a + i}`);
const GRADE3 = [...range('I', 13, 16), ...range('E', 7, 10), ...range('J', 1, 4), ...range('K', 1, 8), ...range('G', 18, 21)];
/** Shipped so far (batch 1): 寫成除法 observes I13–I16, 千的倉庫 E7–E10; batch 2: 切一切 J1–J4, 倒一倒 K1–K4. */
const SHIPPED = [...range('I', 13, 16), ...range('E', 7, 10), ...range('J', 1, 4), ...range('K', 1, 4)];

/** reading of each hanzi in `text`, as the site shows it */
const readings = (text: string) => annotate(text).flatMap((t) => (t.kind === 'han' ? [`${t.char}${t.reading}`] : []));

describe('grade-3 skills (batch 0)', () => {
  it('has all 24: the shipped ones observed by a 試用中 activity, the rest planned with no activity yet', () => {
    for (const id of GRADE3) {
      expect(SKILL_BY_ID[id], id).toBeTruthy();
      const shipped = SHIPPED.includes(id);
      expect(SKILL_BY_ID[id].planned, id).toBe(shipped ? undefined : true);
      const observers = ACTIVITIES.filter((a) => a.skillIds.includes(id));
      if (shipped) {
        expect(observers.length, id).toBeGreaterThan(0);
        // until a person reviews it (docs/ROADMAP.md §5)
        expect(observers.every((a) => a.trial), id).toBe(true);
      } else expect(observers, id).toEqual([]);
    }
    expect(SKILLS.filter((s) => s.planned).map((s) => s.id).sort()).toEqual(GRADE3.filter((id) => !SHIPPED.includes(id)).sort());
  });

  it('names the strands as the plan does', () => {
    const title = (id: string) => STAGES.find((s) => s.id === id)?.title;
    expect(title('I')).toBe('乘法、除法與倍');
    expect(title('J')).toBe('分數');
    expect(title('K')).toBe('量和單位');
    for (const id of range('J', 1, 4)) expect(SKILL_BY_ID[id].stage).toBe('J');
    for (const id of range('K', 1, 8)) expect(SKILL_BY_ID[id].stage).toBe('K');
  });

  it('every prerequisite exists, comes earlier on the trajectory, and nothing loops', () => {
    for (const s of SKILLS) {
      for (const p of s.prerequisites) {
        expect(SKILL_BY_ID[p], `${s.id} → ${p}`).toBeTruthy();
        expect(TRAJECTORY.indexOf(p), `${p} before ${s.id}`).toBeLessThan(TRAJECTORY.indexOf(s.id));
      }
    }
    for (const id of GRADE3) expect(SKILL_BY_ID[id].prerequisites.length, id).toBeGreaterThan(0);
  });

  it('each rung of a planned game leads to the next (stepUpLevel order)', () => {
    for (const chain of [range('I', 13, 16), range('E', 7, 10), range('J', 1, 3), range('K', 1, 4), range('K', 5, 8), range('G', 18, 21)]) {
      for (let i = 1; i < chain.length; i++) expect(SKILL_BY_ID[chain[i]].prerequisites, chain[i]).toContain(chain[i - 1]);
    }
  });

  it('has a short grown-up guide line for each, and for the new strands', () => {
    for (const id of GRADE3) {
      expect(SKILL_GUIDE[id], id).toBeTruthy();
      expect(SKILL_GUIDE[id].length, id).toBeLessThan(140);
    }
    expect(STRAND_GUIDE.J).toBeTruthy();
    expect(STRAND_GUIDE.K).toBeTruthy();
  });
});

describe('grade-3 wording: zhuyin', () => {
  const texts = [
    ...GRADE3.flatMap((id) => [SKILL_BY_ID[id].name, SKILL_BY_ID[id].description, SKILL_GUIDE[id]]),
    ...STAGES.filter((s) => 'IJK'.includes(s.id)).flatMap((s) => [s.title, s.description, STRAND_GUIDE[s.id]]),
    ...PLAY_IDEAS.filter((i) => i.strand === 'J' || i.strand === 'K').flatMap((i) => [i.title, i.materials, i.say, ...i.steps]),
  ];

  it('has a reading for every character', () => {
    expect([...new Set(texts.flatMap((t) => missingReadings(t)))]).toEqual([]);
  });

  it('reads the polyphones as the dictionary has them in these words', () => {
    // 量: noun ㄌㄧㄤˋ (容量、重量), verb ㄌㄧㄤˊ (用杯子量), 量杯 ㄌㄧㄤˊ ㄅㄟ
    expect(readings('用杯子量容量')).toEqual(['用ㄩㄥˋ', '杯ㄅㄟ', '子˙ㄗ', '量ㄌㄧㄤˊ', '容ㄖㄨㄥˊ', '量ㄌㄧㄤˋ']);
    expect(readings('看量杯')).toEqual(['看ㄎㄢˋ', '量ㄌㄧㄤˊ', '杯ㄅㄟ']);
    expect(readings('積木量')).toEqual(['積ㄐㄧ', '木ㄇㄨˋ', '量ㄌㄧㄤˊ']);
    expect(readings('重量')).toEqual(['重ㄓㄨㄥˋ', '量ㄌㄧㄤˋ']);
    // 秤 ㄔㄥˋ (the scale and the verb), 得 after a verb ˙ㄉㄜ
    expect(readings('秤一秤')).toEqual(['秤ㄔㄥˋ', '一ㄧ', '秤ㄔㄥˋ']);
    expect(readings('裝得多')).toEqual(['裝ㄓㄨㄤ', '得˙ㄉㄜ', '多ㄉㄨㄛ']);
    // 分 ㄈㄣ in 分數、幾分之一、分鐘、分母; 數 ㄕㄨˋ as a noun
    expect(readings('分數')).toEqual(['分ㄈㄣ', '數ㄕㄨˋ']);
    expect(readings('分母')).toEqual(['分ㄈㄣ', '母ㄇㄨˇ']);
    expect(readings('一分鐘')).toEqual(['一ㄧ', '分ㄈㄣ', '鐘ㄓㄨㄥ']);
    expect(readings('餘數')).toEqual(['餘ㄩˊ', '數ㄕㄨˋ']);
    // the unit words toSpeechText knows
    expect(readings('公升毫升公斤公克毫米公里萬億')).toEqual(['公ㄍㄨㄥ', '升ㄕㄥ', '毫ㄏㄠˊ', '升ㄕㄥ', '公ㄍㄨㄥ', '斤ㄐㄧㄣ', '公ㄍㄨㄥ', '克ㄎㄜˋ', '毫ㄏㄠˊ', '米ㄇㄧˇ', '公ㄍㄨㄥ', '里ㄌㄧˇ', '萬ㄨㄢˋ', '億ㄧˋ']);
  });
});
