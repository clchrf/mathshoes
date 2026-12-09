// 數學實驗室 items as data. Free manipulation: no scores, no single right
// way. Each item names a widget (src/features/learning/widgets) and the props
// it starts with, or a built-in view of this folder. The frog asks ONE open
// question per item.
export type LabActivity =
  | { kind: 'widget'; widget: string; props: Record<string, unknown> }
  | { kind: 'oddeven' };

export interface LabItem {
  id: string;
  title: string;
  /** one-sentence math purpose */
  purpose: string;
  /** the frog's open question */
  question: string;
  tag: string;
  activity: LabActivity;
}

export const LAB_ITEMS: LabItem[] = [
  {
    id: 'balls',
    title: '增減圓球',
    purpose: '放進或拿走圓球，換不同的排法，看看數量什麼時候會改變。',
    question: '試試看：只換排法、不放進也不拿走，數量會變嗎？你發現了什麼？',
    tag: '數量',
    activity: {
      kind: 'widget',
      widget: 'balls',
      props: { initial: 5, min: 0, max: 20, controls: true, arrangements: ['line', 'frame', 'pairs', 'scatter'] },
    },
  },
  {
    id: 'partwhole',
    title: '拆解數字',
    purpose: '把一個數拆成兩個部分，找找看有幾種拆法。',
    question: '試試看：7 可以拆成哪些兩個數？你發現了什麼？',
    tag: '合與分',
    activity: { kind: 'widget', widget: 'partwhole', props: { total: 7, initialLeft: 3, maxTotal: 10, totalControl: true } },
  },
  {
    id: 'arrange',
    title: '改變排列',
    purpose: '把圓球排得長一點、短一點、散開或靠攏，看看數量有沒有變。',
    question: '試試看：排得比較長，圓球就比較多嗎？你發現了什麼？',
    tag: '數量不變',
    activity: { kind: 'widget', widget: 'conservation', props: { top: 6, bottom: 6, live: true, predict: false, countControl: true } },
  },
  {
    id: 'numberline',
    title: '操作數線',
    purpose: '在數線上往前、往後移動，看見數的大小和距離。',
    question: '試試看：往右走，數字會變大還是變小？你發現了什麼？',
    tag: '數線',
    activity: { kind: 'widget', widget: 'numberline', props: { min: 0, max: 20, start: 0, twoSteps: true } },
  },
  {
    id: 'baseten',
    title: '合併十進位積木',
    purpose: '把一個一個的積木合成十條，看看十條和一個怎麼組成數。',
    question: '試試看：10 個一合起來，可以換成什麼？你發現了什麼？',
    tag: '十和一',
    activity: { kind: 'widget', widget: 'baseten', props: { tens: 1, ones: 12, kind: 'ball', controls: true } },
  },
  {
    id: 'oddeven',
    title: '探索奇數和偶數',
    purpose: '把圓球兩個兩個配成一對，看看是不是每一顆都有伴。',
    question: '試試看：哪些數量排成兩個一組時，每一顆都有伴？你發現了什麼？',
    tag: '奇數和偶數',
    activity: { kind: 'oddeven' },
  },
];
