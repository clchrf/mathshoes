import type { Skill, Stage } from '../types';

export const STAGES: Stage[] = [
  { id: 'A', title: '認識數量', description: '看見數量，一個對一個，把數字和數量連起來。' },
  { id: 'B', title: '數量關係', description: '比較多和少、長和短，知道數量不會因為排法改變。' },
  { id: 'C', title: '組成與拆解', description: '把數字拆開、合起來，用五和十當作好幫手；數錢、換錢也是。' },
  { id: 'D', title: '加減法概念', description: '加入、拿走、合起來，了解等號的意思。' },
  { id: 'E', title: '十進位與位值', description: '十個一是一個十，認識個位和十位。' },
  { id: 'F', title: '直式運算', description: '用直式算加法和減法，理解進位和退位。' },
  { id: 'G', title: '規律與排序', description: '照順序排一排，找出一再重複的規律；一天的時間和時鐘也是。' },
  { id: 'H', title: '空間', description: '說出東西在哪裡，照樣子拼出形狀。' },
  { id: 'I', title: '乘法與倍', description: '一份一份一樣多，幾個幾個數；寫成乘法，認識幾倍；分裝與平分；十十乘法。' },
];

export const SKILLS: Skill[] = [
  // A 認識數量
  { id: 'A1', stage: 'A', name: '一眼看出少量', description: '不用一個一個數，也能看出三、四、五個。', prerequisites: [] },
  { id: 'A2', stage: 'A', name: '一個對一個', description: '每個東西只數一次。', prerequisites: [] },
  { id: 'A3', stage: 'A', name: '數數的順序', description: '一、二、三……照順序數。', prerequisites: [] },
  { id: 'A4', stage: 'A', name: '最後數到的就是全部', description: '數到最後一個，就是一共有幾個。', prerequisites: ['A2', 'A3'] },
  { id: 'A5', stage: 'A', name: '零的意思', description: '一個也沒有，就是零。', prerequisites: ['A4'] },
  { id: 'A6', stage: 'A', name: '數字和數量', description: '把數字和數量連在一起。', prerequisites: ['A4'] },
  // B 數量關係
  { id: 'B1', stage: 'B', name: '比較多和少', description: '看出哪一邊比較多。', prerequisites: ['A4'] },
  { id: 'B2', stage: 'B', name: '一樣多', description: '知道兩邊什麼時候一樣多。', prerequisites: ['A2'] },
  { id: 'B3', stage: 'B', name: '數量不會變', description: '排法變了，數量還是一樣。', prerequisites: ['B2'] },
  { id: 'B4', stage: 'B', name: '數字的順序', description: '知道哪個數字在前面、在後面。', prerequisites: ['A3'] },
  { id: 'B5', stage: 'B', name: '數線上的位置', description: '在數線上找到數字的位置。', prerequisites: ['B4'] },
  { id: 'B6', stage: 'B', name: '數字之間的距離', description: '知道兩個數字相差幾步。', prerequisites: ['B5'] },
  // length (108 課綱 N-1-5／S-1-1, N-2-11, S-2-3; docs/CURRICULUM_MAP.md): observed by 量一量 (measure)
  { id: 'B7', stage: 'B', name: '比長短', description: '左邊對齊，看出哪一個比較長。', prerequisites: ['B1'] },
  { id: 'B8', stage: 'B', name: '用鞋子量長度', description: '一隻接一隻排好，數一數有幾隻長。', prerequisites: ['B7', 'A4'] },
  { id: 'B9', stage: 'B', name: '用尺量長度', description: '一格一格一樣大，數中間有幾格。', prerequisites: ['B8', 'B5'] },
  // C 組成與拆解
  { id: 'C1', stage: 'C', name: '五以內的組合', description: '五可以拆成二和三。', prerequisites: ['A4'] },
  { id: 'C2', stage: 'C', name: '十以內的組合', description: '七可以拆成三和四。', prerequisites: ['C1'] },
  { id: 'C3', stage: 'C', name: '用五當好幫手', description: '七是五和二。', prerequisites: ['A1', 'C1'] },
  { id: 'C4', stage: 'C', name: '用十當好幫手', description: '十格板裝滿就是十。', prerequisites: ['C3'] },
  { id: 'C5', stage: 'C', name: '補數', description: '七再加三就是十。', prerequisites: ['C2', 'C4'] },
  { id: 'C6', stage: 'C', name: '湊十', description: '先湊成十，再加剩下的。', prerequisites: ['C5'] },
  // money (108 課綱 N-1-4; docs/CURRICULUM_MAP.md): observed by 零錢包 (coin-purse)
  { id: 'C7', stage: 'C', name: '數錢', description: '看錢幣上的數字數錢，一個五元是五元。', prerequisites: ['A4', 'C3'] },
  { id: 'C8', stage: 'C', name: '換錢', description: '五個一元和一個五元一樣多。', prerequisites: ['C7', 'B2'] },
  { id: 'C9', stage: 'C', name: '付錢和找錢', description: '用不同的錢幣湊出剛好的錢，從價錢往上數來找錢。', prerequisites: ['C8', 'E4'] },
  // 100、500、1000 元 (108 課綱 N-2-5; also a first meeting with 百, N-2-1): observed by 皮夾 (big-bills)
  { id: 'C10', stage: 'C', name: '數大錢', description: '先數紙鈔：一百、兩百、三百……，再接著數錢幣；一張紙鈔不是 1 元。', prerequisites: ['C7'] },
  { id: 'C11', stage: 'C', name: '大鈔換錢', description: '一張五百元和五張一百元一樣多，一張一千元可以換兩張五百元或十張一百元。', prerequisites: ['C10', 'C8'] },
  { id: 'C12', stage: 'C', name: '付大錢和找錢', description: '用一千元、五百元、一百元和錢幣湊出剛好的錢，從價錢往上數來找錢。', prerequisites: ['C11', 'C9'] },
  // D 加減法概念
  { id: 'D1', stage: 'D', name: '加入', description: '原來有一些，又來了一些。', prerequisites: ['A4'] },
  { id: 'D2', stage: 'D', name: '合起來', description: '兩堆合在一起。', prerequisites: ['A4'] },
  { id: 'D3', stage: 'D', name: '拿走', description: '原來有一些，拿走一些。', prerequisites: ['A4'] },
  { id: 'D4', stage: 'D', name: '相差多少', description: '比一比，多了幾個。', prerequisites: ['B1'] },
  { id: 'D5', stage: 'D', name: '部分和整體', description: '兩個部分合起來是整體。', prerequisites: ['C2'] },
  { id: 'D6', stage: 'D', name: '加減互相還原', description: '三加四是七，七減四是三。', prerequisites: ['D5'] },
  { id: 'D7', stage: 'D', name: '等號的意思', description: '等號兩邊一樣多。', prerequisites: ['B2'] },
  // E 十進位與位值
  { id: 'E1', stage: 'E', name: '十個一換一個十', description: '十顆可以裝成一箱。', prerequisites: ['C4'] },
  { id: 'E2', stage: 'E', name: '一個十拆成十個一', description: '一箱可以拆成十顆。', prerequisites: ['E1'] },
  { id: 'E3', stage: 'E', name: '個位和十位', description: '右邊是個位，左邊是十位。', prerequisites: ['E1'] },
  { id: 'E4', stage: 'E', name: '兩位數的組成', description: '二十三是兩個十和三個一。', prerequisites: ['E3'] },
  { id: 'E5', stage: 'E', name: '數字位置的意思', description: '二十三和三十二不一樣。', prerequisites: ['E4'] },
  { id: 'E6', stage: 'E', name: '估一估、比一比', description: '比較兩位數的大小。', prerequisites: ['E4', 'B1'] },
  // F 直式運算
  { id: 'F1', stage: 'F', name: '不進位加法', description: '直式加法，不用進位。', prerequisites: ['E4', 'D2'] },
  { id: 'F2', stage: 'F', name: '進位加法', description: '十個一換成一個十，寫在十位。', prerequisites: ['F1', 'E1', 'C6'] },
  { id: 'F3', stage: 'F', name: '不退位減法', description: '直式減法，不用退位。', prerequisites: ['E4', 'D3'] },
  { id: 'F4', stage: 'F', name: '退位減法', description: '一個十拆成十個一，再減。', prerequisites: ['F3', 'E2'] },
  { id: 'F5', stage: 'F', name: '直式的位置', description: '個位對個位，十位對十位。', prerequisites: ['E3'] },
  { id: 'F6', stage: 'F', name: '生活和算式', description: '把生活問題寫成算式。', prerequisites: ['D1', 'D3'] },
  // G 規律與排序 (v2)
  { id: 'G1', stage: 'G', name: '照順序排', description: '從短排到長、從小排到大。', prerequisites: [] },
  { id: 'G2', stage: 'G', name: '重複的規律', description: '紅、白、紅、白，接下去是紅。', prerequisites: [] },
  { id: 'G3', stage: 'G', name: '比較長的規律', description: '一個規律可以有三樣東西一再重複。', prerequisites: ['G2'] },
  { id: 'G4', stage: 'G', name: '找出缺的那一個', description: '規律中間少了一個，找出它是什麼。', prerequisites: ['G3'] },
  { id: 'G5', stage: 'G', name: '分類', description: '照一樣東西的特點分成兩堆。', prerequisites: [] },
  // time (108 課綱 N-1-6, N-2-13; docs/CURRICULUM_MAP.md): observed by 花園時鐘 (garden-clock).
  // In G because the day and the clock are an order that repeats (上午…晚上, then again; 12 → 1).
  { id: 'G6', stage: 'G', name: '一天的時段', description: '上午、中午、下午、晚上照順序走。', prerequisites: ['G1'] },
  { id: 'G7', stage: 'G', name: '整點', description: '短針指著幾，就是幾點。', prerequisites: ['G6', 'A6', 'B4'] },
  { id: 'G8', stage: 'G', name: '半點', description: '三點半的短針在三和四中間。', prerequisites: ['G7'] },
  { id: 'G9', stage: 'G', name: '過了幾個小時', description: '數短針跳了幾次，不是數有幾個數字。', prerequisites: ['G7', 'B6'] },
  // 幾時幾分 (N-2-13): observed by 幾點幾分 (clock-minutes); one skill per rung, so stepUpLevel never skips one
  { id: 'G10', stage: 'G', name: '長針和幾分', description: '長針走一大格是 5 分：長針指著 3，是 15 分。', prerequisites: ['G7', 'G8'] },
  { id: 'G11', stage: 'G', name: '幾點幾分', description: '短針說幾點，長針說幾分；2 點 50 分的短針快到 3 了。', prerequisites: ['G10'] },
  { id: 'G12', stage: 'G', name: '數到 1 分', description: '先五個五個數，再一格一格數小格子。', prerequisites: ['G11'] },
  { id: 'G13', stage: 'G', name: '撥到幾點幾分', description: '用按鈕撥時鐘，長針走，短針也跟著走。', prerequisites: ['G11'] },
  // dates and the week (N-1-6 幾月幾日、明天今天昨天; N-2-14 星期、日): observed by 月曆 (calendar),
  // on a sample month, never the real date; one skill per rung, so stepUpLevel never skips one
  { id: 'G14', stage: 'G', name: '昨天、今天、明天', description: '昨天在今天的左邊，明天在今天的右邊。', prerequisites: ['G6'] },
  { id: 'G15', stage: 'G', name: '幾月幾日', description: '月曆最上面是幾月，格子裡是幾日：先說月，再說日。', prerequisites: ['G14'] },
  { id: 'G16', stage: 'G', name: '星期幾', description: '找到那一天的格子，往上看最上面一排。', prerequisites: ['G15'] },
  { id: 'G17', stage: 'G', name: '一個星期有 7 天', description: '再過一個星期，是同一個星期幾；星期六的明天是星期日。', prerequisites: ['G16', 'G2'] },
  // H 空間 (v2)
  { id: 'H1', stage: 'H', name: '在哪裡', description: '上面、下面、前面、後面、裡面、外面。', prerequisites: [] },
  { id: 'H2', stage: 'H', name: '照樣子拼', description: '看著樣子，把形狀拼出來。', prerequisites: ['H1'] },
  { id: 'H3', stage: 'H', name: '轉一轉、翻一翻', description: '形狀轉了方向，還是同一個形狀。', prerequisites: ['H2'] },
  // I 乘法與倍 (108 課綱 N-2-6, R-2-3, N-2-9; docs/CURRICULUM_MAP.md): I1–I4 observed by 一雙一雙 (equal-groups);
  // one skill per rung, so stepUpLevel never skips one. Equations in the textbook order 每份 × 份數.
  { id: 'I1', stage: 'I', name: '幾個幾個數', description: '每一份一樣多：一雙 2 隻，3 雙是 2、4、6 隻。', prerequisites: ['D2'] },
  { id: 'I2', stage: 'I', name: '寫成乘法', description: '4 盒、每盒 3 顆是 4 個 3，寫成 3 × 4。', prerequisites: ['I1'] },
  { id: 'I3', stage: 'I', name: '幾倍', description: '2 的 3 倍是 3 個 2 接起來，不是 2 再多 3。', prerequisites: ['I2'] },
  { id: 'I4', stage: 'I', name: '轉一轉，一樣多', description: '3 排、每排 4 顆，轉一轉是 4 排、每排 3 顆：4 × 3 和 3 × 4 一樣多。', prerequisites: ['I2'] },
  // 分裝與平分 (N-2-9, before division; no ÷): observed by 裝一裝、分一分 (pack-and-share), one skill per rung
  { id: 'I5', stage: 'I', name: '平分', description: '一圈一圈發，每隻一樣多：12 顆平分給 3 隻青蛙，每隻 4 顆。', prerequisites: ['I1'] },
  { id: 'I6', stage: 'I', name: '分裝', description: '每袋裝一樣多：12 顆、每袋 3 顆，可以裝 4 袋。', prerequisites: ['I1'] },
  { id: 'I7', stage: 'I', name: '分完了嗎、剩下幾個', description: '14 顆、每袋 3 顆，裝 4 袋，剩下 2 顆不夠裝一袋。', prerequisites: ['I5', 'I6'] },
  { id: 'I8', stage: 'I', name: '用乘法想分裝', description: '每袋 4 顆，4 × 幾 = 20？4 × 5 = 20，可以裝 5 袋。', prerequisites: ['I2', 'I6'] },
  // 十十乘法 (N-2-7 「以熟練為目標」; 熟練 = sure and able to work it out, never fast): observed by
  // 乘法花圃 (times-tables), one skill per rung, so stepUpLevel never skips one
  { id: 'I9', stage: 'I', name: '2、5、10 的乘法', description: '一排一排數：5 × 3 是 3 個 5，5、10、15。', prerequisites: ['I2'] },
  { id: 'I10', stage: 'I', name: '用會的算不會的', description: '5 × 4 = 20，每排多 1 朵，6 × 4 就是 20 + 4。', prerequisites: ['I9'] },
  { id: 'I11', stage: 'I', name: '乘法表的規律', description: '6 的乘法往下一格多 6；3 × 4 和 4 × 3 一樣多。', prerequisites: ['I9', 'I4'] },
  { id: 'I12', stage: 'I', name: '十十乘法熟練', description: '說乘法很有把握，忘了也能自己算出來；不是比快。', prerequisites: ['I10', 'I11'] },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
