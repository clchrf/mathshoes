import type { ChoiceOptionSpec, ChoiceSpec, Lesson } from '../types';

// Fixed spatial order: top option on the left, 一樣多 always in the middle.
const ROWS: ChoiceOptionSpec[] = [
  { value: 'top', label: '上面比較多' },
  { value: 'same', label: '一樣多' },
  { value: 'bottom', label: '下面比較多' },
];

const whichRow = (answer: 'top' | 'same' | 'bottom', correctFeedback: string, retryFeedback: string): ChoiceSpec => ({
  legend: '哪一排的圓球比較多？',
  options: ROWS,
  answer,
  correctFeedback,
  retryFeedback,
});

// 數量守恆實驗室: changing spacing, size or arrangement never changes how many.
// The child predicts first; the explanation appears only after checking.
const lesson: Lesson = {
  id: 'conservation',
  order: 40,
  title: '數量守恆實驗室',
  description: '把圓球拉開、變大、圍成一圈，數量會不會改變？先猜一猜，再檢查。',
  zhuyin: { 數量: 'ㄕㄨˋ ㄌㄧㄤˋ', 一樣多: 'ㄧ ㄧㄤˋ ㄉㄨㄛ', 數一數: 'ㄕㄨˇ ㄧ ㄕㄨˇ', 鞋子: 'ㄒㄧㄝˊ ˙ㄗ', 瓶蓋: 'ㄆㄧㄥˊ ㄍㄞˋ' },
  speechText: '歡迎來到數量守恆實驗室。我們來改變圓球的排法，看看數量會不會改變。',
  learningObjectives: [
    '圓球拉開、變大或換排法，數量都不會改變',
    '看起來比較長，不一定比較多',
    '一個對一個配對，可以檢查兩排是不是一樣多',
    '只有放進或拿走，數量才會改變',
  ],
  skillIds: ['B3', 'B2', 'B1'],
  prerequisiteSkills: ['B2'],
  representations: ['balls', 'objects', 'speech'],
  instructionSteps: [
    {
      id: 'start',
      phase: 'observe',
      prompt: '上面一排，下面一排。哪一排的圓球比較多？',
      speech: '上面一排，下面一排。哪一排的圓球比較多？選好以後，按確定。',
      widget: { type: 'conservation', props: { controls: false, predict: false } },
      choice: whichRow('same', '對了！上面和下面一個對一個，剛剛好，一樣多。', '我們再看一次。上面的每一顆，下面都有一顆對著它嗎？'),
      skillIds: ['B2'],
      hints: [
        { level: 1, text: '上面的每一顆圓球，下面都有一顆對著它嗎？' },
        { level: 2, text: '可以一顆一顆對著看，也可以兩排都數一數。' },
        { level: 3, text: '虛線從上面的圓球往下畫，看看下面有沒有圓球對著。' },
        { level: 4, text: '看第一條線：上面第一顆和下面第一顆，配成一對。' },
        { level: 5, text: '上面五顆，下面五顆。每一顆都有配對，所以一樣多。' },
      ],
    },
    {
      id: 'change',
      phase: 'operate',
      prompt: '用按鈕改變下面這一排：靠近一點、拉開一點、變大、變小，或換一種排法。',
      widget: { type: 'conservation', props: { predict: false }, stateKey: 'lab' },
      goal: { kind: 'flag', key: 'changed' },
      doneFeedback: '下面這一排變了樣子。下一步，我們來猜一猜。',
      hints: [
        { level: 1, text: '找找看「拉開一點」按鈕。' },
        { level: 2, text: '減少的按鈕在左邊，增加的按鈕在右邊。' },
        { level: 5, text: '按「拉開一點」，下面的圓球會分開；按「變大」，圓球會變大。' },
      ],
    },
    {
      id: 'predict',
      phase: 'discover',
      prompt: '下面這一排變了樣子。先猜一猜哪一排比較多，按「確定」，再按「一個對一個檢查」。',
      widget: { type: 'conservation', props: { predict: true }, stateKey: 'lab' },
      goal: { kind: 'flag', key: 'explained' },
      required: true,
      doneFeedback: '檢查好了！排法變了，圓球沒有多也沒有少。',
      skillIds: ['B3'],
      hints: [
        { level: 1, text: '先選一個你猜的答案，再按「確定」。' },
        { level: 2, text: '想一想：剛剛有沒有放進或拿走圓球？' },
        { level: 3, text: '虛線從上面的圓球往下畫，看看下面有沒有圓球對著。' },
        { level: 4, text: '看第一條線：上面第一顆和下面第一顆，配成一對。' },
        { level: 5, text: '我們只是改變下面圓球的位置和大小，沒有放進，也沒有拿走，所以還是一樣多。' },
      ],
    },
    {
      id: 'circle',
      explainer: 'conservation',
      explainerAfter: true,
      phase: 'understand',
      prompt: '這一次，下面的圓球圍成一圈，又變大了。先猜一猜，再檢查看看。',
      widget: { type: 'conservation', props: { controls: false, predict: true, bottomStyle: { arrangement: 'circle', spacing: 3, size: 3 } } },
      goal: { kind: 'flag', key: 'explained' },
      required: true,
      doneFeedback: '不管拉開、變大，還是圍成一圈，五顆還是五顆。',
      skillIds: ['B3'],
      hints: [
        { level: 1, text: '圓球圍成一圈，看起來很大一片。' },
        { level: 2, text: '想一想：有沒有放進或拿走圓球？' },
        { level: 4, text: '看第一條線：上面第一顆和下面第一顆，配成一對。' },
        { level: 5, text: '圓球只是換了位置、變大了，沒有放進也沒有拿走，所以上面和下面一樣多。' },
      ],
    },
    {
      id: 'practice-spread',
      phase: 'practice',
      prompt: '下面的圓球又大、又離很遠。哪一排的圓球比較多？',
      widget: { type: 'conservation', props: { controls: false, predict: false, bottomStyle: { spacing: 4, size: 3 } } },
      choice: whichRow('same', '對了！下面只是比較長，上面和下面一樣多。', '再看一次。可以一顆一顆對著看，或兩排都數一數。'),
      skillIds: ['B3'],
      hints: [
        { level: 1, text: '比較長的那一排，一定比較多嗎？' },
        { level: 2, text: '兩排都數一數，再比一比。' },
        { level: 3, text: '虛線從上面的圓球往下畫，看看下面有沒有圓球對著。' },
        { level: 4, text: '看第一條線：上面第一顆和下面第一顆，配成一對。' },
        { level: 5, text: '上面五顆，下面也是五顆。下面只是拉開、變大，所以一樣多。' },
      ],
    },
    {
      id: 'practice-longer-fewer',
      phase: 'practice',
      prompt: '哪一排的圓球比較多？',
      widget: { type: 'conservation', props: { controls: false, predict: false, top: 6, topStyle: { spacing: 1, size: 1 }, bottomStyle: { spacing: 4, size: 3 } } },
      choice: whichRow('top', '對了！上面有六顆，下面有五顆。下面比較長，可是比較少。', '再看一次。不要看哪一排比較長，看看有幾顆。'),
      skillIds: ['B3', 'B1'],
      hints: [
        { level: 1, text: '比較長的那一排，一定比較多嗎？' },
        { level: 2, text: '兩排都數一數，再比一比。' },
        { level: 3, text: '虛線從上面的圓球往下畫，看看下面有沒有圓球對著。' },
        { level: 4, text: '看第一條線：上面第一顆和下面第一顆，配成一對。' },
        { level: 5, text: '上面六顆，下面五顆。配對以後上面還剩一顆，所以上面比較多。' },
      ],
    },
    {
      id: 'practice-scatter',
      phase: 'practice',
      prompt: '下面的圓球散開了。哪一排的圓球比較多？',
      widget: { type: 'conservation', props: { controls: false, predict: false, bottomStyle: { arrangement: 'scatter', spacing: 3, size: 2 } } },
      choice: whichRow('same', '對了！散開了，還是五顆，一樣多。', '再看一次。散開的圓球要小心不要漏掉。'),
      skillIds: ['B3'],
      hints: [
        { level: 1, text: '散開的圓球，要小心不要漏掉。' },
        { level: 2, text: '兩排都數一數，再比一比。' },
        { level: 5, text: '上面五顆，下面散開了也是五顆，所以一樣多。' },
      ],
    },
    {
      id: 'shoes',
      phase: 'apply',
      prompt: '門口有五雙鞋子。把鞋子一雙一雙分開，放到離很遠的地方。鞋子的數量會怎麼樣？',
      choice: {
        legend: '鞋子的數量會怎麼樣？',
        options: [
          { value: 'fewer', label: '變少了' },
          { value: 'same', label: '沒有變' },
          { value: 'more', label: '變多了' },
        ],
        answer: 'same',
        correctFeedback: '對了！鞋子只是分開放，沒有拿走也沒有放進，還是五雙。',
        retryFeedback: '再想一想：有沒有拿走鞋子，或放進新的鞋子？',
      },
      skillIds: ['B3'],
      hints: [
        { level: 1, text: '鞋子只是換了地方。' },
        { level: 2, text: '想一想：有沒有拿走或放進鞋子？' },
        { level: 5, text: '把鞋子分開放，只是位置變了。沒有拿走，也沒有放進，所以數量沒有變。' },
      ],
    },
    {
      id: 'home',
      phase: 'apply',
      prompt: '在家裡試試看：拿五個瓶蓋或鈕扣，排成一排，再拉開、再圍成一圈。每一次都數一數，有沒有變？',
      goal: { kind: 'none' },
    },
  ],
  hints: [
    { level: 1, text: '慢慢看，不用急。' },
    { level: 2, text: '想一想：有沒有放進或拿走？' },
  ],
  practiceTasks: ['practice-spread', 'practice-longer-fewer', 'practice-scatter'],
  transferTasks: ['shoes', 'home'],
  accessibilityRequirements: [
    '不需要拖曳：間距、大小、排法都用按鈕改變',
    '減少的按鈕在左邊、增加的按鈕在右邊',
    '上面是實心圓球，下面是空心加圓點，不只靠顏色分辨',
    '先猜再檢查：選了以後要按「確定」，可以「重新選」',
    '圓球移動的動畫會依照「減少動畫」設定關閉',
  ],
  evidenceReferences: ['ev1', 'ev2', 'ev11', 'ev13'],
};

export default lesson;
