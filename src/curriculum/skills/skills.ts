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
  { id: 'I', title: '乘法、除法與倍', description: '一份一份一樣多，幾個幾個數；寫成乘法，認識幾倍；分裝與平分；十十乘法。' },
  { id: 'J', title: '分數', description: '平分成一樣大的幾份，一份是幾分之一；幾個幾分之一合起來，比一比、加一加。' },
  { id: 'K', title: '量和單位', description: '容量和重量：先直接比，再用一樣的杯子、積木量，最後用公升、毫升、公斤、公克。' },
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
  // 千 and 一萬 (108 課綱 N-3-1; docs/ROADMAP.md batch 1, 千的倉庫): planned, no activity yet.
  // One skill per rung, so stepUpLevel(['E7', 'E8', 'E9']) never skips one.
  { id: 'E7', stage: 'E', name: '十個百是一千', description: '十個百裝成一個千，一個千也能拆成十個百。', prerequisites: ['E1', 'C10'], planned: true },
  { id: 'E8', stage: 'E', name: '四位數的讀和寫', description: '三千零五十是 3 個千、0 個百、5 個十，寫成 3050；沒有的位要寫 0。', prerequisites: ['E7', 'E5'], planned: true },
  { id: 'E9', stage: 'E', name: '四位數的大小和順序', description: '一千一千、一百一百往前往後數；比大小先看有幾位，再從千位比。', prerequisites: ['E8', 'E6'], planned: true },
  { id: 'E10', stage: 'E', name: '十個千是一萬', description: '9999 再多 1 是一萬；十張一千元是一萬元。', prerequisites: ['E9'], planned: true },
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
  // 秒 and how long (N-3-17; docs/ROADMAP.md batch 3, 經過多久): planned, no activity yet.
  // The second hand only moves when a button is pressed; it is never a real timer (CLAUDE.md §7.1).
  { id: 'G18', stage: 'G', name: '秒和一分鐘', description: '秒針走一圈是 60 秒，就是 1 分鐘；五秒五秒數。', prerequisites: ['G12'], planned: true },
  { id: 'G19', stage: 'G', name: '時間單位換算', description: '1 時是 60 分，1 分是 60 秒，1 日是 24 時；2 分鐘是 120 秒。', prerequisites: ['G18', 'G11'], planned: true },
  { id: 'G20', stage: 'G', name: '經過多久', description: '從 2 點 10 分到 2 點 40 分，經過了 30 分：在時間線上往右數。', prerequisites: ['G19', 'G9'], planned: true },
  { id: 'G21', stage: 'G', name: '時和分的加減', description: '1 時 20 分再加 2 時 15 分：時和時加，分和分加，是 3 時 35 分。', prerequisites: ['G20'], planned: true },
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
  // 除法 (N-3-4, R-3-1, part of N-3-6; docs/ROADMAP.md batch 1, 寫成除法): planned, no activity yet.
  // Builds on 裝一裝、分一分 (I5–I8) without changing it; whole division first, then 餘數.
  { id: 'I13', stage: 'I', name: '平分寫成除法', description: '18 顆平分給 3 隻青蛙，每隻 6 顆，寫成 18 ÷ 3 = 6。', prerequisites: ['I5', 'I8'], planned: true },
  { id: 'I14', stage: 'I', name: '分裝寫成除法', description: '18 顆、每袋 3 顆，可以裝 6 袋，也寫成 18 ÷ 3 = 6。', prerequisites: ['I6', 'I13'], planned: true },
  { id: 'I15', stage: 'I', name: '用乘法算除法', description: '24 ÷ 6 是多少？想一想：6 × 幾 = 24？3 的幾倍是 15，也用除法算。', prerequisites: ['I14', 'I12'], planned: true },
  { id: 'I16', stage: 'I', name: '餘數', description: '17 ÷ 5 = 3 … 2：裝了 3 袋，剩下的 2 顆是餘數，餘數一定比 5 小。', prerequisites: ['I15', 'I7'], planned: true },
  // J 分數 (N-2-10, N-3-9; docs/ROADMAP.md batch 2, 切一切): planned, no activity yet.
  // Continuous quantities only (a bar, a round cake); no 真分數／假分數／帶分數 words in grade 3.
  { id: 'J1', stage: 'J', name: '幾分之一', description: '平分成 4 份，一份是四分之一；沒有平分，就不是四分之一。', prerequisites: ['I5'], planned: true },
  { id: 'J2', stage: 'J', name: '幾分之幾', description: '3 個五分之一是五分之三；五分之五和 1 一樣大。', prerequisites: ['J1'], planned: true },
  { id: 'J3', stage: 'J', name: '比分數大小', description: '左邊對齊再比；切成越多份，一份就越小。', prerequisites: ['J2', 'B7'], planned: true },
  { id: 'J4', stage: 'J', name: '同分母分數加減', description: '五分之二加五分之一，是 3 個五分之一，就是五分之三。', prerequisites: ['J2', 'D2'], planned: true },
  // K 量和單位: 容量 (N-2-12, N-3-15; batch 2, 倒一倒) and 重量 (N-2-12, N-3-16; batch 3, 秤一秤),
  // the same ladder as 量一量 (B7 → B8 → B9). Planned, no activity yet.
  { id: 'K1', stage: 'K', name: '比容量', description: '把一瓶倒進另一瓶，看會不會滿出來；高的瓶子不一定裝得多。', prerequisites: ['B1'], planned: true },
  { id: 'K2', stage: 'K', name: '用杯子量容量', description: '用一樣的杯子量，數一數可以倒幾杯；杯子大，杯數就少。', prerequisites: ['K1', 'A4'], planned: true },
  { id: 'K3', stage: 'K', name: '公升和毫升', description: '看量杯上的刻度：1 公升是 1000 毫升。', prerequisites: ['K2', 'B9'], planned: true },
  { id: 'K4', stage: 'K', name: '容量的換算和加減', description: '2 公升是 2000 毫升；1 公升 300 毫升再加 500 毫升，是 1 公升 800 毫升。', prerequisites: ['K3', 'E8'], planned: true },
  { id: 'K5', stage: 'K', name: '比輕重', description: '天平往重的那一邊沉下去；大的東西不一定比較重。', prerequisites: ['B1'], planned: true },
  { id: 'K6', stage: 'K', name: '用積木秤重', description: '放一樣的積木，直到天平平了，數一數用了幾個。', prerequisites: ['K5', 'A4'], planned: true },
  { id: 'K7', stage: 'K', name: '公斤和公克', description: '看秤上的指針：1 公斤是 1000 公克。', prerequisites: ['K6', 'B9'], planned: true },
  { id: 'K8', stage: 'K', name: '重量的換算和加減', description: '2 公斤是 2000 公克；1 公斤 300 公克再加 500 公克，是 1 公斤 800 公克。', prerequisites: ['K7', 'E8'], planned: true },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

/**
 * What the skill maps show (the child's 能力探索地圖, the grown-ups' 孩子在學什麼
 * and their suggestions): every skill except the `planned` ones, and every
 * strand that has a skill left. Planned grade-3 skills join when their
 * activity ships (docs/ROADMAP.md).
 */
export const MAP_SKILLS: Skill[] = SKILLS.filter((s) => !s.planned);
export const MAP_STAGES: Stage[] = STAGES.filter((st) => MAP_SKILLS.some((s) => s.stage === st.id));
