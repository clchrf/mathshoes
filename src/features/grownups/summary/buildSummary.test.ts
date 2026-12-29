import { describe, expect, it } from 'vitest';
import { EMPTY_OBSERVATION, type SkillObservation } from '../../../engine/assessment/skillStatus';
import { DEFAULT_SETTINGS } from '../../settings/settingsModel';
import { ACTIVITY_BY_ID } from '../../../world/activities';
import { MAP_SKILLS } from '../../../curriculum/skills/skills';
import { SUMMARY_LIMITS, activityOfKey, buildSummary, dayText, preferenceLines, summaryLines, type SummaryRecords } from './buildSummary';

const at = (m: number, d: number, y = 2026) => new Date(y, m - 1, d, 10).getTime();
const obs = (o: Partial<SkillObservation>): SkillObservation => ({ ...EMPTY_OBSERVATION, ...o });
/** 學會 by the two-days, two-activities rule */
const can = (masteredOn?: string, extra: Partial<SkillObservation> = {}) =>
  obs({ independent: 3, indDays: ['2026-11-03', '2026-11-10'], indContexts: ['game:shoe-path', 'lesson:balls-explore'], lastAt: at(11, 10), masteredOn, ...extra });

/** A realistic record: about seven weeks of short play. */
const REALISTIC: SummaryRecords = {
  skills: {
    A1: can('2026-11-10'),
    A3: can('2026-11-20', { lastAt: at(11, 20) }),
    A4: can('2026-12-01', { lastAt: at(12, 1) }),
    C2: obs({ independent: 1, supported: 3, lastAt: at(12, 15), indDays: ['2026-12-15'], indContexts: ['game:shoe-trains'] }),
    C5: obs({ supported: 2, incorrect: 1, lastAt: at(12, 18) }),
    B5: obs({ independent: 1, incorrect: 1, lastAt: at(12, 12), indDays: ['2026-12-12'], indContexts: ['game:lily-pad'] }),
    D1: obs({ independent: 1, lastAt: at(12, 19), indDays: ['2026-12-19'], indContexts: ['game:story-problems'] }),
    E7: obs({ supported: 1, lastAt: at(12, 20) }),
  },
  activityLog: { 'shoe-path': { lastAt: at(11, 20) }, 'town-bus': { lastAt: at(12, 2) } },
  practiceDays: {
    'game:shoe-path': ['2026-11-03', '2026-11-10', '2026-11-20'],
    'shoe-path': ['2026-11-20'],
    'lesson:balls-explore': ['2026-11-10'],
    'game:shoe-trains': ['2026-12-01', '2026-12-15'],
    'game:lily-pad': ['2026-12-12'],
    'game:story-problems': ['2026-12-19'],
    'game:thousands': ['2026-12-20'],
    explore: ['2026-11-02'],
  },
};

/** Words a page about a child must never show (CLAUDE.md §1, §7). */
// (a skill name may say minutes, 數到 1 分: a number before 分 alone is not a score)
const SCORE = [/[%％]/, /\d+\s*[/／]\s*\d+/, /(得|拿|考)\s*\d+\s*分|滿分|\d\s*(名|級|顆星)/, /正確率|答對率|分數[：:]|百分等級|百分比[：:]|名次|排名第|第\s*\d+\s*名|平均|落後|超前|領先/];
const LABELS = [/ADHD|過動|自閉|遲緩|障礙|特殊|特教|低能力|資優|程度/];

function expectNoScores(lines: string[]) {
  for (const line of lines) {
    for (const re of [...SCORE, ...LABELS]) expect(line, `${line} ~ ${re}`).not.toMatch(re);
  }
}

describe('one-page summary builder', () => {
  it('no records: empty, so the page offers no print', () => {
    const s = buildSummary({ skills: {} });
    expect(s.empty).toBe(true);
    expect(s.mastered.items).toEqual([]);
    expect(s.activities.groups).toEqual([]);
    // only skips, or a clock from 1970, are not practice days either
    expect(buildSummary({ skills: {}, activityLog: {}, practiceDays: {} }).empty).toBe(true);
  });

  it('the period: first and last day with practice, and how many days', () => {
    const s = buildSummary(REALISTIC);
    expect(s.empty).toBe(false);
    expect(s.period).toBe('紀錄期間：2026 年 11 月 2 日～12 月 20 日，有練習的日子：11 天');
    // across a new year both years are written; one day is one date
    expect(buildSummary({ skills: {}, practiceDays: { explore: ['2026-12-30', '2027-01-04'] } }).period).toBe(
      '紀錄期間：2026 年 12 月 30 日～2027 年 1 月 4 日，有練習的日子：2 天',
    );
    expect(buildSummary({ skills: {}, practiceDays: { explore: ['2026-12-30'] } }).period).toBe('紀錄期間：2026 年 12 月 30 日，有練習的日子：1 天');
    // days before the site existed (a clock set wrong, lastAt: 1) are left out
    expect(buildSummary({ skills: { A1: obs({ independent: 1, lastAt: 1 }) }, practiceDays: { explore: ['1970-01-01', 'soon', '2026-12-05'] } }).period).toBe(
      '紀錄期間：2026 年 12 月 5 日，有練習的日子：1 天',
    );
  });

  it('最近學會的: skills at the site’s mastery status, newest first, with the date', () => {
    const s = buildSummary(REALISTIC);
    expect(s.mastered.items.map((x) => [x.id, x.date])).toEqual([
      ['A4', '12 月 1 日'],
      ['A3', '11 月 20 日'],
      ['A1', '11 月 10 日'],
    ]);
    expect(s.mastered.items[0].name).toBe('最後數到的就是全部');
    expect(s.mastered.more).toBe('');
  });

  it('older records: the second day without a hint as the date, or no date when the record cannot know it', () => {
    const s = buildSummary({
      skills: {
        // kept before masteredOn existed: the two-days rule was met on the second day
        A1: obs({ independent: 3, indDays: ['2026-11-09', '2026-11-03', '2026-11-15'], indContexts: ['a', 'b'], lastAt: at(11, 15) }),
        // the older rule (no days kept at all)
        A2: obs({ independent: 4, lastAt: at(11, 1) }),
        // successes from before days were kept count as one unknown day
        A3: obs({ independent: 4, indDays: ['legacy', '2026-11-20'], indContexts: ['legacy', 'b'], lastAt: at(11, 20) }),
      },
    });
    expect(s.mastered.items.map((x) => [x.id, x.date])).toEqual([
      ['A1', '11 月 9 日'],
      ['A2', undefined],
      ['A3', undefined],
    ]);
  });

  it('正在練習的: on the record but not 學會 yet, most recent first', () => {
    const s = buildSummary(REALISTIC);
    expect(s.learning.items.map((x) => x.id)).toEqual(['E7', 'D1', 'C5', 'C2', 'B5']);
  });

  it('常用提示的地方: often helped by a hint, phrased as where to sit beside the child', () => {
    const s = buildSummary({
      ...REALISTIC,
      skills: {
        ...REALISTIC.skills,
        // hints often, but already 學會: not listed
        A1: can('2026-11-10', { supported: 6 }),
        // more often without a hint: not listed
        B5: obs({ independent: 4, supported: 2, lastAt: at(12, 12) }),
        // one hint is not "often"
        E7: obs({ supported: 1, lastAt: at(12, 20) }),
      },
    });
    expect(s.hints.items.map((h) => h.id)).toEqual(['C5', 'C2']);
    // where it was practised (activities on the record that practise it)
    expect(s.hints.items[1]).toEqual({ id: 'C2', name: '十以內的組合', where: '練習的地方：鞋子接龍' });
    // practised only somewhere else (e.g. the 探險小任務): no place to name
    expect(s.hints.items[0].where).toBe('');
  });

  it('activities: name and days, grouped by strand, 試用中 marked, keys from every kind of record', () => {
    const s = buildSummary(REALISTIC);
    const flat = s.activities.groups.map((g) => [g.strand, g.title, g.activities.map((a) => `${a.name} ${a.days}`.trim())]);
    expect(flat).toEqual([
      ['A', '認識數量', ['走步道 3 天', '數一數 1 天']],
      ['B', '數量關係', ['跳到荷葉 1 天']],
      ['C', '組成與拆解', ['鞋子接龍 2 天']],
      ['D', '加減法概念', ['小鎮故事題 1 天', '公車站 1 天']],
      ['E', '十進位與位值', ['千的倉庫（試用中） 1 天']],
    ]);
    const thousands = s.activities.groups.find((g) => g.strand === 'E')!.activities[0];
    expect(thousands.trial).toBe(true);
    expect(ACTIVITY_BY_ID.thousands.trial).toBe(true);
    // an activity known only from a success without a hint (older records): listed, days unknown
    const old = buildSummary({ skills: { C5: obs({ independent: 1, indDays: ['legacy'], indContexts: ['lesson:make-ten'], lastAt: at(12, 1) }) } });
    expect(old.activities.groups).toEqual([{ strand: 'C', title: '組成與拆解', activities: [{ id: 'make-ten', name: '湊十', trial: false, days: '' }] }]);
  });

  it('reads activity ids and record contexts, and nothing else', () => {
    expect(activityOfKey('shoe-path')?.id).toBe('shoe-path');
    expect(activityOfKey('game:lily-pad')?.id).toBe('lily-pad');
    expect(activityOfKey('lesson:make-ten')?.id).toBe('make-ten');
    expect(activityOfKey('theater:ep-steps')?.id).toBe('ep-steps');
    for (const k of ['explore', 'other', 'toString', 'constructor', 'game:nope', ':x', 'constructor:x', 'hasOwnProperty:make-ten']) expect(activityOfKey(k), k).toBeUndefined();
  });

  it('long lists are cut to fit one page, with 「還有○項」', () => {
    const many = MAP_SKILLS.slice(0, 10);
    const skills = Object.fromEntries(many.map((s, i) => [s.id, can(`2026-12-${String(i + 1).padStart(2, '0')}`)]));
    const s = buildSummary({ skills });
    expect(s.mastered.items).toHaveLength(SUMMARY_LIMITS.mastered);
    expect(s.mastered.more).toBe('還有 4 項');
    // the newest are the ones kept
    expect(s.mastered.items[0].date).toBe('12 月 10 日');

    // 20 activities: the ones played on most days are kept, the rest summed up
    const ids = ['shoe-path', 'lily-pad', 'number-match', 'measure', 'firefly-glance', 'fact-friends', 'shoe-trains', 'pack-tens', 'garden-patterns', 'garden-clock', 'clock-minutes', 'calendar', 'times-tables', 'how-think', 'story-problems', 'coin-purse', 'big-bills', 'equal-groups', 'pack-and-share', 'thousands'];
    const practiceDays = Object.fromEntries(ids.map((id, i) => [`game:${id}`, Array.from({ length: 20 - i }, (_, d) => `2026-11-${String(d + 1).padStart(2, '0')}`)]));
    const t = buildSummary({ skills: {}, practiceDays });
    const shown = t.activities.groups.flatMap((g) => g.activities.map((a) => a.id));
    expect(shown).toHaveLength(SUMMARY_LIMITS.activities);
    expect(shown).toContain('shoe-path');
    expect(shown).not.toContain('thousands');
    expect(t.activities.more).toBe(`還有 ${20 - SUMMARY_LIMITS.activities} 項`);
  });

  it('preferences are what is on, in plain words, never a need', () => {
    expect(preferenceLines(DEFAULT_SETTINGS)).toEqual(['字旁邊有注音']);
    expect(
      preferenceLines({ ...DEFAULT_SETTINGS, zhuyinMode: 'off', speechMode: 'all', speechRate: 0.7, largeButtons: true, scanMode: 'keys', motion: 'off', tapGuard: true, textScale: 1.25 }),
    ).toEqual(['點一下就念出來', '念得慢一點', '字大一點', '大按鈕', '用一兩個按鍵玩（選項一個一個亮起）', '誤觸保護（很快按兩下只算一下）', '畫面不動（動畫關掉）']);
    expect(preferenceLines({ ...DEFAULT_SETTINGS, zhuyinMode: 'off' })).toEqual([]);
    for (const line of preferenceLines({ ...DEFAULT_SETTINGS, speechMode: 'content', largeButtons: true, buttonSpacing: true, scanMode: 'auto', focusMode: true, highContrast: true, hintStart: 3 })) {
      expect(line).not.toMatch(/需要|必須|因為|困難|不能|不會/);
    }
  });

  it('dates in words', () => {
    expect(dayText('2026-12-03')).toBe('2026 年 12 月 3 日');
    expect(dayText('2026-12-03', false)).toBe('12 月 3 日');
  });

  it('no percentages, scores, rankings or labels anywhere in the text', () => {
    const full = buildSummary(REALISTIC);
    const prefs = preferenceLines({ ...DEFAULT_SETTINGS, speechMode: 'all', largeButtons: true, scanMode: 'auto', motion: 'off', tapGuard: true, highContrast: true, focusMode: true, hintStart: 3, textScale: 1.5, buttonSpacing: true });
    const lines = summaryLines(full, prefs);
    expect(lines.length).toBeGreaterThan(30);
    expectNoScores(lines);
    // the only numbers the summary itself writes: dates, numbers of days, 還有○項
    expect(full.period).toMatch(/^紀錄期間：\d{4} 年 \d+ 月 \d+ 日(～(\d{4} 年 )?\d+ 月 \d+ 日)?，有練習的日子：\d+ 天$/);
    for (const m of full.mastered.items) expect(m.date ?? '').toMatch(/^((\d{4} 年 )?\d+ 月 \d+ 日)?$/);
    for (const g of full.activities.groups) for (const a of g.activities) expect(a.days).toMatch(/^(\d+ 天)?$/);
    for (const more of [full.mastered.more, full.learning.more, full.hints.more, full.activities.more]) expect(more).toMatch(/^(還有 \d+ 項)?$/);
    // every skill and activity name the page could print, at once
    const everything: SummaryRecords = {
      skills: Object.fromEntries(MAP_SKILLS.map((s, i) => [s.id, i % 2 ? can('2026-12-01') : obs({ supported: 3, lastAt: at(12, 2) })])),
      practiceDays: Object.fromEntries(Object.keys(ACTIVITY_BY_ID).map((id) => [id, ['2026-12-01']])),
    };
    expectNoScores(summaryLines(buildSummary(everything, { mastered: 999, learning: 999, hints: 999, activities: 999 }), prefs));
    expectNoScores(summaryLines(buildSummary({ skills: {} }), null));
  });
});
