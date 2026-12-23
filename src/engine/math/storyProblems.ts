// Pure logic for 小鎮故事題 (story-problems): short everyday stories from
// Taiwan (便利商店、公車站、夜市撈魚……) built on the four classic problem
// structures, each with the unknown in a different place:
//
//   join        start + change = result      (加入: 又來了一些)
//   separate    start − change = result      (拿走: 少了一些)
//   part-whole  part + part = whole          (部分和整體: 兩種合起來)
//   compare     smaller + difference = larger (比較: 相差多少)
//
// Every problem is three numbers with p + q = big:
//   join        start p, change q, result big
//   separate    start big, change (taken) q, result (left) p
//   part-whole  parts p and q, whole big
//   compare     smaller p, difference q, larger big
// and one of them is unknown (StoryKind). The answer is computed here, never
// typed into a template, and is never negative or zero.
//
// Rungs (STORY_LEVELS), by the largest number of the story (`big`):
//   0  join / separate, result unknown            big 3–10, parts ≥ 1 (D1, D3)
//   1  part-whole (whole or a part unknown) and
//      compare (difference unknown)               big 6–20, parts ≥ 2 (D2, D4, D5)
//   2  join / separate with the change or the
//      start unknown; compare with the larger or
//      the smaller unknown                        big 6–20, parts ≥ 2 (D6, D4)
//   3  all eleven kinds mixed                     big 21–99, parts ≥ 2, no
//                                                 regrouping (only places with
//                                                 room for such numbers)
// 12 places (STORY_CONTEXTS), each with all four structures; a new problem
// never comes from the place just played.
//
// The child sees the story and the question, never the equation: hint 4
// (示範一部分) shows the equation with a ?, and after the answer is found the
// equation is written out. Options: 3 neighbouring numbers, small → large,
// left → right (CLAUDE.md §5). Hints 1–4 and the retry line never name the
// answer (only numbers that are already in the story); only hint 5 (完整說明)
// and the lines said after a confirm do. Numbers are digits with a space on
// each side (有 8 個): the speech manager reads them. Wording is original,
// short and in Taiwan usage; the characters are the site's animal friends or
// plain roles (乘客、老闆、客人), never real people.

export type StoryGroup = 'join' | 'separate' | 'part-whole' | 'compare';

export type StoryKind =
  | 'join-result'
  | 'join-change'
  | 'join-start'
  | 'separate-result'
  | 'separate-change'
  | 'separate-start'
  | 'whole'
  | 'part'
  | 'compare-diff'
  | 'compare-larger'
  | 'compare-smaller';

export const STORY_KINDS: StoryKind[] = [
  'join-result',
  'join-change',
  'join-start',
  'separate-result',
  'separate-change',
  'separate-start',
  'whole',
  'part',
  'compare-diff',
  'compare-larger',
  'compare-smaller',
];

/** One problem, as saved: everything else (words, hints) is derived from it. */
export interface StoryTask {
  kind: StoryKind;
  /** a StoryContext id */
  context: string;
  p: number;
  q: number;
  /** p + q */
  big: number;
  answer: number;
  /** option numbers: contiguous, ascending */
  options: number[];
}

/** For grown-ups (GameDef.levels). */
export const STORY_LEVELS = ['加入和拿走（10 以內）', '合起來、拆開和比一比（20 以內）', '找出改變了多少或原來有多少（20 以內）', '全部混合（100 以內，不用進位、退位）'];
/** Problems in one short piece. */
export const STORY_PIECE = 4;

const RUNG_KINDS: StoryKind[][] = [
  ['join-result', 'separate-result'],
  ['whole', 'part', 'compare-diff'],
  ['join-change', 'join-start', 'separate-change', 'separate-start', 'compare-larger', 'compare-smaller'],
  STORY_KINDS,
];
/** [smallest, largest] value of `big` on each rung */
const RUNG_RANGE: [number, number][] = [
  [3, 10],
  [6, 20],
  [6, 20],
  [21, 99],
];

export const storyKindsOf = (level: number) => RUNG_KINDS[clampStoryLevel(level)];
export const storyRangeOf = (level: number) => RUNG_RANGE[clampStoryLevel(level)];
export const clampStoryLevel = (level: number) => Math.max(0, Math.min(RUNG_KINDS.length - 1, Math.round(level) || 0));

export function groupOf(kind: StoryKind): StoryGroup {
  if (kind.startsWith('join')) return 'join';
  if (kind.startsWith('separate')) return 'separate';
  if (kind.startsWith('compare')) return 'compare';
  return 'part-whole';
}

/** Which of the three numbers is unknown. */
export function unknownOf(kind: StoryKind): 'p' | 'q' | 'big' {
  switch (kind) {
    case 'join-result':
    case 'whole':
    case 'compare-larger':
    case 'separate-start':
      return 'big';
    case 'join-change':
    case 'separate-change':
    case 'part':
    case 'compare-diff':
      return 'q';
    default:
      return 'p'; // join-start, separate-result, compare-smaller
  }
}

/** Skills a problem observes. */
export function storySkills(kind: StoryKind): string[] {
  switch (kind) {
    case 'join-result':
      return ['D1', 'F6'];
    case 'join-change':
    case 'join-start':
      return ['D1', 'D6', 'F6'];
    case 'separate-result':
      return ['D3', 'F6'];
    case 'separate-change':
    case 'separate-start':
      return ['D3', 'D6', 'F6'];
    case 'whole':
      return ['D2', 'D5', 'F6'];
    case 'part':
      return ['D5', 'D6', 'F6'];
    default:
      return ['D4', 'F6'];
  }
}

/* --------------------------------------------------------------- contexts */

type N = number | null; // null = not told in the story (一些)

export interface StoryContext {
  id: string;
  /** child-facing title of the story card */
  title: string;
  /** the measure word every number in the story carries */
  unit: string;
  /** largest number that makes sense here (rung 3 uses contexts with room for 2-digit numbers) */
  max: number;
  join: { start: (n: N) => string; change: (n: N) => string; result: (n: number) => string; ask: [result: string, change: string, start: string]; tag: string };
  separate: { start: (n: N) => string; change: (n: N) => string; result: (n: number) => string; ask: [result: string, change: string, start: string]; tag: string };
  parts: { both: (p: number, q: number) => string; whole: (n: number) => string; one: (p: number) => string; ask: [whole: string, part: string]; tags: [string, string] };
  compare: { big: (n: number) => string; small: (n: number) => string; more: (d: number) => string; less: (d: number) => string; ask: [diff: string, larger: string, smaller: string]; tags: [larger: string, smaller: string] };
}

/** "有 8 個飯糰" or "有一些飯糰": `n` with its unit, or 一些 */
const amt = (n: N, unit: string) => (n === null ? '一些' : ` ${n} ${unit}`);

export const STORY_CONTEXTS: StoryContext[] = [
  {
    id: 'store',
    title: '便利商店',
    unit: '個',
    max: 99,
    join: {
      start: (n) => `便利商店的架子上有${amt(n, '個')}飯糰。`,
      change: (n) => `包包又放上${amt(n, '個')}飯糰。`,
      result: (n) => `現在架子上有 ${n} 個。`,
      ask: ['現在架子上有幾個飯糰？', '包包放上了幾個飯糰？', '架子上原來有幾個飯糰？'],
      tag: '放上',
    },
    separate: {
      start: (n) => `便利商店的架子上有${amt(n, '個')}飯糰。`,
      change: (n) => `早上賣掉了${amt(n, '個')}飯糰。`,
      result: (n) => `架子上還剩下 ${n} 個。`,
      ask: ['架子上還剩下幾個飯糰？', '早上賣掉了幾個飯糰？', '架子上原來有幾個飯糰？'],
      tag: '賣掉',
    },
    parts: {
      both: (p, q) => `架子上有 ${p} 個鮪魚飯糰和 ${q} 個雞肉飯糰。`,
      whole: (n) => `架子上一共有 ${n} 個飯糰。`,
      one: (p) => `其中 ${p} 個是鮪魚飯糰，其他的是雞肉飯糰。`,
      ask: ['架子上一共有幾個飯糰？', '雞肉飯糰有幾個？'],
      tags: ['鮪魚', '雞肉'],
    },
    compare: {
      big: (n) => `早上賣了 ${n} 個飯糰。`,
      small: (n) => `下午賣了 ${n} 個飯糰。`,
      more: (d) => `早上比下午多賣了 ${d} 個。`,
      less: (d) => `下午比早上少賣了 ${d} 個。`,
      ask: ['早上比下午多賣了幾個？', '早上賣了幾個飯糰？', '下午賣了幾個飯糰？'],
      tags: ['早上', '下午'],
    },
  },
  {
    id: 'bus',
    title: '公車站',
    unit: '位',
    max: 40,
    join: {
      start: (n) => `公車站有${amt(n, '位')}乘客在排隊。`,
      change: (n) => `又來了${amt(n, '位')}乘客。`,
      result: (n) => `現在有 ${n} 位乘客在排隊。`,
      ask: ['現在有幾位乘客在排隊？', '又來了幾位乘客？', '原來有幾位乘客在排隊？'],
      tag: '又來了',
    },
    separate: {
      start: (n) => `公車站有${amt(n, '位')}乘客在排隊。`,
      change: (n) => `公車來了，有${amt(n, '位')}乘客上車。`,
      result: (n) => `還有 ${n} 位乘客在等下一班車。`,
      ask: ['還有幾位乘客在等下一班車？', '有幾位乘客上車？', '原來有幾位乘客在排隊？'],
      tag: '上車',
    },
    parts: {
      both: (p, q) => `公車站有 ${p} 位大人和 ${q} 位小朋友在排隊。`,
      whole: (n) => `公車站一共有 ${n} 位乘客在排隊。`,
      one: (p) => `其中 ${p} 位是大人，其他的是小朋友。`,
      ask: ['一共有幾位乘客在排隊？', '有幾位小朋友在排隊？'],
      tags: ['大人', '小朋友'],
    },
    compare: {
      big: (n) => `第一站有 ${n} 位乘客在等車。`,
      small: (n) => `第二站有 ${n} 位乘客在等車。`,
      more: (d) => `第一站比第二站多 ${d} 位。`,
      less: (d) => `第二站比第一站少 ${d} 位。`,
      ask: ['第一站比第二站多幾位乘客？', '第一站有幾位乘客在等車？', '第二站有幾位乘客在等車？'],
      tags: ['第一站', '第二站'],
    },
  },
  {
    id: 'breakfast',
    title: '早餐店',
    unit: '份',
    max: 99,
    join: {
      start: (n) => `早餐店已經做好${amt(n, '份')}蛋餅。`,
      change: (n) => `包包又做了${amt(n, '份')}蛋餅。`,
      result: (n) => `現在一共有 ${n} 份。`,
      ask: ['現在一共有幾份蛋餅？', '包包又做了幾份蛋餅？', '原來已經做好幾份蛋餅？'],
      tag: '又做了',
    },
    separate: {
      start: (n) => `早餐店做了${amt(n, '份')}蛋餅。`,
      change: (n) => `客人買走了${amt(n, '份')}蛋餅。`,
      result: (n) => `還剩下 ${n} 份。`,
      ask: ['還剩下幾份蛋餅？', '客人買走了幾份蛋餅？', '早餐店原來做了幾份蛋餅？'],
      tag: '買走',
    },
    parts: {
      both: (p, q) => `早餐店做了 ${p} 份起司蛋餅和 ${q} 份玉米蛋餅。`,
      whole: (n) => `早餐店一共做了 ${n} 份蛋餅。`,
      one: (p) => `其中 ${p} 份是起司蛋餅，其他的是玉米蛋餅。`,
      ask: ['早餐店一共做了幾份蛋餅？', '玉米蛋餅有幾份？'],
      tags: ['起司', '玉米'],
    },
    compare: {
      big: (n) => `星期六賣了 ${n} 份蛋餅。`,
      small: (n) => `星期天賣了 ${n} 份蛋餅。`,
      more: (d) => `星期六比星期天多賣了 ${d} 份。`,
      less: (d) => `星期天比星期六少賣了 ${d} 份。`,
      ask: ['星期六比星期天多賣了幾份？', '星期六賣了幾份蛋餅？', '星期天賣了幾份蛋餅？'],
      tags: ['星期六', '星期天'],
    },
  },
  {
    id: 'red-envelope',
    title: '過年的紅包',
    unit: '元',
    max: 99,
    join: {
      start: (n) => (n === null ? '點點的撲滿裡有一些錢。' : `點點的撲滿裡有 ${n} 元。`),
      change: (n) => (n === null ? '過年時，點點把紅包裡的錢放進撲滿。' : `過年時，點點把紅包裡的 ${n} 元放進撲滿。`),
      result: (n) => `現在撲滿裡有 ${n} 元。`,
      ask: ['現在撲滿裡有幾元？', '紅包裡有幾元？', '撲滿裡原來有幾元？'],
      tag: '紅包',
    },
    separate: {
      start: (n) => (n === null ? '點點的紅包裡有一些錢。' : `點點的紅包裡有 ${n} 元。`),
      change: (n) => (n === null ? '點點用了一些錢買書。' : `點點用了 ${n} 元買書。`),
      result: (n) => `紅包裡還剩下 ${n} 元。`,
      ask: ['紅包裡還剩下幾元？', '點點用了幾元？', '紅包裡原來有幾元？'],
      tag: '買書',
    },
    parts: {
      both: (p, q) => `點點收到兩個紅包。第一個有 ${p} 元，第二個有 ${q} 元。`,
      whole: (n) => `點點收到兩個紅包，一共有 ${n} 元。`,
      one: (p) => `第一個紅包有 ${p} 元。`,
      ask: ['兩個紅包一共有幾元？', '第二個紅包有幾元？'],
      tags: ['第一個', '第二個'],
    },
    compare: {
      big: (n) => `點點的紅包有 ${n} 元。`,
      small: (n) => `排排的紅包有 ${n} 元。`,
      more: (d) => `點點的紅包比排排的多 ${d} 元。`,
      less: (d) => `排排的紅包比點點的少 ${d} 元。`,
      ask: ['點點的紅包比排排的多幾元？', '點點的紅包有幾元？', '排排的紅包有幾元？'],
      tags: ['點點', '排排'],
    },
  },
  {
    id: 'library',
    title: '圖書館',
    unit: '本',
    max: 99,
    join: {
      start: (n) => `圖書館的書架上有${amt(n, '本')}書。`,
      change: (n) => `查查又搬來${amt(n, '本')}書。`,
      result: (n) => `現在書架上有 ${n} 本。`,
      ask: ['現在書架上有幾本書？', '查查搬來了幾本書？', '書架上原來有幾本書？'],
      tag: '搬來',
    },
    separate: {
      start: (n) => `圖書館的書架上有${amt(n, '本')}書。`,
      change: (n) => `小朋友借走了${amt(n, '本')}書。`,
      result: (n) => `書架上還剩下 ${n} 本。`,
      ask: ['書架上還剩下幾本書？', '小朋友借走了幾本書？', '書架上原來有幾本書？'],
      tag: '借走',
    },
    parts: {
      both: (p, q) => `書架上有 ${p} 本故事書和 ${q} 本圖畫書。`,
      whole: (n) => `書架上一共有 ${n} 本書。`,
      one: (p) => `其中 ${p} 本是故事書，其他的是圖畫書。`,
      ask: ['書架上一共有幾本書？', '圖畫書有幾本？'],
      tags: ['故事書', '圖畫書'],
    },
    compare: {
      big: (n) => `排排今年看了 ${n} 本書。`,
      small: (n) => `查查今年看了 ${n} 本書。`,
      more: (d) => `排排比查查多看了 ${d} 本。`,
      less: (d) => `查查比排排少看了 ${d} 本。`,
      ask: ['排排比查查多看了幾本？', '排排今年看了幾本書？', '查查今年看了幾本書？'],
      tags: ['排排', '查查'],
    },
  },
  {
    id: 'pigeons',
    title: '公園的鴿子',
    unit: '隻',
    max: 99,
    join: {
      start: (n) => `公園的草地上有${amt(n, '隻')}鴿子。`,
      change: (n) => `又飛來${amt(n, '隻')}鴿子。`,
      result: (n) => `現在草地上有 ${n} 隻。`,
      ask: ['現在草地上有幾隻鴿子？', '飛來了幾隻鴿子？', '草地上原來有幾隻鴿子？'],
      tag: '飛來',
    },
    separate: {
      start: (n) => `公園的草地上有${amt(n, '隻')}鴿子。`,
      change: (n) => `有${amt(n, '隻')}鴿子飛走了。`,
      result: (n) => `草地上還剩下 ${n} 隻。`,
      ask: ['草地上還剩下幾隻鴿子？', '飛走了幾隻鴿子？', '草地上原來有幾隻鴿子？'],
      tag: '飛走',
    },
    parts: {
      both: (p, q) => `公園裡，樹上有 ${p} 隻鴿子，草地上有 ${q} 隻鴿子。`,
      whole: (n) => `公園裡一共有 ${n} 隻鴿子。`,
      one: (p) => `其中 ${p} 隻在樹上，其他的在草地上。`,
      ask: ['公園裡一共有幾隻鴿子？', '草地上有幾隻鴿子？'],
      tags: ['樹上', '草地上'],
    },
    compare: {
      big: (n) => `廣場上有 ${n} 隻鴿子。`,
      small: (n) => `草地上有 ${n} 隻鴿子。`,
      more: (d) => `廣場上的鴿子比草地上多 ${d} 隻。`,
      less: (d) => `草地上的鴿子比廣場上少 ${d} 隻。`,
      ask: ['廣場上的鴿子比草地上多幾隻？', '廣場上有幾隻鴿子？', '草地上有幾隻鴿子？'],
      tags: ['廣場', '草地'],
    },
  },
  {
    id: 'marbles',
    title: '彈珠',
    unit: '顆',
    max: 99,
    join: {
      start: (n) => `排排有${amt(n, '顆')}彈珠。`,
      change: (n) => `包包又送給排排${amt(n, '顆')}彈珠。`,
      result: (n) => `現在排排有 ${n} 顆。`,
      ask: ['現在排排有幾顆彈珠？', '包包送給排排幾顆彈珠？', '排排原來有幾顆彈珠？'],
      tag: '送來',
    },
    separate: {
      start: (n) => `排排有${amt(n, '顆')}彈珠。`,
      change: (n) => `排排送給點點${amt(n, '顆')}彈珠。`,
      result: (n) => `排排還剩下 ${n} 顆。`,
      ask: ['排排還剩下幾顆彈珠？', '排排送給點點幾顆彈珠？', '排排原來有幾顆彈珠？'],
      tag: '送出',
    },
    parts: {
      both: (p, q) => `排排有 ${p} 顆藍色彈珠和 ${q} 顆綠色彈珠。`,
      whole: (n) => `排排一共有 ${n} 顆彈珠。`,
      one: (p) => `其中 ${p} 顆是藍色的，其他的是綠色的。`,
      ask: ['排排一共有幾顆彈珠？', '綠色彈珠有幾顆？'],
      tags: ['藍色', '綠色'],
    },
    compare: {
      big: (n) => `排排有 ${n} 顆彈珠。`,
      small: (n) => `包包有 ${n} 顆彈珠。`,
      more: (d) => `排排比包包多 ${d} 顆。`,
      less: (d) => `包包比排排少 ${d} 顆。`,
      ask: ['排排比包包多幾顆彈珠？', '排排有幾顆彈珠？', '包包有幾顆彈珠？'],
      tags: ['排排', '包包'],
    },
  },
  {
    id: 'stickers',
    title: '貼紙',
    unit: '張',
    max: 99,
    join: {
      start: (n) => `小青蛙的貼紙簿裡有${amt(n, '張')}貼紙。`,
      change: (n) => `小青蛙又貼上${amt(n, '張')}貼紙。`,
      result: (n) => `現在貼紙簿裡有 ${n} 張。`,
      ask: ['現在貼紙簿裡有幾張貼紙？', '小青蛙貼上了幾張貼紙？', '貼紙簿裡原來有幾張貼紙？'],
      tag: '貼上',
    },
    separate: {
      start: (n) => `小青蛙有${amt(n, '張')}貼紙。`,
      change: (n) => `小青蛙把${amt(n, '張')}貼紙貼在卡片上。`,
      result: (n) => `小青蛙還剩下 ${n} 張。`,
      ask: ['小青蛙還剩下幾張貼紙？', '小青蛙貼了幾張在卡片上？', '小青蛙原來有幾張貼紙？'],
      tag: '用掉',
    },
    parts: {
      both: (p, q) => `小青蛙有 ${p} 張動物貼紙和 ${q} 張愛心貼紙。`,
      whole: (n) => `小青蛙一共有 ${n} 張貼紙。`,
      one: (p) => `其中 ${p} 張是動物貼紙，其他的是愛心貼紙。`,
      ask: ['小青蛙一共有幾張貼紙？', '愛心貼紙有幾張？'],
      tags: ['動物', '愛心'],
    },
    compare: {
      big: (n) => `小青蛙有 ${n} 張貼紙。`,
      small: (n) => `點點有 ${n} 張貼紙。`,
      more: (d) => `小青蛙比點點多 ${d} 張。`,
      less: (d) => `點點比小青蛙少 ${d} 張。`,
      ask: ['小青蛙比點點多幾張貼紙？', '小青蛙有幾張貼紙？', '點點有幾張貼紙？'],
      tags: ['小青蛙', '點點'],
    },
  },
  {
    id: 'fruit',
    title: '水果攤',
    unit: '顆',
    max: 99,
    join: {
      start: (n) => `水果攤上有${amt(n, '顆')}芭樂。`,
      change: (n) => `老闆又擺上${amt(n, '顆')}芭樂。`,
      result: (n) => `現在攤子上有 ${n} 顆。`,
      ask: ['現在攤子上有幾顆芭樂？', '老闆擺上了幾顆芭樂？', '水果攤上原來有幾顆芭樂？'],
      tag: '擺上',
    },
    separate: {
      start: (n) => `水果攤上有${amt(n, '顆')}芭樂。`,
      change: (n) => `客人買走了${amt(n, '顆')}芭樂。`,
      result: (n) => `攤子上還剩下 ${n} 顆。`,
      ask: ['攤子上還剩下幾顆芭樂？', '客人買走了幾顆芭樂？', '水果攤上原來有幾顆芭樂？'],
      tag: '買走',
    },
    parts: {
      both: (p, q) => `水果攤上有 ${p} 顆芭樂和 ${q} 顆橘子。`,
      whole: (n) => `水果攤上一共有 ${n} 顆水果。`,
      one: (p) => `其中 ${p} 顆是芭樂，其他的是橘子。`,
      ask: ['水果攤上一共有幾顆水果？', '橘子有幾顆？'],
      tags: ['芭樂', '橘子'],
    },
    compare: {
      big: (n) => `攤子上的芭樂有 ${n} 顆。`,
      small: (n) => `攤子上的橘子有 ${n} 顆。`,
      more: (d) => `芭樂比橘子多 ${d} 顆。`,
      less: (d) => `橘子比芭樂少 ${d} 顆。`,
      ask: ['芭樂比橘子多幾顆？', '攤子上的芭樂有幾顆？', '攤子上的橘子有幾顆？'],
      tags: ['芭樂', '橘子'],
    },
  },
  {
    id: 'fishing',
    title: '夜市撈魚',
    unit: '條',
    max: 20,
    join: {
      start: (n) => `點點在夜市撈魚，先撈到${amt(n, '條')}魚。`,
      change: (n) => `點點又撈到${amt(n, '條')}魚。`,
      result: (n) => `現在點點一共有 ${n} 條魚。`,
      ask: ['現在點點一共有幾條魚？', '點點後來又撈到幾條魚？', '點點先撈到幾條魚？'],
      tag: '又撈到',
    },
    separate: {
      start: (n) => `點點在夜市撈到${amt(n, '條')}魚。`,
      change: (n) => `點點把${amt(n, '條')}魚放回水裡。`,
      result: (n) => `點點還有 ${n} 條魚。`,
      ask: ['點點還有幾條魚？', '點點把幾條魚放回水裡？', '點點原來撈到幾條魚？'],
      tag: '放回',
    },
    parts: {
      both: (p, q) => `點點撈到 ${p} 條紅色的魚和 ${q} 條黑色的魚。`,
      whole: (n) => `點點一共撈到 ${n} 條魚。`,
      one: (p) => `其中 ${p} 條是紅色的，其他的是黑色的。`,
      ask: ['點點一共撈到幾條魚？', '黑色的魚有幾條？'],
      tags: ['紅色', '黑色'],
    },
    compare: {
      big: (n) => `點點撈到 ${n} 條魚。`,
      small: (n) => `包包撈到 ${n} 條魚。`,
      more: (d) => `點點比包包多撈到 ${d} 條。`,
      less: (d) => `包包比點點少撈到 ${d} 條。`,
      ask: ['點點比包包多撈到幾條？', '點點撈到幾條魚？', '包包撈到幾條魚？'],
      tags: ['點點', '包包'],
    },
  },
  {
    id: 'field-trip',
    title: '校外教學',
    unit: '片',
    max: 99,
    join: {
      start: (n) => `校外教學時，查查撿了${amt(n, '片')}樹葉。`,
      change: (n) => `查查又撿了${amt(n, '片')}樹葉。`,
      result: (n) => `現在查查有 ${n} 片樹葉。`,
      ask: ['現在查查有幾片樹葉？', '查查又撿了幾片樹葉？', '查查一開始撿了幾片樹葉？'],
      tag: '又撿了',
    },
    separate: {
      start: (n) => `校外教學時，查查撿了${amt(n, '片')}樹葉。`,
      change: (n) => `一陣風吹走了${amt(n, '片')}樹葉。`,
      result: (n) => `查查還有 ${n} 片。`,
      ask: ['查查還有幾片樹葉？', '風吹走了幾片樹葉？', '查查原來撿了幾片樹葉？'],
      tag: '吹走',
    },
    parts: {
      both: (p, q) => `查查撿了 ${p} 片黃色的樹葉和 ${q} 片綠色的樹葉。`,
      whole: (n) => `查查一共撿了 ${n} 片樹葉。`,
      one: (p) => `其中 ${p} 片是黃色的，其他的是綠色的。`,
      ask: ['查查一共撿了幾片樹葉？', '綠色的樹葉有幾片？'],
      tags: ['黃色', '綠色'],
    },
    compare: {
      big: (n) => `查查撿了 ${n} 片樹葉。`,
      small: (n) => `排排撿了 ${n} 片樹葉。`,
      more: (d) => `查查比排排多撿了 ${d} 片。`,
      less: (d) => `排排比查查少撿了 ${d} 片。`,
      ask: ['查查比排排多撿了幾片？', '查查撿了幾片樹葉？', '排排撿了幾片樹葉？'],
      tags: ['查查', '排排'],
    },
  },
  {
    id: 'mrt',
    title: '捷運',
    unit: '位',
    max: 99,
    join: {
      start: (n) => `捷運車廂裡有${amt(n, '位')}乘客。`,
      change: (n) => `到站了，又有${amt(n, '位')}乘客上車。`,
      result: (n) => `現在車廂裡有 ${n} 位。`,
      ask: ['現在車廂裡有幾位乘客？', '有幾位乘客上車？', '車廂裡原來有幾位乘客？'],
      tag: '上車',
    },
    separate: {
      start: (n) => `捷運車廂裡有${amt(n, '位')}乘客。`,
      change: (n) => `到站了，有${amt(n, '位')}乘客下車。`,
      result: (n) => `車廂裡還有 ${n} 位。`,
      ask: ['車廂裡還有幾位乘客？', '有幾位乘客下車？', '車廂裡原來有幾位乘客？'],
      tag: '下車',
    },
    parts: {
      both: (p, q) => `捷運車廂裡有 ${p} 位乘客坐著，${q} 位乘客站著。`,
      whole: (n) => `捷運車廂裡一共有 ${n} 位乘客。`,
      one: (p) => `其中 ${p} 位坐著，其他的站著。`,
      ask: ['車廂裡一共有幾位乘客？', '站著的乘客有幾位？'],
      tags: ['坐著', '站著'],
    },
    compare: {
      big: (n) => `第一節車廂有 ${n} 位乘客。`,
      small: (n) => `第二節車廂有 ${n} 位乘客。`,
      more: (d) => `第一節車廂比第二節多 ${d} 位。`,
      less: (d) => `第二節車廂比第一節少 ${d} 位。`,
      ask: ['第一節車廂比第二節多幾位乘客？', '第一節車廂有幾位乘客？', '第二節車廂有幾位乘客？'],
      tags: ['第一節', '第二節'],
    },
  },
];

export const STORY_CONTEXT_BY_ID: Record<string, StoryContext> = Object.fromEntries(STORY_CONTEXTS.map((c) => [c.id, c]));

const contextOf = (t: { context: string }) => STORY_CONTEXT_BY_ID[t.context] ?? STORY_CONTEXTS[0];

/* ------------------------------------------------------------ the numbers */

/** Small deterministic PRNG (mulberry32): the same seed gives the same problem. */
function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three neighbouring numbers that hold `answer` (never below 0), ascending. */
export function storyOptions(answer: number, shift: number): number[] {
  const s = Math.max(0, Math.min(2, Math.floor(shift)));
  const start = Math.max(0, answer - s);
  return [start, start + 1, start + 2];
}

/** The answer of a problem: the unknown one of p, q, big. */
export function answerOf(kind: StoryKind, p: number, q: number): number {
  const u = unknownOf(kind);
  return u === 'p' ? p : u === 'q' ? q : p + q;
}

/** Adding the ones of p and q needs no regrouping (so big − q needs none either). */
export const noRegrouping = (p: number, q: number) => (p % 10) + (q % 10) <= 9 && p + q <= 99;

/** Smallest part on a rung: never 0 in a story, and past rung 0 not 1 either (12 and 1 is not much of a story). */
export const smallestPart = (level: number) => (clampStoryLevel(level) === 0 ? 1 : 2);

/** Does (p, q) fit rung `level`? */
export function fitsRung(level: number, p: number, q: number, max = 99): boolean {
  const [lo, hi] = storyRangeOf(level);
  const big = p + q;
  const least = smallestPart(level);
  if (p < least || q < least || big < lo || big > Math.min(hi, max)) return false;
  return clampStoryLevel(level) < 3 || noRegrouping(p, q);
}

/** Contexts that have room for rung `level`'s numbers. */
export const contextsFor = (level: number) => STORY_CONTEXTS.filter((c) => c.max >= Math.min(storyRangeOf(level)[1], 40));

/** A problem from its parts (tests and saved states use this too). */
export function makeStoryTask(kind: StoryKind, context: string, p: number, q: number, shift = 1): StoryTask {
  const answer = answerOf(kind, p, q);
  return { kind, context, p, q, big: p + q, answer, options: storyOptions(answer, shift) };
}

type Prev = { kind: string; context: string; p: number; q: number };
const sameTask = (a: Prev, b?: Prev) => !!b && a.kind === b.kind && a.context === b.context && a.p === b.p && a.q === b.q;

/**
 * A new problem for `level`, never the same (nor the same story place) as the
 * one just played. `want` asks for one of the rung's kinds (the printed sheet
 * takes turns); the seed's draw is made either way, so a seed gives the same
 * place and numbers as before.
 */
export function storyTask(level: number, seed: number, prev?: Prev, want?: StoryKind): StoryTask {
  const rung = clampStoryLevel(level);
  const rand = seededRandom(seed);
  const kinds = RUNG_KINDS[rung];
  const drawn = kinds[Math.floor(rand() * kinds.length)];
  const kind = want && kinds.includes(want) ? want : drawn;
  const all = contextsFor(rung);
  const places = all.filter((c) => c.id !== prev?.context);
  const ctx = (places.length ? places : all)[Math.floor(rand() * (places.length || all.length))];
  const [lo, hi] = storyRangeOf(rung);
  const top = Math.min(hi, ctx.max);
  // the whole first (so small and large wholes are equally likely), then a split of it
  for (let tries = 0; tries < 50; tries++) {
    const big = lo + Math.floor(rand() * (top - lo + 1));
    const splits: number[] = [];
    for (let p = 1; p < big; p++) if (fitsRung(rung, p, big - p, ctx.max)) splits.push(p);
    if (!splits.length) continue;
    const p = splits[Math.floor(rand() * splits.length)];
    const t = makeStoryTask(kind, ctx.id, p, big - p, rand() * 3);
    if (!sameTask(t, prev)) return t;
  }
  // unreachable with the ranges above; keep a valid problem anyway
  const p0 = rung === 3 ? 10 : smallestPart(rung);
  return makeStoryTask(kind, ctx.id, p0, lo - p0, 1);
}

/* ------------------------------------------------------------------ words */

/** The story sentences (the unknown is told as 一些 or not told at all). */
export function storyLines(t: StoryTask): string[] {
  const c = contextOf(t);
  const { p, q, big } = t;
  switch (t.kind) {
    case 'join-result':
      return [c.join.start(p), c.join.change(q)];
    case 'join-change':
      return [c.join.start(p), c.join.change(null), c.join.result(big)];
    case 'join-start':
      return [c.join.start(null), c.join.change(q), c.join.result(big)];
    case 'separate-result':
      return [c.separate.start(big), c.separate.change(q)];
    case 'separate-change':
      return [c.separate.start(big), c.separate.change(null), c.separate.result(p)];
    case 'separate-start':
      return [c.separate.start(null), c.separate.change(q), c.separate.result(p)];
    case 'whole':
      return [c.parts.both(p, q)];
    case 'part':
      return [c.parts.whole(big), c.parts.one(p)];
    case 'compare-diff':
      return [c.compare.big(big), c.compare.small(p)];
    case 'compare-larger':
      return [c.compare.small(p), c.compare.more(q)];
    case 'compare-smaller':
      return [c.compare.big(big), c.compare.less(q)];
  }
}

/** The question: one 幾 followed by the measure word. */
export function storyQuestion(t: StoryTask): string {
  const c = contextOf(t);
  switch (t.kind) {
    case 'join-result':
      return c.join.ask[0];
    case 'join-change':
      return c.join.ask[1];
    case 'join-start':
      return c.join.ask[2];
    case 'separate-result':
      return c.separate.ask[0];
    case 'separate-change':
      return c.separate.ask[1];
    case 'separate-start':
      return c.separate.ask[2];
    case 'whole':
      return c.parts.ask[0];
    case 'part':
      return c.parts.ask[1];
    case 'compare-diff':
      return c.compare.ask[0];
    case 'compare-larger':
      return c.compare.ask[1];
    case 'compare-smaller':
      return c.compare.ask[2];
  }
}

/** The story and the question, for 聽故事. */
export const storyText = (t: StoryTask) => [...storyLines(t), storyQuestion(t)].join('');

/** The numbers the story tells (the two that are not the unknown). */
export function shownNumbers(t: StoryTask): number[] {
  const u = unknownOf(t.kind);
  return [u === 'p' ? null : t.p, u === 'q' ? null : t.q, u === 'big' ? null : t.big].filter((k): k is number => k !== null);
}

/** The question answered: "現在架子上有幾個飯糰？" → "現在架子上有 13 個飯糰". */
export const answerSentence = (t: StoryTask) => storyQuestion(t).replace('幾', ` ${t.answer} `).replace(/？$/, '');

/** The equation that matches the story, with the unknown as ?, e.g. 8＋?＝13. */
export function equationText(t: StoryTask): string {
  const { p, q, big } = t;
  switch (t.kind) {
    case 'join-result':
    case 'whole':
    case 'compare-larger':
      return `${p}＋${q}＝?`;
    case 'join-change':
    case 'part':
      return `${p}＋?＝${big}`;
    case 'join-start':
      return `?＋${q}＝${big}`;
    case 'separate-result':
    case 'compare-smaller':
      return `${big}－${q}＝?`;
    case 'separate-change':
      return `${big}－?＝${p}`;
    case 'separate-start':
      return `?－${q}＝${p}`;
    case 'compare-diff':
      return `${big}－${p}＝?`;
  }
}

/** The equation solved: 8＋5＝13. */
export const solvedText = (t: StoryTask) => equationText(t).replace('?', String(t.answer));

/** The same three numbers the other way round (加減互相還原), for kinds whose ? is not the result. */
export function inverseText(t: StoryTask): string | null {
  const { p, q, big } = t;
  switch (t.kind) {
    case 'join-change':
    case 'part':
    case 'separate-change':
      return `${big}－${p}＝${q}`;
    case 'join-start':
      return `${big}－${q}＝${p}`;
    case 'separate-start':
      return `${p}＋${q}＝${big}`;
    default:
      return null;
  }
}

/** An equation in words, for text that is also spoken: 8＋?＝13 → "8 加多少等於 13". */
export function equationWords(eq: string): string {
  const words: Record<string, string> = { '＋': '加', '－': '減', '＝': '等於', '?': '多少' };
  const parts = eq.split(/([＋－＝])/).map((s) => words[s] ?? s);
  return parts.reduce((out, w, i) => (i === 0 ? w : out + (/\d$/.test(out) || /^\d/.test(w) ? ' ' : '') + w), '');
}

/** Is `n` written in `line` as a whole number (not inside 130)? */
const names = (line: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(line);

const tensOf = (n: number) => n - (n % 10);
const steps = (from: number, dir: 1 | -1, k: number) => Array.from({ length: k }, (_, i) => from + dir * (i + 1)).join('、');

/** Ways to show the first part of a + b (never the sum itself). */
function addDemos(a: number, b: number): string[] {
  const A = Math.max(a, b);
  const B = Math.min(a, b);
  if (A + B <= 20) {
    const out: string[] = [];
    if (A < 10 && A + B > 10) out.push(`先把 ${A} 湊成 10：${B} 拆成 ${10 - A} 和 ${A + B - 10}。`);
    const k = Math.min(2, B - 1);
    out.push(k > 0 ? `從 ${A} 往上數 ${B} 下：${steps(A, 1, k)}……` : `從 ${A} 再往上數 1 下。`);
    return out;
  }
  if (B < 10) return [`十位不變，先算個位：${A % 10}＋${B}。`, '十位不變，先算個位。'];
  return [`先算十位：${tensOf(A)}＋${tensOf(B)}，再算個位：${A % 10}＋${B % 10}。`, '先算十位，再算個位。'];
}

/** Ways to show the first part of m − s (never the difference itself). */
function subDemos(m: number, s: number): string[] {
  if (m <= 20) {
    const out: string[] = [];
    if (m > 10 && s < 10 && m - s < 10) out.push(`先從 ${m} 拿走 ${m - 10}，變成 10，再拿走 ${s - (m - 10)}。`);
    const k = Math.min(2, s - 1);
    out.push(k > 0 ? `從 ${m} 往回數 ${s} 下：${steps(m, -1, k)}……` : `從 ${m} 往回數 1 下。`);
    return out;
  }
  if (s < 10) return [`十位不變，先算個位：${m % 10}－${s}。`, '十位不變，先算個位。'];
  return [`先算十位：${tensOf(m)}－${tensOf(s)}，再算個位：${m % 10}－${s % 10}。`, '先算十位，再算個位。'];
}

/** Counting up from `from` to `to` (how far apart), first steps only. */
function upDemos(from: number, to: number): string[] {
  if (to > 20) return [];
  const k = Math.min(2, to - from - 1);
  return [k > 0 ? `從 ${from} 往上數到 ${to}：${steps(from, 1, k)}……，數了幾下？` : `從 ${from} 往上數到 ${to}，數了幾下？`];
}

function demoFor(t: StoryTask): string {
  const { p, q, big } = t;
  let ways: string[];
  switch (t.kind) {
    case 'join-result':
    case 'whole':
    case 'compare-larger':
    case 'separate-start':
      ways = addDemos(p, q);
      break;
    case 'separate-result':
    case 'compare-smaller':
    case 'join-start':
      ways = subDemos(big, q);
      break;
    default:
      // how far from p to big: count up when that is the short way, else take p away
      ways = big - p <= p ? [...upDemos(p, big), ...subDemos(big, p)] : [...subDemos(big, p), ...upDemos(p, big)];
  }
  // a demo that happens to write the answer is skipped (unless the story already says that number)
  const said = shownNumbers(t).includes(t.answer);
  return ways.find((w) => said || !names(w, t.answer)) ?? '';
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function storyHints(t: StoryTask): string[] {
  const { p, q, big } = t;
  const model = `可以寫成：${equationWords(equationText(t))}。${demoFor(t)}`;
  const inv = inverseText(t);
  const full = `${solvedText(t)}${inv ? `，也就是 ${inv}` : ''}，所以${answerSentence(t)}。`;
  const lines: Record<StoryKind, [string, string, string]> = {
    'join-result': ['再聽一次故事：一開始有多少？後來又多了多少？', `又多了，會變多：把 ${p} 和 ${q} 合起來。`, `看看圖：原來的 ${p} 和後來的 ${q} 接在一起，就是現在的全部。`],
    'join-change': ['再聽一次故事：一開始有多少？最後變成多少？', `從 ${p} 變成 ${big}，多了多少？可以從 ${p} 往上數到 ${big}。`, `看看圖：現在的全部是 ${big}，原來的是 ${p}，問號是後來多的。`],
    'join-start': ['再聽一次故事：後來多了多少？最後變成多少？', `原來的加上 ${q}，變成 ${big}。從 ${big} 拿走後來的 ${q}，就是原來的。`, `看看圖：現在的全部是 ${big}，後來多的是 ${q}，問號是原來的。`],
    'separate-result': ['再聽一次故事：一開始有多少？少了多少？', `少了，會變少：從 ${big} 拿走 ${q}。`, `看看圖：原來的全部是 ${big}，少掉 ${q}，問號是剩下的。`],
    'separate-change': ['再聽一次故事：一開始有多少？最後剩下多少？', `從 ${big} 變成 ${p}，少了多少？可以從 ${p} 往上數到 ${big}。`, `看看圖：原來的全部是 ${big}，剩下 ${p}，問號是少掉的。`],
    'separate-start': ['再聽一次故事：少了多少？最後剩下多少？', `剩下的 ${p}，加上少掉的 ${q}，就是原來的。`, `看看圖：剩下的 ${p} 和少掉的 ${q} 接在一起，就是原來的全部。`],
    whole: ['再聽一次故事：有哪兩種？各有多少？', `兩種合起來就是全部：把 ${p} 和 ${q} 合起來。`, `看看圖：${p} 和 ${q} 接在一起，就是全部。`],
    part: ['再聽一次故事：全部有多少？其中一種有多少？', `全部是 ${big}，其中一種是 ${p}。從 ${big} 拿走 ${p}，就是另一種。`, `看看圖：全部是 ${big}，一部分是 ${p}，問號是另一部分。`],
    'compare-diff': ['再聽一次故事：兩邊各有多少？哪一邊比較多？', `一個對一個比，多出來的就是相差的。可以從 ${p} 往上數到 ${big}。`, `看看圖：上面一條是 ${big}，下面一條是 ${p}，問號是多出來的那一段。`],
    'compare-larger': ['再聽一次故事：哪一邊有多少，故事說了？另一邊比它多了多少？', `比 ${p} 多 ${q}，就是 ${p} 再加上 ${q}。`, `看看圖：下面一條是 ${p}，上面一條比它多 ${q}，問號是上面那一條。`],
    'compare-smaller': ['再聽一次故事：哪一邊有多少，故事說了？另一邊比它少了多少？', `比 ${big} 少 ${q}，就是從 ${big} 拿走 ${q}。`, `看看圖：上面一條是 ${big}，下面一條比它少 ${q}，問號是下面那一條。`],
  };
  return [...lines[t.kind], model, full];
}

/** After a confirmed option that does not match: what to look at, never the answer. */
export function retryLine(t: StoryTask, chosen: number): string {
  const { p, q, big } = t;
  const look: Record<StoryKind, string> = {
    'join-result': `原來有 ${p}，又多了 ${q}，合起來是多少？再算一次。`,
    'join-change': `從 ${p} 要變成 ${big}，中間多了多少？再數一數。`,
    'join-start': `原來的再加上 ${q}，要剛好是 ${big}。`,
    'separate-result': `從 ${big} 拿走 ${q}，還剩多少？再算一次。`,
    'separate-change': `從 ${big} 變成 ${p}，中間少了多少？再數一數。`,
    'separate-start': `原來的拿走 ${q}，要剛好剩下 ${p}。`,
    whole: `${p} 和 ${q} 合起來是全部，再算一次。`,
    part: `另一部分加上 ${p}，要剛好是 ${big}。`,
    'compare-diff': `${big} 和 ${p} 一個對一個比，多出來多少？`,
    'compare-larger': `比 ${p} 多 ${q}，要從 ${p} 再加上 ${q}。`,
    'compare-smaller': `比 ${big} 少 ${q}，要從 ${big} 拿走 ${q}。`,
  };
  return `你選了 ${chosen}。${look[t.kind]}`;
}

/** Said when a problem appears (the host's line; never a number). */
export const lookLine = (t: StoryTask) => `來聽${contextOf(t).title}的故事，再想一想。`;

/** Said after the answer is found: the answer in the story's words, and the equation. */
export const foundLine = (t: StoryTask) => `對，${answerSentence(t)}，${solvedText(t)}。`;

/**
 * The finding at the end of a piece (a math idea, not praise). The shell
 * shows it after 「剛剛你發現了：」, so it does not repeat those words.
 */
export function findingLine(t: StoryTask): string {
  const finding: Record<StoryKind, string> = {
    'join-result': '又多了一些，就是把兩個數合起來，用加法。',
    'join-change': '要找多了多少，可以從原來的往上數到現在的。',
    'join-start': '要找原來有多少，可以從現在的全部拿走後來多的。',
    'separate-result': '少了一些，就是從原來的拿走，用減法。',
    'separate-change': '要找少了多少，可以從剩下的往上數到原來的。',
    'separate-start': '剩下的加上少掉的，就是原來的。',
    whole: '兩部分合起來，就是全部。',
    part: '全部拿走一部分，就是另一部分。',
    'compare-diff': '一個對一個比，多出來的那一段就是相差多少。',
    'compare-larger': '比它多，就是再加上去。',
    'compare-smaller': '比它少，就是從它拿走。',
  };
  return finding[t.kind];
}

/* ---------------------------------------------------------------- picture */

export interface BarPart {
  /** the number shown, or null for ? */
  value: number | null;
  /** the true size, for the bar's proportions only (never written) */
  size: number;
  label: string;
  /** the difference segment of a compare picture (drawn dashed, not a thing anyone has) */
  gap?: boolean;
}

/**
 * Hint 3 (圖像輔助): a bar picture of the structure. Part-whole kinds: the
 * whole on top, the two parts below. Compare kinds: the larger on top, the
 * smaller and the difference below. Known numbers are written; the unknown
 * is ?.
 */
export function storyPicture(t: StoryTask): { top: BarPart[]; bottom: BarPart[] } {
  const c = contextOf(t);
  const u = unknownOf(t.kind);
  const part = (slot: 'p' | 'q' | 'big', label: string, gap?: boolean): BarPart => ({ value: u === slot ? null : t[slot], size: t[slot], label, gap });
  switch (groupOf(t.kind)) {
    case 'join':
      return { top: [part('big', '現在')], bottom: [part('p', '原來'), part('q', c.join.tag)] };
    case 'separate':
      return { top: [part('big', '原來')], bottom: [part('p', '剩下'), part('q', c.separate.tag)] };
    case 'part-whole':
      return { top: [part('big', '全部')], bottom: [part('p', c.parts.tags[0]), part('q', c.parts.tags[1])] };
    case 'compare':
      return { top: [part('big', c.compare.tags[0])], bottom: [part('p', c.compare.tags[1]), part('q', '相差', true)] };
  }
}

/* ------------------------------------------------------------ paper sheet */

/** The measure word of a problem, the one right after 幾 in its question (個, 條, 元 …). */
export const storyUnit = (t: StoryTask) => contextOf(t).unit;

/** Problems on one printed page (故事題學習單). */
export const STORY_SHEET_SIZES = [4, 6] as const;

/** Problem `i`'s seed on sheet `seed`, try `k`: a hash, so neighbouring sheets share nothing. */
const sheetSeed = (seed: number, i: number, k: number) => Math.imul(seed ^ 0x5bd1e995, 0x2c1b3c6d) ^ Math.imul(i + 1, 0x297a2d39) ^ Math.imul(k + 1, 0x7feb352d);

/**
 * A printed sheet (故事題學習單): `count` problems of rung `level`, the same
 * for the same seed (so the preview is what prints, and a reload shows the
 * same sheet). The rung's kinds take turns, in an order the seed picks, so a
 * sheet mixes them; each problem comes from a place not used yet on the sheet
 * (there are always enough), and never from the place of the problem before it.
 */
export function storySheet(level: number, count: number, seed: number): StoryTask[] {
  const rung = clampStoryLevel(level);
  const n = Math.max(1, Math.min(12, Math.round(count) || 1));
  const rand = seededRandom(seed);
  // the rung's kinds in a seeded order (Fisher–Yates), then taken in turn
  const kinds = [...RUNG_KINDS[rung]];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const places = contextsFor(rung).length;
  const out: StoryTask[] = [];
  for (let i = 0; i < n; i++) {
    const kind = kinds[i % kinds.length];
    const prev = out[i - 1];
    const used = (t: StoryTask) => out.length < places && out.some((o) => o.context === t.context);
    let t = storyTask(rung, sheetSeed(seed, i, 0), prev, kind);
    for (let k = 1; k < 60 && used(t); k++) t = storyTask(rung, sheetSeed(seed, i, k), prev, kind);
    out.push(t);
  }
  return out;
}
