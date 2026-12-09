import type { ChoiceOptionSpec } from '../types';

export type ExploreVisual =
  | { kind: 'leaves'; count: number; seed: number }
  | { kind: 'compare'; left: number; right: number; leftSize: number; rightSize: number; leftSpacing: number; rightSpacing: number }
  | { kind: 'numberline'; max: number; frogAt: number; target: number }
  | { kind: 'tenframe'; filled: number }
  | { kind: 'boxes'; tens: number; ones: number }
  | { kind: 'equation'; text: string; tens: number; ones: number; tens2: number; ones2: number }
  | { kind: 'frogs' };

export interface ExploreQuestion {
  id: string;
  /** difficulty ladder 1–6 */
  level: number;
  skillIds: string[];
  prompt: string;
  /** spoken text — never contains the answer */
  speech?: string;
  visual: ExploreVisual;
  /** keep spatial/numeric order */
  options: ChoiceOptionSpec[];
  answer: string;
  /** level-1 hint (observation reminder) */
  hint: string;
}

const nums = (...ns: number[]): ChoiceOptionSpec[] => ns.map((n) => ({ value: String(n), label: String(n), numeric: true }));
const SIDES: ChoiceOptionSpec[] = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣多' },
  { value: 'right', label: '右邊' },
];

/** The practice task before the five missions — teaches "select, then 確定". Not counted. */
export const DEMO_QUESTION: ExploreQuestion = {
  id: 'demo',
  level: 0,
  skillIds: [],
  prompt: '先練習怎麼回答：選一隻你喜歡的青蛙，再按「確定」。',
  visual: { kind: 'frogs' },
  options: [
    { value: 'left', label: '左邊的青蛙' },
    { value: 'right', label: '右邊的青蛙' },
  ],
  answer: '*',
  hint: '點一下青蛙，再按右下角的「確定」。',
};

export const EXPLORE_BANK: ExploreQuestion[] = [
  // L1 數量辨識、數字與數量
  {
    id: 'leaves-5',
    level: 1,
    skillIds: ['A2', 'A4', 'A6'],
    prompt: '池塘裡有幾片荷葉？',
    visual: { kind: 'leaves', count: 5, seed: 3 },
    options: nums(4, 5, 6),
    answer: '5',
    hint: '可以點一下荷葉，點過的會打勾，就不會重複數。',
  },
  {
    id: 'leaves-6',
    level: 1,
    skillIds: ['A2', 'A4', 'A6'],
    prompt: '池塘裡有幾片荷葉？',
    visual: { kind: 'leaves', count: 6, seed: 8 },
    options: nums(5, 6, 7),
    answer: '6',
    hint: '可以點一下荷葉，點過的會打勾，就不會重複數。',
  },
  {
    id: 'leaves-3',
    level: 1,
    skillIds: ['A1', 'A6'],
    prompt: '池塘裡有幾片荷葉？',
    visual: { kind: 'leaves', count: 3, seed: 5 },
    options: nums(2, 3, 4),
    answer: '3',
    hint: '慢慢看，每一片荷葉都要看到。',
  },
  // L2 數量大小（左邊｜一樣多｜右邊，固定順序）
  {
    id: 'compare-6-7',
    level: 2,
    skillIds: ['B1'],
    prompt: '哪一邊的荷葉比較多？',
    visual: { kind: 'compare', left: 6, right: 7, leftSize: 52, rightSize: 32, leftSpacing: 1.8, rightSpacing: 0.4 },
    options: SIDES,
    answer: 'right',
    hint: '大小和距離不一樣，要看的是有幾片。',
  },
  {
    id: 'compare-5-5',
    level: 2,
    skillIds: ['B2', 'B3'],
    prompt: '哪一邊的荷葉比較多？',
    visual: { kind: 'compare', left: 5, right: 5, leftSize: 34, rightSize: 46, leftSpacing: 0.5, rightSpacing: 1.6 },
    options: SIDES,
    answer: 'same',
    hint: '可以兩邊一片對一片比比看。',
  },
  {
    id: 'compare-8-6',
    level: 2,
    skillIds: ['B1'],
    prompt: '哪一邊的荷葉比較多？',
    visual: { kind: 'compare', left: 8, right: 6, leftSize: 32, rightSize: 48, leftSpacing: 0.5, rightSpacing: 1.6 },
    options: SIDES,
    answer: 'left',
    hint: '大小和距離不一樣，要看的是有幾片。',
  },
  // L3 數線與數字距離
  {
    id: 'line-4-7',
    level: 3,
    skillIds: ['B5', 'B6'],
    prompt: '小青蛙再跳幾步，就會到第七格？',
    visual: { kind: 'numberline', max: 10, frogAt: 4, target: 7 },
    options: nums(2, 3, 4),
    answer: '3',
    hint: '從小青蛙站的地方開始，一格一格往右看。',
  },
  {
    id: 'line-2-7',
    level: 3,
    skillIds: ['B5', 'B6'],
    prompt: '小青蛙再跳幾步，就會到第七格？',
    visual: { kind: 'numberline', max: 10, frogAt: 2, target: 7 },
    options: nums(4, 5, 6),
    answer: '5',
    hint: '從小青蛙站的地方開始，一格一格往右看。',
  },
  {
    id: 'line-5-9',
    level: 3,
    skillIds: ['B5', 'B6'],
    prompt: '小青蛙再跳幾步，就會到第九格？',
    visual: { kind: 'numberline', max: 10, frogAt: 5, target: 9 },
    options: nums(3, 4, 5),
    answer: '4',
    hint: '從小青蛙站的地方開始，一格一格往右看。',
  },
  // L4 補數與湊十
  {
    id: 'ten-7',
    level: 4,
    skillIds: ['C4', 'C5'],
    prompt: '還需要幾顆圓球，才能裝滿十格板？',
    visual: { kind: 'tenframe', filled: 7 },
    options: nums(2, 3, 4),
    answer: '3',
    hint: '看看還有幾個空格。',
  },
  {
    id: 'ten-6',
    level: 4,
    skillIds: ['C4', 'C5'],
    prompt: '還需要幾顆圓球，才能裝滿十格板？',
    visual: { kind: 'tenframe', filled: 6 },
    options: nums(3, 4, 5),
    answer: '4',
    hint: '看看還有幾個空格。',
  },
  {
    id: 'ten-8',
    level: 4,
    skillIds: ['C4', 'C5'],
    prompt: '還需要幾顆圓球，才能裝滿十格板？',
    visual: { kind: 'tenframe', filled: 8 },
    options: nums(1, 2, 3),
    answer: '2',
    hint: '看看還有幾個空格。',
  },
  // L5 十進位與位值
  {
    id: 'boxes-23',
    level: 5,
    skillIds: ['E1', 'E4'],
    prompt: '兩盒各有十顆，再加上三顆，一共有幾顆？',
    visual: { kind: 'boxes', tens: 2, ones: 3 },
    options: nums(5, 23, 32),
    answer: '23',
    hint: '一盒是十顆。先數盒子，再數外面的。',
  },
  {
    id: 'boxes-34',
    level: 5,
    skillIds: ['E1', 'E4'],
    prompt: '三盒各有十顆，再加上四顆，一共有幾顆？',
    visual: { kind: 'boxes', tens: 3, ones: 4 },
    options: nums(7, 34, 43),
    answer: '34',
    hint: '一盒是十顆。先數盒子，再數外面的。',
  },
  {
    id: 'boxes-16',
    level: 5,
    skillIds: ['E1', 'E4'],
    prompt: '一盒有十顆，再加上六顆，一共有幾顆？',
    visual: { kind: 'boxes', tens: 1, ones: 6 },
    options: nums(7, 16, 61),
    answer: '16',
    hint: '一盒是十顆。十再加上外面的。',
  },
  // L6 兩位數加減（含進位、退位）
  {
    id: 'add-28-15',
    level: 6,
    skillIds: ['F2', 'D2'],
    prompt: '有 28 顆圓球，再放進 15 顆，一共有幾顆？',
    visual: { kind: 'equation', text: '28＋15＝？', tens: 2, ones: 8, tens2: 1, ones2: 5 },
    options: nums(33, 43, 53),
    answer: '43',
    hint: '先看個位：八個一和五個一，夠不夠換成一個十？',
  },
  {
    id: 'add-36-27',
    level: 6,
    skillIds: ['F2', 'D2'],
    prompt: '有 36 顆圓球，再放進 27 顆，一共有幾顆？',
    visual: { kind: 'equation', text: '36＋27＝？', tens: 3, ones: 6, tens2: 2, ones2: 7 },
    options: nums(53, 63, 73),
    answer: '63',
    hint: '先看個位：六個一和七個一，夠不夠換成一個十？',
  },
  {
    id: 'sub-42-17',
    level: 6,
    skillIds: ['F4', 'D3'],
    prompt: '有 42 顆圓球，拿走 17 顆，還剩幾顆？',
    visual: { kind: 'equation', text: '42－17＝？', tens: 4, ones: 2, tens2: 1, ones2: 7 },
    options: nums(25, 35, 39),
    answer: '25',
    hint: '個位只有兩個一，不夠拿走七個，可以把一個十拆開。',
  },
];
