import type { ChoiceOptionSpec, ChoiceSpec, Lesson } from '../types';

const nums = (...ns: number[]): ChoiceOptionSpec[] => ns.map((n) => ({ value: String(n), label: String(n), numeric: true }));

// Fixed spatial order (CLAUDE.md §5): 左邊｜一樣多｜右邊 — never shuffled.
const SIDES: ChoiceOptionSpec[] = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣多' },
  { value: 'right', label: '右邊' },
];

const which = (legend: string, answer: 'left' | 'same' | 'right', correctFeedback: string, retryFeedback: string): ChoiceSpec => ({
  legend,
  options: SIDES,
  answer,
  correctFeedback,
  retryFeedback,
});

const big = { size: 'large', spacing: 2.5 } as const;
const small = { size: 'small', spacing: 0.5 } as const;

// 數量比較: compare two sets one-to-one; size and spacing are varied on purpose
// so the space a set takes up is not a reliable clue.
const lesson: Lesson = {
  id: 'compare',
  order: 30,
  title: '數量比較',
  description: '左邊和右邊，哪一邊比較多？一個對一個配對，就知道了。',
  zhuyin: { 數量: 'ㄕㄨˋ ㄌㄧㄤˋ', 一樣多: 'ㄧ ㄧㄤˋ ㄉㄨㄛ', 數一數: 'ㄕㄨˇ ㄧ ㄕㄨˇ', 鞋子: 'ㄒㄧㄝˊ ˙ㄗ', 襪子: 'ㄨㄚˋ ˙ㄗ' },
  speechText: '我們來比一比，左邊和右邊哪一邊比較多。圓球大小不一樣，遠近也不一樣，要小心看。',
  learningObjectives: [
    '比較多少，要看有幾個，不是看佔了多少地方',
    '一個對一個配對，有剩下的那一邊比較多',
    '每一個都配好、沒有剩下，就是一樣多',
    '配對以後剩下幾個，就是多幾個',
  ],
  skillIds: ['B1', 'B2', 'D4'],
  prerequisiteSkills: ['A4'],
  representations: ['balls', 'objects', 'speech'],
  instructionSteps: [
    {
      id: 'warm-up',
      phase: 'observe',
      prompt: '哪一邊的圓球比較多？',
      speech: '哪一邊的圓球比較多？選左邊、一樣多，或右邊，再按確定。',
      widget: { type: 'compare', props: { left: { count: 3 }, right: { count: 5 } } },
      choice: which('哪一邊的圓球比較多？', 'right', '對了！右邊比較多。', '我們再看一次。可以數一數兩邊各有幾顆。'),
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '看看左邊，再看看右邊。' },
        { level: 2, text: '可以數一數每一邊有幾顆。' },
        { level: 3, text: '按「一個對一個配對」，把兩邊的圓球排好。' },
        { level: 5, text: '左邊三顆，右邊五顆。五比三多，所以右邊比較多。' },
      ],
    },
    {
      id: 'big-vs-small',
      phase: 'observe',
      prompt: '左邊的圓球很大，離很遠；右邊的圓球很小，擠在一起。哪一邊的圓球比較多？',
      widget: { type: 'compare', props: { left: { count: 6, ...big }, right: { count: 7, ...small } } },
      choice: which('哪一邊的圓球比較多？', 'right', '對了！右邊有七顆，左邊有六顆。佔的地方大，不一定比較多。', '再看一次。不要看佔了多少地方，看看有幾顆。'),
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '大的圓球和小的圓球，都是一顆。' },
        { level: 2, text: '不要看哪一邊比較大片，要看有幾顆。' },
        { level: 3, text: '按「一個對一個配對」，把圓球一對一對排好。' },
        { level: 4, text: '按「示範配一對」，看看第一對怎麼配。' },
        { level: 5, text: '左邊數一數是六顆，右邊是七顆。配對以後，右邊有一顆沒有配對，所以右邊比較多。' },
      ],
    },
    {
      id: 'pair-up',
      explainer: 'pair-up',
      phase: 'operate',
      prompt: '按「一個對一個配對」，再一直按「配一對」，把兩邊的圓球一對一對連起來。',
      widget: { type: 'compare', props: { left: { count: 6, ...big }, right: { count: 7, ...small }, pairButton: 'always' } },
      goal: { kind: 'flag', key: 'paired' },
      required: true,
      doneFeedback: '每一對都連好了。右邊多出一顆，沒有配對，所以右邊比較多。',
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '先按「一個對一個配對」。' },
        { level: 2, text: '每按一次「配一對」，就連起一對。' },
        { level: 5, text: '一直按「配一對」，直到不能再配。有剩下圓球的那一邊比較多。' },
      ],
    },
    {
      id: 'same',
      phase: 'discover',
      prompt: '這一次，左邊的圓球散開了，右邊排成一排。哪一邊比較多？',
      widget: { type: 'compare', props: { left: { count: 5, size: 'large', spacing: 1.5, arrangement: 'scatter', seed: 4 }, right: { count: 5, size: 'small', spacing: 0.6 } } },
      choice: which('哪一邊的圓球比較多？', 'same', '對了！兩邊都是五顆，一個對一個剛剛好配完，一樣多。', '再看一次。可以一個對一個配對看看。'),
      skillIds: ['B2'],
      hints: [
        { level: 1, text: '散開的圓球，要小心不要漏掉。' },
        { level: 2, text: '兩邊各數一數，再比一比。' },
        { level: 3, text: '按「一個對一個配對」看看。' },
        { level: 4, text: '按「示範配一對」，看看第一對怎麼配。' },
        { level: 5, text: '左邊五顆，右邊也是五顆。每一顆都有配對，沒有剩下，所以一樣多。' },
      ],
    },
    {
      id: 'how-many-more',
      phase: 'understand',
      prompt: '右邊比左邊多幾顆？',
      widget: { type: 'compare', props: { left: { count: 4, size: 'large', spacing: 2 }, right: { count: 7, size: 'medium', spacing: 0.6 }, pairButton: 'always' } },
      choice: {
        legend: '右邊比左邊多幾顆？',
        options: nums(2, 3, 4),
        answer: '3',
        correctFeedback: '對了！配對以後，右邊剩下三顆，所以右邊多三顆。',
        retryFeedback: '再看一次。先配對，再看看沒有配對的有幾顆。',
      },
      skillIds: ['D4'],
      hints: [
        { level: 1, text: '先想一想，哪一邊比較多。' },
        { level: 2, text: '一個對一個配對，剩下的就是多出來的。' },
        { level: 3, text: '按「一個對一個配對」，再按「全部配好」。' },
        { level: 5, text: '左邊四顆，右邊七顆。配好四對以後，右邊還剩三顆，所以多三顆。' },
      ],
    },
    {
      id: 'practice-left',
      phase: 'practice',
      prompt: '哪一邊的圓球比較多？',
      widget: { type: 'compare', props: { left: { count: 8, ...small }, right: { count: 6, ...big } } },
      choice: which('哪一邊的圓球比較多？', 'left', '對了！左邊八顆，右邊六顆，左邊比較多。', '再看一次。可以數一數，或一個對一個配對。'),
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '大大的圓球也只是一顆。' },
        { level: 2, text: '兩邊都數一數，再比一比。' },
        { level: 3, text: '按「一個對一個配對」看看。' },
        { level: 5, text: '左邊八顆，右邊六顆。配對以後左邊剩兩顆，所以左邊比較多。' },
      ],
    },
    {
      id: 'practice-same',
      phase: 'practice',
      prompt: '哪一邊的圓球比較多？',
      widget: { type: 'compare', props: { left: { count: 7, size: 'medium', spacing: 2.2 }, right: { count: 7, size: 'small', spacing: 0.5, arrangement: 'scatter', seed: 9 } } },
      choice: which('哪一邊的圓球比較多？', 'same', '對了！兩邊都是七顆，一樣多。', '再看一次。可以數一數，或一個對一個配對。'),
      skillIds: ['B2'],
      hints: [
        { level: 1, text: '左邊的圓球離很遠，右邊擠在一起，要看清楚有幾顆。' },
        { level: 2, text: '兩邊都數一數。' },
        { level: 3, text: '按「一個對一個配對」看看。' },
        { level: 5, text: '左邊七顆，右邊也是七顆。全部配好，沒有剩下，所以一樣多。' },
      ],
    },
    {
      id: 'practice-fewer',
      phase: 'practice',
      prompt: '這次換個問法：哪一邊的圓球比較少？',
      widget: { type: 'compare', props: { left: { count: 4, ...big }, right: { count: 5, ...small } } },
      choice: which('哪一邊的圓球比較少？', 'left', '對了！左邊四顆，右邊五顆，左邊比較少。', '再看一次。這一題問的是「比較少」。'),
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '這一題問的是「比較少」。' },
        { level: 2, text: '配對以後，沒有剩下的那一邊比較少。' },
        { level: 3, text: '按「一個對一個配對」看看。' },
        { level: 5, text: '左邊四顆，右邊五顆。右邊多一顆，所以左邊比較少。' },
      ],
    },
    {
      id: 'cookies',
      phase: 'apply',
      prompt: '兩個盤子上的餅乾，哪一邊比較多？',
      widget: { type: 'compare', props: { kind: 'cookie', left: { count: 5, size: 'large', spacing: 2 }, right: { count: 6, size: 'small', spacing: 0.6 } } },
      choice: which('哪一邊的餅乾比較多？', 'right', '對了！右邊有六片，左邊有五片，右邊比較多。', '再看一次。大片的餅乾也只是一片。'),
      skillIds: ['B1'],
      hints: [
        { level: 1, text: '大片的和小片的，都是一片。' },
        { level: 2, text: '數一數，或一個對一個配對。' },
        { level: 3, text: '按「一個對一個配對」看看。' },
        { level: 5, text: '左邊五片，右邊六片。配對以後右邊剩一片，所以右邊比較多。' },
      ],
    },
    {
      id: 'socks',
      phase: 'apply',
      prompt: '在家裡試試看：把鞋子排一排，每一隻鞋子旁邊放一隻襪子。鞋子和襪子，哪一種比較多？',
      goal: { kind: 'none' },
    },
  ],
  hints: [
    { level: 1, text: '看清楚每一邊有幾個。' },
    { level: 2, text: '可以一個對一個配對，有剩下的那一邊比較多。' },
  ],
  practiceTasks: ['practice-left', 'practice-same', 'practice-fewer'],
  transferTasks: ['cookies', 'socks'],
  accessibilityRequirements: [
    '選項固定為「左邊｜一樣多｜右邊」，一樣多在正中間，不會打亂',
    '左邊是實心圓球，右邊是空心加圓點，不只靠顏色分辨',
    '配對用按鈕一對一對連起來，不需要拖曳',
    '作答前不朗讀、不標示兩邊的總數',
  ],
  evidenceReferences: ['ev1', 'ev2', 'ev11', 'ev15'],
};

export default lesson;
