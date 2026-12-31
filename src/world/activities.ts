// Every activity in the child's world, as data (BLUEPRINT §5–6).
// One activity = one thing to do in one place with that place's host.
// New v2 games live in src/features/games/<id>/ and run at /go/<activityId>;
// older content keeps its own page (lessons, town places, classic games,
// theater episodes). Pure data + helpers, no React. Order inside a place =
// easiest first, and is the order tiles appear in.
import type { PlaceId } from '../components/scenes/places';
import { LESSON_BY_ID } from '../curriculum/lessons';

export type ActivityKind =
  /** v2 game: src/features/games/<ref>/*.game.tsx, page /go/<id> */
  | 'game'
  /** lesson data: src/curriculum/lessons/<ref>.lesson.ts, page /learn/<ref> */
  | 'lesson'
  /** a 數鞋小鎮 place: src/features/town/places, page /town/<ref> */
  | 'town'
  /** an older playground game: src/features/playground/games, page /play/<ref> */
  | 'classic'
  /** a 小劇場 episode, page /theater/<ref> */
  | 'episode'
  /** a free-play 數學實驗室 item (no score), page /lab/<ref> */
  | 'lab';

export interface Activity {
  id: string;
  placeId: PlaceId;
  kind: ActivityKind;
  /** game id / lesson id / town place id / classic game id / episode id */
  ref: string;
  /** child-facing name, short, through <Zh> */
  name: string;
  /** what the place's host says to invite the child (one sentence, read aloud, never an answer) */
  invite: string;
  /** grown-up facing: the math purpose, one sentence */
  purpose: string;
  /** skills this activity observes; lessons default to their own skillIds */
  skillIds: string[];
  /** suggested ages (BLUEPRINT §12: the core is 4–6) — a hint for 今天的冒險, never a gate */
  ages: [number, number];
  /**
   * 試用中: a person has not yet reviewed this activity's math and zhuyin
   * (owner decision 2026-12-25, docs/ROADMAP.md「審核」). It stays in its place
   * and plays like any other, but 今天的冒險 never picks it, a place lists it
   * after the reviewed ones, and only the grown-ups corner says 試用中 — the
   * child's tile never does. A reviewer clears it by deleting this line.
   */
  trial?: true;
}

/** The grown-ups' note beside a trial activity (never shown on a child's tile). */
export const TRIAL_NOTE = '試用中';

/** Reviewed activities only: what 今天的冒險 and other suggestions may pick from. */
export function recommendable<T extends Pick<Activity, 'trial'>>(activities: T[]): T[] {
  return activities.filter((a) => !a.trial);
}

const lessonSkills = (id: string) => LESSON_BY_ID[id]?.skillIds ?? [];

export const ACTIVITIES: Activity[] = [
  // 數鞋步道 · 小青蛙
  { id: 'shoe-path', placeId: 'path', kind: 'game', ref: 'shoe-path', name: '走步道', invite: '擲骰子，看我們走到哪一格！', purpose: '線性數字桌遊：擲骰子、一步一步走、從現在的位置往上數；1～10、1～20、1～100。', skillIds: ['A3', 'B4', 'B5'], ages: [3, 7] },
  { id: 'lily-pad', placeId: 'path', kind: 'game', ref: 'lily-pad', name: '跳到荷葉', invite: '荷葉在數線的哪裡？猜猜看再跳！', purpose: '數線估計：在 0～10、0～20、0～100 的數線上找到一個數的位置，看見差多遠。', skillIds: ['B5', 'B6', 'E6'], ages: [5, 8] },
  { id: 'number-match', placeId: 'path', kind: 'game', ref: 'number-match', name: '同一個數', invite: '數字、十格板、數線，哪一個是同一個數？', purpose: '同一個數的三種樣子：數字、數量（十格板）和數線上的位置，互相配對。', skillIds: ['A6', 'B5'], ages: [4, 7] },
  { id: 'measure', placeId: 'path', kind: 'game', ref: 'measure', name: '量一量', invite: '這個有多長？我們一起量一量！', purpose: '長度（108 課綱 N-1-5／S-1-1、N-2-11、S-2-3）：左邊對齊再比長短，用同一號鞋一隻接一隻量，換成一樣大的步，再用尺量公分，也量不從 0 開始的。', skillIds: ['B7', 'B8', 'B9'], ages: [5, 8] },
  { id: 'number-line-frog', placeId: 'path', kind: 'lesson', ref: 'number-line-frog', name: '數字小青蛙', invite: '我在數線上跳，往右變大，往左變小。', purpose: '數線上的位置、往前跳和往回跳。', skillIds: lessonSkills('number-line-frog'), ages: [5, 7] },
  { id: 'frog-jump', placeId: 'path', kind: 'classic', ref: 'frogjump', name: '青蛙跳格子', invite: '跳 1、跳 2、跳 5，剛好跳到荷葉上！', purpose: '用數線上的跳躍做加法和減法，跳法寫成算式。', skillIds: ['D1', 'D3', 'B6'], ages: [5, 8] },
  { id: 'space-mission', placeId: 'path', kind: 'classic', ref: 'space', name: '太空任務', invite: '幫火箭裝滿燃料，再飛到星球！', purpose: '湊十和數線：加剛好 10 格燃料，再用大引擎和小引擎在數線上飛。', skillIds: ['C5', 'B6'], ages: [5, 8] },
  { id: 'hundred-chart', placeId: 'path', kind: 'lesson', ref: 'hundred-chart', name: '百數表', invite: '一百格的步道，十格一排！', purpose: '百數表上往下一格是加十，往右一格是加一。', skillIds: lessonSkills('hundred-chart'), ages: [6, 8] },

  // 螢火蟲夜空 · 石虎點點
  { id: 'firefly-glance', placeId: 'night', kind: 'game', ref: 'firefly-glance', name: '一眼看', invite: '螢火蟲排好了，一眼看看有幾隻？', purpose: '速認：照十格板排的螢火蟲一眼看出幾隻，再想還差幾隻到十。', skillIds: ['A1', 'C3', 'C4', 'C5'], ages: [3, 6] },
  { id: 'dot-cards', placeId: 'night', kind: 'lesson', ref: 'dot-cards', name: '點點卡', invite: '這些點點排得很整齊，你看出來了嗎？', purpose: '點數卡、五和十當好幫手。', skillIds: lessonSkills('dot-cards'), ages: [4, 6] },
  { id: 'compare', placeId: 'night', kind: 'lesson', ref: 'compare', name: '比一比', invite: '哪一邊比較多？還是一樣多？', purpose: '比較多和少、一樣多、相差幾個。', skillIds: lessonSkills('compare'), ages: [4, 6] },
  { id: 'fact-friends', placeId: 'night', kind: 'game', ref: 'fact-friends', name: '算式好朋友', invite: '知道一個算式，就能想出它的好朋友。', purpose: '從知道的算式想出新的算式：雙倍多 1、少 1，先湊十，加法變減法。', skillIds: ['D2', 'C6', 'D6'], ages: [6, 8] },

  // 熊熊倉庫 · 黑熊包包
  { id: 'shoe-trains', placeId: 'warehouse', kind: 'game', ref: 'shoe-trains', name: '鞋子接龍', invite: '用幾雙鞋接起來，和這雙一樣長！', purpose: '部分與整體：用數鞋接出一樣長，找出所有接法；接太短看得見缺口。', skillIds: ['C1', 'C2', 'D5'], ages: [4, 7] },
  { id: 'part-whole', placeId: 'warehouse', kind: 'lesson', ref: 'part-whole', name: '拆開合起來', invite: '一個數可以拆成兩個部分。', purpose: '數字組合、部分和整體。', skillIds: lessonSkills('part-whole'), ages: [5, 7] },
  { id: 'make-ten', placeId: 'warehouse', kind: 'lesson', ref: 'make-ten', name: '湊十', invite: '十格板裝滿了就是十！', purpose: '十格板、補數、湊十。', skillIds: lessonSkills('make-ten'), ages: [5, 7] },
  { id: 'pack-tens', placeId: 'warehouse', kind: 'game', ref: 'pack-tens', name: '聽數字裝箱', invite: '聽我說一個數，十個一包裝起來！', purpose: '中文數名和位值：聽「四十二」裝四包十和兩個一，反過來也行；十個一換一包十。', skillIds: ['E1', 'E3', 'E4', 'E5'], ages: [5, 8] },
  { id: 'base-ten', placeId: 'warehouse', kind: 'lesson', ref: 'base-ten', name: '十個裝一箱', invite: '十個一裝成一箱，一箱也能拆開。', purpose: '十進位、個位和十位。', skillIds: lessonSkills('base-ten'), ages: [6, 8] },
  { id: 'fossil-dig', placeId: 'warehouse', kind: 'classic', ref: 'fossil', name: '恐龍化石挖掘', invite: '挖出骨頭，十根裝一箱！', purpose: '數數、十個一箱：數出挖到幾根，十根裝成一箱。', skillIds: ['A3', 'E1', 'E4'], ages: [5, 7] },
  { id: 'apple-box', placeId: 'warehouse', kind: 'classic', ref: 'applebox', name: '蘋果裝箱', invite: '十顆蘋果裝一箱！', purpose: '十顆裝一箱，看出幾個十和幾個一。', skillIds: ['E1', 'E4'], ages: [5, 7] },
  { id: 'make-ten-cards', placeId: 'warehouse', kind: 'classic', ref: 'maketen', name: '數字拼圖', invite: '哪兩張合起來剛好是十？', purpose: '找出合起來是十的兩個數。', skillIds: ['C5'], ages: [5, 7] },
  { id: 'column-add', placeId: 'warehouse', kind: 'lesson', ref: 'column-add', name: '直式加法', invite: '個位對個位，十位對十位。', purpose: '直式加法與進位。', skillIds: lessonSkills('column-add'), ages: [7, 8] },
  { id: 'column-sub', placeId: 'warehouse', kind: 'lesson', ref: 'column-sub', name: '直式減法', invite: '不夠減，就拆開一包十。', purpose: '直式減法與退位。', skillIds: lessonSkills('column-sub'), ages: [7, 8] },
  { id: 'thousands', placeId: 'warehouse', kind: 'game', ref: 'thousands', name: '千的倉庫', invite: '倉庫裡的大方塊是一個千。我們一起拆開、裝箱、數一數！', purpose: '一萬以內的數（108 課綱 N-3-1，只到一萬）：用「十個百裝一箱」「拆開一個千」看出十個百是一千；在位值表（千位、百位、十位、個位）讀和寫四位數，沒有的位寫 0（三千零五寫成 3005）、中間的 0 念「零」；一千一千、一百一百、十個十個往前往後數，跨過整千（3990 再多 10 是 4000），比大小先看有幾位、再從千位比；十個千是一萬，9999 再多 1 是 10000。', skillIds: ['E7', 'E8', 'E9', 'E10'], ages: [8, 10], trial: true },
  { id: 'pour-measure', placeId: 'warehouse', kind: 'game', ref: 'pour-measure', name: '倒一倒', invite: '哪一個裝得多？倒倒看！再用杯子和量杯量一量。', purpose: '容量（108 課綱 N-2-12、N-3-15）：先不用單位，把一個容器的水倒進另一個，看滿出來還是沒裝滿（高的不一定裝得多，形狀不同也可能一樣多）；再用一樣的杯子倒一杯、數杯數，杯子大，杯數就少；接著看 1 公升和 3 公升量杯的刻度，1 公升是 1000 毫升；最後公升和毫升互換（公升數是個位數），用量杯倒在一起、倒出來做複名數加減，毫升滿 1000 換成 1 公升（複名數只加減、不做乘除）。', skillIds: ['K1', 'K2', 'K3', 'K4'], ages: [7, 10], trial: true },

  // 規律花園 · 穿山甲排排
  { id: 'garden-patterns', placeId: 'garden', kind: 'game', ref: 'garden-patterns', name: '接著種花', invite: '花一排一排種，接下去要種什麼？', purpose: '重複的規律（AB、ABB、ABC）：接下去、補上缺的、找出一再重複的那一段。', skillIds: ['G2', 'G3', 'G4'], ages: [4, 8] },
  { id: 'balls-explore', placeId: 'garden', kind: 'lesson', ref: 'balls-explore', name: '數一數', invite: '一個一個慢慢數，每個只數一次。', purpose: '一個對一個、最後數到的就是全部、零。', skillIds: lessonSkills('balls-explore'), ages: [3, 5] },
  { id: 'lab-oddeven', placeId: 'garden', kind: 'lab', ref: 'oddeven', name: '奇數和偶數', invite: '兩個兩個配成一對，每一顆都有伴嗎？', purpose: '奇數和偶數：兩個兩個配對，看有沒有落單（自由探索，沒有分數）。', skillIds: [], ages: [6, 8] },
  { id: 'conservation', placeId: 'garden', kind: 'lesson', ref: 'conservation', name: '排開還一樣多', invite: '排開了，數量有沒有變？', purpose: '數量守恆：排法變了，數量不變。', skillIds: lessonSkills('conservation'), ages: [4, 6] },
  { id: 'garden-clock', placeId: 'garden', kind: 'game', ref: 'garden-clock', name: '花園時鐘', invite: '太陽走到哪裡了？時鐘上是幾點？我們一起看時間！', purpose: '時間（108 課綱 N-1-6、N-2-13）：上午、中午、下午、晚上照順序走，過完了又是新的一天；看時鐘的整點和半點（3 點半的短針在 3 和 4 中間），用按鈕撥時鐘；從一個整點到另一個整點，數短針跳了幾次，就是過了幾個小時。', skillIds: ['G6', 'G7', 'G8', 'G9'], ages: [6, 8] },
  { id: 'clock-minutes', placeId: 'garden', kind: 'game', ref: 'clock-minutes', name: '幾點幾分', invite: '短針說幾點，長針說幾分。我們一起看時鐘！', purpose: '時間（108 課綱 N-2-13）：認識「幾時幾分」（課本寫成 2 時 15 分）。長針走一大格是 5 分（長針指著 3 是 15 分，不是 3 分）；看短針和長針說出幾點幾分（2 點 50 分的短針快到 3，還是 2 點）；長針沒指著數字時先五個五個數、再數小格；用往回、往前 5 分和 1 分的按鈕撥時鐘，短針跟著長針慢慢走。', skillIds: ['G10', 'G11', 'G12', 'G13'], ages: [7, 9] },
  { id: 'calendar', placeId: 'garden', kind: 'game', ref: 'calendar', name: '月曆', invite: '昨天、今天、明天，一個星期有 7 天。我們一起看月曆！', purpose: '日期和星期（108 課綱 N-1-6、N-2-14）：昨天在今天的左邊、明天在今天的右邊；看示範月曆說出幾月幾日（先說月再說日，8 日也說 8 號）和星期幾（找到那一格，往上看最上面一排）；一個星期有 7 天，再過一個星期是下一排的同一個星期幾，星期六的明天又是星期日。月曆是示範的，不看今天真的日期。', skillIds: ['G14', 'G15', 'G16', 'G17'], ages: [6, 8] },
  { id: 'times-tables', placeId: 'garden', kind: 'game', ref: 'times-tables', name: '乘法花圃', invite: '花一排一排種，每排一樣多。我們一起找乘法的規律！', purpose: '十十乘法（108 課綱 N-2-7「以熟練為目標」、R-2-3）：先看一排一排的花，兩個兩個、五個五個、十個十個數，算 2、5、10 的乘法（5 × 3 是 5、10、15）；再用會的算不會的（5 × 4 = 20，每排多 1 朵，6 × 4 是 20 + 4；10 × 3 = 30，每排少 1 朵，9 × 3 是 30 − 3；4 × 6 是兩個 2 × 6）；看乘法表的規律（往下一格多一個 6、5 的乘法個位是 5 或 0、9 的乘法十位多 1 個位少 1、3 × 4 和 4 × 3 一樣多）；最後自己選一排（2～10 的乘法，或混在一起）練習。熟練靠理解、方法和規律，不靠快：不計時、不比快、不計分，也不顯示還有幾個沒練過。算式照課本寫成「每份的數量 × 份數」。', skillIds: ['I9', 'I10', 'I11', 'I12'], ages: [7, 9] },

  // 小鎮 · 藍鵲查查
  { id: 'how-think', placeId: 'town', kind: 'game', ref: 'how-think', name: '你怎麼想', invite: '同一題，大家想法不一樣，你怎麼想？', purpose: '多種策略：湊十、雙倍再加一、往上數；比較不同的想法。', skillIds: ['C6', 'D6'], ages: [6, 8] },
  { id: 'story-problems', placeId: 'town', kind: 'game', ref: 'story-problems', name: '小鎮故事題', invite: '小鎮裡天天有故事，聽一聽，想一想！', purpose: '生活故事題：加入、拿走、部分和整體、比一比，要找的數有時在最後、有時在中間或一開始；先想故事，找到答案後再寫成算式。', skillIds: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'F6'], ages: [6, 8] },
  { id: 'town-bus', placeId: 'town', kind: 'town', ref: 'bus', name: '公車站', invite: '有人上車，有人下車，車上現在有幾位？', purpose: '加入和拿走；二十個座位是兩個十格板。', skillIds: ['D1', 'D3'], ages: [4, 7] },
  { id: 'town-shoes', placeId: 'town', kind: 'town', ref: 'shoes', name: '鞋櫃', invite: '鞋子兩隻兩隻放好，有沒有一隻沒有伴？', purpose: '兩個兩個數、單數和雙數。', skillIds: ['A3', 'D2'], ages: [4, 7] },
  { id: 'town-party', placeId: 'town', kind: 'town', ref: 'party', name: '生日派對', invite: '糖果分給大家，每個人一樣多。', purpose: '公平分配、兩個兩個數。', skillIds: ['B2', 'D5'], ages: [4, 7] },
  { id: 'town-cookies', placeId: 'town', kind: 'classic', ref: 'fairshare', name: '分餅乾', invite: '餅乾分給青蛙們，每一隻都一樣多嗎？', purpose: '公平分配：每份一樣多，分不完的是剩下的。', skillIds: ['B2', 'D5'], ages: [5, 8] },
  { id: 'town-market', placeId: 'town', kind: 'town', ref: 'market', name: '超市', invite: '雞蛋一盒十顆，客人要幾顆？', purpose: '十和一、比大小。', skillIds: ['E4', 'E6'], ages: [5, 8] },
  { id: 'coin-purse', placeId: 'town', kind: 'game', ref: 'coin-purse', name: '零錢包', invite: '錢包裡有幾元？我們一起數錢、換錢、付錢！', purpose: '錢（108 課綱 N-1-4）：數錢時看每個錢幣是幾元（不是數有幾個錢幣），換錢、比兩個錢包哪邊的錢多，用 1、5、10、50 元剛好付錢（付法不只一種），從價錢往上數來找錢；都在 100 元以內。', skillIds: ['C7', 'C8', 'C9'], ages: [6, 8] },
  { id: 'big-bills', placeId: 'town', kind: 'game', ref: 'big-bills', name: '皮夾', invite: '皮夾裡有一百元、五百元和一千元，我們一起數錢、換錢、付錢！', purpose: '錢（108 課綱 N-2-5）：100 元、500 元、1000 元，也用到一年級學過的錢幣，都在 1000 元以內。數錢時先數紙鈔（一百、兩百、三百……）再接著數錢幣，不是數有幾張；一張五百元換五張一百元，一張一千元換兩張五百元或十張一百元，比兩個皮夾哪邊的錢多；用一千元、五百元、一百元、五十元、十元剛好付錢（付法不只一種）；客人給五百元或一千元，從價錢往上數來找錢（先數到整百，再一百一百數）。價錢都是整十，用操作和往上數，不用直式減法。也是第一次認識「百」：一張一百元是一個百，十個百是一千（N-2-1 的一部分）。', skillIds: ['C10', 'C11', 'C12'], ages: [7, 9] },
  { id: 'equal-groups', placeId: 'town', kind: 'game', ref: 'equal-groups', name: '一雙一雙', invite: '每一份都一樣多的時候，可以幾個幾個數。我們一起數！', purpose: '乘法的意思（108 課綱 N-2-6、R-2-3）：一份一份一樣多，幾個幾個數（3 雙鞋是 2、4、6 隻，不是 3 隻，也不是 2＋3）；照課本的順序寫成「每份的數量 × 份數」（4 盒、每盒 3 顆是 3 × 4，也說「4 個 3」）；「2 的 3 倍」是 3 個 2 接起來，不是 2 再多 3；圓球 3 排、每排 4 顆，轉一轉是 4 排、每排 3 顆，4 × 3 和 3 × 4 一樣多。不背九九乘法表、不比快。', skillIds: ['I1', 'I2', 'I3', 'I4'], ages: [7, 9] },
  { id: 'pack-and-share', placeId: 'town', kind: 'game', ref: 'pack-and-share', name: '裝一裝、分一分', invite: '草莓要分給青蛙，也要裝成一袋一袋。我們一起分！', purpose: '分裝與平分（108 課綱 N-2-9，除法的前置經驗）：按「發一圈」，每隻青蛙各拿一顆，一圈一圈把草莓平分給青蛙；按「裝一袋」，一袋一袋裝，看可以裝幾袋；裝不滿一袋的是剩下的（只說「剩下幾顆」，不用「餘數」這個詞）；再用乘法想：每袋 4 顆，4 × 幾 = 20？算式照課本寫成「每份的數量 × 份數」。孩子還不用學除號和「除法」。', skillIds: ['I5', 'I6', 'I7', 'I8'], ages: [7, 9] },
  { id: 'write-division', placeId: 'town', kind: 'game', ref: 'write-division', name: '寫成除法', invite: '草莓平分給青蛙，也裝成一袋一袋。這一次，我們把它寫成除法！', purpose: '除法（108 課綱 N-3-4、R-3-1，N-3-6 的一部分）：把平分（18 顆平分給 3 隻青蛙，每隻 6 顆）和分裝（每袋 3 顆，可以裝 6 袋）都寫成 18 ÷ 3 = 6，也從兩個故事裡選出算式說的那一個；再用乘法想除法（24 ÷ 6，想 6 × 幾 = 24；「3 的幾倍是 15」也用除法算），中間夾一題用乘法的故事（乘除並陳）；最後是分不完的時候，寫成 17 ÷ 5 = 3 … 2，剩下的叫做餘數，餘數比除數小。算式照課本寫成「每份的數量 × 份數」。接在裝一裝、分一分後面，用同一個籃子和袋子。', skillIds: ['I13', 'I14', 'I15', 'I16'], ages: [8, 10], trial: true },
  { id: 'cut-fractions', placeId: 'town', kind: 'game', ref: 'cut-fractions', name: '切一切', invite: '長條蛋糕、吐司和蔥油餅，要切得一樣大。我們一起切一切！', purpose: '簡單分數（108 課綱 N-2-10、N-3-9）：先問「這樣是平分嗎？」——切得不一樣大，一塊就不是四分之一；平分成 4 份，一份是四分之一（先切成 2、4、8 份，圓的蔥油餅切成 2 或 4 份，像摺半；再切成 3、5、6 份），「一條吐司的一半」是日常的說法，不是乘法；3 個五分之一是五分之三，塗出幾分之幾，五分之五就是一整個，和 1 一樣大；兩條一樣長、左邊對齊比大小，先比切成一樣多份的，再比兩個幾分之一（切成越多份，一份就越小）；同分母加減就是數有幾個幾分之一（2/5 + 1/5 = 3/5，1 − 2/5 先把 1 看成五分之五），和等於 1。分數和答案都不超過 2，五分之七就寫五分之七（兩條），不寫成帶分數，也不用「真分數」「假分數」這些詞；只用連續量（蛋糕、吐司、餅），不分一盒一盒的東西。接在寫成除法後面。', skillIds: ['J1', 'J2', 'J3', 'J4'], ages: [8, 10], trial: true },
  { id: 'town-breakfast', placeId: 'town', kind: 'town', ref: 'breakfast', name: '早餐店', invite: '當早餐店的小店員，收錢和找錢！', purpose: '錢、加法和減法。', skillIds: ['D1', 'D3', 'F6'], ages: [6, 8] },
  { id: 'town-elevator', placeId: 'town', kind: 'town', ref: 'lift', name: '電梯', invite: '電梯往上、往下，要到幾樓？', purpose: '直立的數線：往上加、往下減。', skillIds: ['B4', 'B5'], ages: [5, 8] },
  { id: 'town-shop', placeId: 'town', kind: 'classic', ref: 'shop', name: '小小商店', invite: '用十元和一元，剛好付錢！', purpose: '用十和一組成一個數。', skillIds: ['E4', 'F6'], ages: [6, 8] },
  { id: 'fair-share', placeId: 'town', kind: 'lesson', ref: 'fair-share', name: '公平分配', invite: '每個人分到一樣多嗎？', purpose: '平分、部分和整體。', skillIds: lessonSkills('fair-share'), ages: [5, 7] },

  // 小鞋店 · 小劇場（第一季，BLUEPRINT §6）
  { id: 'ep-steps', placeId: 'shop', kind: 'episode', ref: 'ep-steps', name: '一步一步來', invite: '先做什麼，再做什麼？一起看！', purpose: '排順序：事情的先後。', skillIds: ['G1'], ages: [4, 6] },
  { id: 'ep-pattern', placeId: 'shop', kind: 'episode', ref: 'ep-pattern', name: '找找規律', invite: '排排發現了一個會重複的秘密！', purpose: '重複的規律。', skillIds: ['G2'], ages: [4, 6] },
  { id: 'ep-sort', placeId: 'shop', kind: 'episode', ref: 'ep-sort', name: '分一分', invite: '這些東西怎麼分成兩堆？', purpose: '分類和比較。', skillIds: ['G5', 'B1'], ages: [4, 6] },
  { id: 'ep-pairs', placeId: 'shop', kind: 'episode', ref: 'ep-pairs', name: '一個對一個', invite: '每個人都有一雙鞋嗎？', purpose: '一個對一個、一樣多。', skillIds: ['A2', 'B2'], ages: [3, 6] },
  { id: 'ep-where', placeId: 'shop', kind: 'episode', ref: 'ep-where', name: '在哪裡', invite: '鞋子藏在哪裡？上面還是下面？', purpose: '方位：上下、前後、裡外、左右。', skillIds: ['H1'], ages: [3, 6] },
  { id: 'ep-ifthen', placeId: 'shop', kind: 'episode', ref: 'ep-ifthen', name: '如果就', invite: '如果下雨了，就要怎麼辦？', purpose: '如果……就……：簡單的推理。', skillIds: [], ages: [5, 8] },
];

export const ACTIVITY_BY_ID: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

export function activitiesIn(placeId: PlaceId): Activity[] {
  return ACTIVITIES.filter((a) => a.placeId === placeId);
}

/** Where an activity runs. */
export function activityPath(a: Activity): string {
  switch (a.kind) {
    case 'game':
      return `/go/${a.id}`;
    case 'lesson':
      return `/learn/${a.ref}`;
    case 'town':
      return `/town/${a.ref}`;
    case 'classic':
      return `/play/${a.ref}`;
    case 'episode':
      return `/theater/${a.ref}`;
    case 'lab':
      return `/lab/${a.ref}`;
  }
}

/** The activity a page belongs to, e.g. for a 回到地點 link on a lesson page. */
export function activityFor(kind: ActivityKind, ref: string): Activity | undefined {
  return ACTIVITIES.find((a) => a.kind === kind && a.ref === ref);
}
