// 這週一起玩: offline play ideas for a grown-up and a child, two or three per
// strand A–I, with things every Taiwanese home has. Each idea is a plain
// activity a parent can start in a minute; the math is the game itself.
// The page picks three a week from the child's current skills (../guide.ts).
import type { StageId } from '../../../curriculum/types';

export interface PlayIdea {
  id: string;
  strand: StageId;
  title: string;
  /** what you need (household things) */
  materials: string;
  /** two or three short steps */
  steps: string[];
  /** something the grown-up can say */
  say: string;
  /** skills the idea touches (src/curriculum/skills/skills.ts) */
  skillIds: string[];
  /** a hint, never a gate */
  ages: [number, number];
}

export const PLAY_IDEAS: PlayIdea[] = [
  // A 認識數量
  {
    id: 'a-door-shoes',
    strand: 'A',
    title: '門口的鞋子',
    materials: '家裡門口的鞋子',
    steps: ['一起把門口的鞋子一雙一雙排好。', '一邊摸一邊數，每隻鞋只數一次。', '數完問：「一共有幾隻？」再問：「那有幾雙？」'],
    say: '最後數到幾，就是一共有幾隻喔。',
    skillIds: ['A2', 'A4'],
    ages: [3, 6],
  },
  {
    id: 'a-just-enough',
    strand: 'A',
    title: '剛好幾個',
    materials: '小餅乾、葡萄乾或積木',
    steps: ['大人說一個數（三到六），孩子拿出剛好那麼多。', '一起數一次，看看是不是剛好。', '換孩子說數字、大人拿；大人偶爾故意多拿一個，讓孩子檢查。'],
    say: '請給我剛好四個，不要多也不要少。',
    skillIds: ['A4', 'A6'],
    ages: [3, 5],
  },
  {
    id: 'a-stairs',
    strand: 'A',
    title: '一階一個數',
    materials: '樓梯或捷運站的階梯',
    steps: ['爬樓梯的時候，每踩一階念一個數。', '到了上面問：「我們爬了幾階？」', '下一次試試從十開始往上數。'],
    say: '一階、兩階……我們一起數到上面！',
    skillIds: ['A2', 'A3'],
    ages: [3, 6],
  },
  // B 數量關係
  {
    id: 'b-cups-straws',
    strand: 'B',
    title: '杯子和吸管',
    materials: '幾個杯子和一把吸管（或碗和湯匙）',
    steps: ['每個杯子插一支吸管，看看夠不夠。', '問：「吸管和杯子一樣多嗎？哪一邊多了？多幾個？」'],
    say: '一個杯子配一支吸管，最後有沒有落單的？',
    skillIds: ['B1', 'B2', 'D4'],
    ages: [3, 6],
  },
  {
    id: 'b-spread-out',
    strand: 'B',
    title: '排開還一樣多嗎',
    materials: '六顆鈕扣或瓶蓋',
    steps: ['把六顆排成一小排，一起數一次。', '把它們拉開成長長的一排，先問：「有沒有變多？」', '讓孩子先猜，再一起數一次。'],
    say: '看起來變長了，數量有沒有變呢？',
    skillIds: ['B3'],
    ages: [4, 6],
  },
  {
    id: 'b-elevator',
    strand: 'B',
    title: '電梯裡的數字',
    materials: '電梯的樓層按鈕',
    steps: ['搭電梯時一起看樓層數字亮起來。', '問：「我們在 3 樓，要去 7 樓，還要經過幾層？」', '換孩子出題給大人。'],
    say: '三的後面是誰？再後面呢？',
    skillIds: ['B4', 'B6'],
    ages: [4, 7],
  },
  // C 組成與拆解
  {
    id: 'c-hidden-hand',
    strand: 'C',
    title: '手裡藏了幾個',
    materials: '五顆小東西（豆子、小積木）',
    steps: ['一起數好一共五顆。', '大人把一些藏在手裡，桌上留下其他的。', '問：「桌上有兩顆，手裡藏了幾顆？」打開手看看。'],
    say: '一共是五顆，桌上看得到兩顆……',
    skillIds: ['C1', 'D5'],
    ages: [4, 6],
  },
  {
    id: 'c-red-envelopes',
    strand: 'C',
    title: '兩個紅包袋',
    materials: '兩個紅包袋和十個一元硬幣（或十顆糖果）',
    steps: ['把十個硬幣分到兩個紅包袋裡。', '打開看看：一個放了三個，另一個放了幾個？', '找找看，還有哪些分法？'],
    say: '三和七合起來是十，還有別的分法嗎？',
    skillIds: ['C2', 'C5'],
    ages: [5, 7],
  },
  {
    id: 'c-egg-box',
    strand: 'C',
    title: '蛋盒十格板',
    materials: '十顆裝的空蛋盒、瓶蓋',
    steps: ['蛋盒剛好是兩排、一排五格，就是一個十格板。', '放進七個瓶蓋，問：「還差幾個就滿了？」', '換一個數再玩。'],
    say: '一排五個，再兩個就是七。',
    skillIds: ['C3', 'C4', 'C5'],
    ages: [4, 7],
  },
  // D 加減法概念
  {
    id: 'd-toy-bus',
    strand: 'D',
    title: '娃娃坐公車',
    materials: '一個紙箱當公車，幾隻娃娃或玩具當乘客',
    steps: ['車上先坐四位乘客。', '到站了：一位下車，又有兩位上車。', '問：「現在車上有幾位？」讓孩子自己動手上車下車。'],
    say: '下車是變少，上車是變多。',
    skillIds: ['D1', 'D3'],
    ages: [4, 7],
  },
  {
    id: 'd-pineapple-cakes',
    strand: 'D',
    title: '鳳梨酥說故事',
    materials: '一盒點心（鳳梨酥、餅乾都可以）',
    steps: ['盤子裡放五塊，說：「爸爸吃了一塊，還有幾塊？」', '倒過來說：「放回一塊，又變成幾塊？」', '換孩子編一個點心故事給大人算。'],
    say: '五塊拿走一塊是四塊，放回一塊又是五塊。',
    skillIds: ['D3', 'D6'],
    ages: [5, 8],
  },
  {
    id: 'd-block-towers',
    strand: 'D',
    title: '積木塔比高',
    materials: '積木',
    steps: ['大人和孩子各疊一座塔，一座七塊、一座四塊。', '並排放好，問：「哪一座比較高？高了幾塊？」', '要怎麼做，兩座才會一樣高？'],
    say: '多出來的那幾塊，就是相差的。',
    skillIds: ['D4', 'B1'],
    ages: [4, 7],
  },
  // E 十進位與位值
  {
    id: 'e-coins',
    strand: 'E',
    title: '十元和一元',
    materials: '十元和一元硬幣（撲滿裡的零錢）',
    steps: ['說一個價錢，例如二十三元。', '用最少的硬幣拿出剛好的錢：兩個十元、三個一元。', '換孩子出價錢給大人拿。'],
    say: '二十三元，是兩個十元和三個一元。',
    skillIds: ['E4', 'F6'],
    ages: [6, 8],
  },
  {
    id: 'e-bundles',
    strand: 'E',
    title: '十根綁一捆',
    materials: '吸管或冰棒棍，幾條橡皮筋',
    steps: ['一起數吸管，每數到十根就用橡皮筋綁成一捆。', '數完說：「三捆和四根，是幾根？」', '拆開一捆，看看是不是十根。'],
    say: '十根綁成一捆，就是一個十。',
    skillIds: ['E1', 'E2', 'E4'],
    ages: [5, 8],
  },
  {
    id: 'e-floors',
    strand: 'E',
    title: '樓層比一比',
    materials: '大樓或百貨公司的樓層表',
    steps: ['找兩個數字對調的樓層，例如 12 樓和 21 樓。', '問：「哪一層比較高？為什麼？」'],
    say: '一樣是一和二，站的位置不一樣，就差很多。',
    skillIds: ['E5', 'E6'],
    ages: [6, 8],
  },
  // F 直式運算
  {
    id: 'f-receipt',
    strand: 'F',
    title: '發票上的加法',
    materials: '便利商店的發票或收據、紙和筆',
    steps: ['挑發票上的兩樣東西，先猜猜加起來大約多少。', '在紙上用直式算一算。', '和發票上的數字對一對。'],
    say: '先估一估，再算算看，最後檢查。',
    skillIds: ['F1', 'F2', 'F6'],
    ages: [7, 8],
  },
  {
    id: 'f-home-shop',
    strand: 'F',
    title: '家裡的小商店',
    materials: '幾樣玩具當商品、貼上價錢，十元和一元硬幣',
    steps: ['孩子當店員，大人來買東西。', '大人付比較多的錢，請店員找錢。', '把找錢寫成直式，例如 50－23。'],
    say: '一元不夠找，可以把一個十元換成十個一元。',
    skillIds: ['F3', 'F4', 'F6'],
    ages: [7, 8],
  },
  // G 規律與排序
  {
    id: 'g-snack-pattern',
    strand: 'G',
    title: '點心排規律',
    materials: '兩種小點心（例如餅乾和葡萄乾）',
    steps: ['排出：餅乾、葡萄乾、餅乾、葡萄乾。', '問：「接下來是什麼？」', '換孩子排一個規律給大人猜。'],
    say: '哪一段一直重複？',
    skillIds: ['G2', 'G3'],
    ages: [3, 6],
  },
  {
    id: 'g-clap-pattern',
    strand: 'G',
    title: '拍手的規律',
    materials: '兩隻手和兩條腿',
    steps: ['一起做：拍手、拍腿、拍手、拍腿。', '換成三個動作：拍手、拍手、跺腳。', '大人停下來，讓孩子接下去。'],
    say: '換你接下去，下一個是什麼？',
    skillIds: ['G2', 'G3', 'G4'],
    ages: [3, 7],
  },
  {
    id: 'g-out-the-door',
    strand: 'G',
    title: '出門的順序',
    materials: '出門前的一點時間',
    steps: ['一起說：先穿襪子，再穿鞋子，最後背書包。', '大人故意說錯順序：「先穿鞋子，再穿襪子！」', '讓孩子抓出哪裡錯了。'],
    say: '咦，哪裡出錯了？',
    skillIds: ['G1'],
    ages: [3, 6],
  },
  // H 空間
  {
    id: 'h-hide-shoe',
    strand: 'H',
    title: '鞋子藏在哪裡',
    materials: '一隻鞋子（或一個小玩具）',
    steps: ['孩子閉上眼睛，大人把鞋子藏好。', '用上面、下面、裡面、後面給提示。', '換孩子藏、孩子說提示。'],
    say: '在桌子的下面，椅子的後面……',
    skillIds: ['H1'],
    ages: [3, 6],
  },
  {
    id: 'h-copy-stack',
    strand: 'H',
    title: '照樣子疊',
    materials: '積木、杯子或空的便當盒',
    steps: ['大人用三到五塊積木疊一個樣子。', '孩子照著疊出一樣的。', '換孩子出題，大人照著疊。'],
    say: '最下面是哪一塊？上面放什麼？',
    skillIds: ['H2'],
    ages: [3, 7],
  },
  {
    id: 'h-paper-shapes',
    strand: 'H',
    title: '紙片拼一拼',
    materials: '一張正方形的紙、剪刀',
    steps: ['把紙對角剪開，變成兩個三角形。', '拼回正方形，再試試拼成一個大三角形。', '把一片轉一轉、翻過來，問：「還是同一片嗎？」'],
    say: '轉了方向，它還是同一個形狀。',
    skillIds: ['H2', 'H3'],
    ages: [4, 8],
  },
  // I 乘法與倍
  {
    id: 'i-sock-pairs',
    strand: 'I',
    title: '襪子一雙一雙',
    materials: '洗好的襪子或門口的鞋子',
    steps: ['一起把襪子一雙一雙配好，排成一排。', '兩隻兩隻數：2、4、6……', '問：「有幾雙？一共有幾隻？」再說說看：3 雙是 3 個 2。'],
    say: '每一雙都一樣多，我們兩隻兩隻數。',
    skillIds: ['I1', 'I2'],
    ages: [6, 9],
  },
  {
    id: 'i-turn-snacks',
    strand: 'I',
    title: '排一排，轉一轉',
    materials: '一些餅乾、小番茄或積木',
    steps: ['排成 3 排、每排 4 個。', '數一數，一共有幾個？', '把盤子轉個方向：現在是 4 排、每排 3 個。問：「變多了、一樣多，還是變少了？」'],
    say: '轉一轉，沒有拿走，也沒有放進來。',
    skillIds: ['I4'],
    ages: [6, 9],
  },
  {
    id: 'i-times-string',
    strand: 'I',
    title: '幾倍長',
    materials: '一支筷子或一段繩子',
    steps: ['把筷子當成一份。', '一支接一支量桌子邊，量了 3 次，就是筷子的 3 倍長。', '問：「3 倍是 3 支接起來，還是多 3 支？」'],
    say: '3 倍，就是 3 個一樣長的接起來。',
    skillIds: ['I3'],
    ages: [7, 9],
  },
  {
    id: 'i-pack-snacks',
    strand: 'I',
    title: '點心裝一裝、分一分',
    materials: '12 片小餅乾（或 12 顆小番茄）、幾個小盤子和小袋子',
    steps: ['平分：放 3 個盤子，一個盤子一片、一圈一圈放；放完以後，數一數一個盤子有幾片。', '分裝：每袋裝 3 片，一袋一袋裝，數一數可以裝幾袋。', '再試 14 片：裝不滿一袋的，就是剩下的。'],
    say: '每袋 3 片，裝了 4 袋，3 × 4 = 12。',
    skillIds: ['I5', 'I6', 'I7'],
    ages: [7, 9],
  },
];
