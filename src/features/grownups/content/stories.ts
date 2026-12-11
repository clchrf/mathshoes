// 今晚的數學故事: short ORIGINAL bedtime math stories set in Taiwan. The
// grown-up reads the story aloud, then asks ONE of three questions — 小小,
// 中等 or 大一點 — whichever feels right for the child tonight. Answers are
// for the grown-up and say HOW one might think, not only the number.
// Our cast may appear (src/components/characters/cast.ts); each story keeps
// the character's personality (docs/design/CHARACTERS.md).
import type { CastId } from '../../../components/characters/cast';
import type { StageId } from '../../../curriculum/types';

export type StoryLevel = 'small' | 'medium' | 'big';

export const STORY_LEVELS: Array<{ id: StoryLevel; label: string; ages: string }> = [
  { id: 'small', label: '小小', ages: '大約 3～4 歲' },
  { id: 'medium', label: '中等', ages: '大約 5～6 歲' },
  { id: 'big', label: '大一點', ages: '大約 7～8 歲' },
];

export interface StoryQuestion {
  q: string;
  a: string;
}

export interface Story {
  id: string;
  title: string;
  /** where it happens, e.g. 夜市 */
  place: string;
  cast: CastId;
  /** strands the questions touch */
  strands: StageId[];
  /** the story, a few short sentences to read aloud */
  text: string;
  questions: Record<StoryLevel, StoryQuestion>;
}

export const STORIES: Story[] = [
  {
    id: 'jiaozi',
    title: '包水餃',
    place: '阿公家',
    cast: 'bear',
    strands: ['C', 'E'],
    text: '週末，黑熊包包和阿公一起包水餃。阿公說：「包好的水餃，十個排一盤。」包包包得很慢，可是每一個都包得好好的。現在已經排滿兩盤，第三盤排了六個。',
    questions: {
      small: { q: '第三盤排了幾個水餃？', a: '六個。可以一起伸出手指數一數。' },
      medium: { q: '第三盤還要再包幾個，才會排滿十個？', a: '四個。六再四個就是十。' },
      big: { q: '現在一共包了幾個水餃？如果全家想吃四十個，還要再包幾個？', a: '二十六個：兩盤是二十個，再加六個。還要再包十四個：先湊滿第三盤要四個，再包一盤十個。' },
    },
  },
  {
    id: 'mrt',
    title: '捷運上的座位',
    place: '捷運',
    cast: 'frog',
    strands: ['D'],
    text: '小青蛙第一次坐捷運。車廂裡，一排座位可以坐七個人。小青蛙上車的時候，這一排已經坐了四個人。小青蛙找到一個空位，開心地坐下來。',
    questions: {
      small: { q: '小青蛙坐下來以後，這一排坐了幾個人？', a: '五個。原來的四個人，再加上小青蛙。' },
      medium: { q: '小青蛙坐下來以後，這一排還有幾個空位？', a: '兩個。七個位子，坐了五個人。' },
      big: { q: '下一站有三個人下車，又有六個人上車，大家都想坐這一排。坐得下嗎？', a: '坐不下，會有一個人站著。下車以後剩兩個人坐著，空出五個位子；上來六個人，所以有一個人沒有位子。' },
    },
  },
  {
    id: 'egg-cakes',
    title: '夜市的雞蛋糕',
    place: '夜市',
    cast: 'leopardCat',
    strands: ['A', 'C', 'D'],
    text: '石虎點點和家人去逛夜市，買了一包熱熱的雞蛋糕。袋子裡有八個：有的是小熊的樣子，有的是小魚的樣子。點點一眼就看出來，小熊有五個。',
    questions: {
      small: { q: '小熊雞蛋糕有五個。你可以從一數到五嗎？', a: '一、二、三、四、五。可以一邊數一邊伸出手指。' },
      medium: { q: '一共八個，小熊有五個，那小魚有幾個？', a: '三個。五再三個就是八。' },
      big: { q: '點點一家有四個人，要分得一樣多，每個人可以吃幾個？如果再買一包一樣的呢？', a: '每個人兩個。再買一包就有十六個，每個人可以吃四個。' },
    },
  },
  {
    id: 'red-envelope',
    title: '包紅包',
    place: '過年',
    cast: 'frog',
    strands: ['E', 'D'],
    text: '過年了！小青蛙把撲滿裡的零錢倒出來，想包一個紅包送給弟弟。他數一數，有四個十元硬幣和六個一元硬幣。',
    questions: {
      small: { q: '十元硬幣有幾個？', a: '四個。' },
      medium: { q: '一元硬幣比十元硬幣多幾個？', a: '多兩個。六比四多二。' },
      big: { q: '小青蛙的零錢一共是多少錢？如果他把一半包給弟弟，要怎麼包？', a: '四十六元。一半是二十三元，可以包兩個十元和三個一元。' },
    },
  },
  {
    id: 'convenience-store',
    title: '便利商店的早餐',
    place: '便利商店',
    cast: 'magpie',
    strands: ['D', 'E', 'F'],
    text: '一大早，藍鵲查查飛進便利商店買早餐。一顆茶葉蛋十元，一瓶豆漿二十元。查查拿了一顆茶葉蛋和一瓶豆漿，排隊去結帳。',
    questions: {
      small: { q: '查查買了幾樣東西？', a: '兩樣：一顆茶葉蛋和一瓶豆漿。' },
      medium: { q: '茶葉蛋十元，豆漿二十元，一共要付多少錢？', a: '三十元。' },
      big: { q: '查查拿出一個五十元硬幣，店員要找他多少錢？如果都用十元硬幣找，會有幾個？', a: '找二十元，是兩個十元硬幣。' },
    },
  },
  {
    id: 'typhoon-boots',
    title: '颱風天的雨鞋',
    place: '颱風天',
    cast: 'frog',
    strands: ['A', 'D'],
    text: '颱風來了，大家都待在家裡。小青蛙把門口的雨鞋排好：爸爸、媽媽、哥哥和小青蛙，每個人都有一雙雨鞋。外面的風呼呼地吹。',
    questions: {
      small: { q: '一雙雨鞋有幾隻？', a: '兩隻。' },
      medium: { q: '四個人的雨鞋，一共有幾隻？', a: '八隻。可以兩個兩個數：二、四、六、八。' },
      big: { q: '哥哥的一隻雨鞋被風吹到陽台上了。門口還剩幾隻？可以湊成幾雙？', a: '還剩七隻，可以湊成三雙，還有一隻沒有伴。' },
    },
  },
  {
    id: 'zoo-path',
    title: '動物園的腳印步道',
    place: '動物園',
    cast: 'bear',
    strands: ['B'],
    text: '黑熊包包去動物園找朋友。黑熊館前面有一條步道，地上畫了一格一格的腳印，從一畫到二十。包包慢慢走，站在第六格。',
    questions: {
      small: { q: '包包往前走一格，會到第幾格？', a: '第七格。六的後面是七。' },
      medium: { q: '包包想走到第十格，還要走幾格？', a: '四格：七、八、九、十。' },
      big: { q: '包包從第六格開始，每次跳三格，會跳到哪些數？會剛好跳到第二十格嗎？', a: '九、十二、十五、十八。再跳一次是二十一，超過了，所以剛好跳不到二十。' },
    },
  },
  {
    id: 'moon-festival',
    title: '中秋節烤肉',
    place: '中秋節',
    cast: 'pangolin',
    strands: ['G'],
    text: '中秋節晚上，穿山甲排排和家人在頂樓烤肉。排排最喜歡排東西了，他在烤肉架上排了一排：香腸、玉米、香腸、玉米、香腸……月亮又大又圓。',
    questions: {
      small: { q: '香腸的後面是什麼？', a: '玉米。' },
      medium: { q: '照這樣排下去，第六個是什麼？', a: '玉米。香腸、玉米一直重複，第二、第四、第六個都是玉米。' },
      big: { q: '烤肉架上一共排了十個，香腸和玉米各有幾個？如果改成香腸、香腸、玉米這樣排，十個裡面有幾根玉米？', a: '香腸五根、玉米五根。改成香腸、香腸、玉米，玉米在第三、第六、第九個，一共三根。' },
    },
  },
  {
    id: 'garbage-truck',
    title: '垃圾車來了',
    place: '巷口',
    cast: 'magpie',
    strands: ['B', 'G'],
    text: '傍晚，垃圾車的音樂響了！藍鵲查查提著垃圾，飛到巷口排隊。查查排在第三個，他回頭一看，後面還有四個人。',
    questions: {
      small: { q: '查查排第三個，他的前面有幾個人？', a: '兩個人。' },
      medium: { q: '排隊的一共有幾個人？', a: '七個人：前面兩個，查查一個，後面四個。' },
      big: { q: '如果從最後面往前數，查查排第幾個？', a: '第五個。他後面有四個人，再加上他自己。' },
    },
  },
  {
    id: 'seashells',
    title: '海邊的貝殼',
    place: '海邊',
    cast: 'leopardCat',
    strands: ['C', 'G'],
    text: '石虎點點去海邊撿貝殼。他撿了白色的貝殼六個，粉紅色的貝殼四個，都放進一個小桶子裡。海浪一下一下地拍上沙灘。',
    questions: {
      small: { q: '粉紅色的貝殼有幾個？用手指比比看。', a: '四個。' },
      medium: { q: '小桶子裡一共有幾個貝殼？', a: '十個。六和四合起來剛好是十。' },
      big: { q: '點點想排一個規律：白、白、粉紅，白、白、粉紅……要用完四個粉紅色的貝殼，白色的夠不夠？', a: '不夠，還差兩個。四個粉紅色要配八個白色，點點只有六個。' },
    },
  },
  {
    id: 'egg-pancake',
    title: '早餐店的蛋餅',
    place: '早餐店',
    cast: 'frog',
    strands: ['C', 'D'],
    text: '早餐店的阿姨煎好一份蛋餅，切成六塊。小青蛙和弟弟坐在一起，聞起來好香。',
    questions: {
      small: { q: '一份蛋餅切成幾塊？', a: '六塊。' },
      medium: { q: '小青蛙和弟弟要吃得一樣多，每個人吃幾塊？', a: '三塊。三和三合起來是六。' },
      big: { q: '阿姨又煎了一份，也切成六塊。現在一共有幾塊？如果媽媽也一起吃，三個人一樣多，每人吃幾塊？', a: '十二塊。三個人分，每個人四塊。' },
    },
  },
  {
    id: 'shoe-train',
    title: '鞋子接龍',
    place: '小鞋店',
    cast: 'frog',
    strands: ['C', 'B'],
    text: '小青蛙的小鞋店裡，三號鞋和二號鞋在玩接龍。兩雙鞋頭接尾排好，旁邊放一雙五號鞋。咦——剛好一樣長！',
    questions: {
      small: { q: '三號鞋有三步長，二號鞋有兩步長。哪一雙比較長？', a: '三號鞋。' },
      medium: { q: '還有哪兩雙鞋接起來，也和五號鞋一樣長？', a: '一號鞋和四號鞋。' },
      big: { q: '用三雙號碼都不一樣的鞋，接出和十號鞋一樣長。一共有幾種接法？', a: '四種：一、二、七；一、三、六；一、四、五；二、三、五。' },
    },
  },
  {
    id: 'elevator',
    title: '百貨公司的電梯',
    place: '百貨公司',
    cast: 'magpie',
    strands: ['B', 'D'],
    text: '藍鵲查查和媽媽去百貨公司。電梯裡的按鈕從一排到十二。查查搶著按，在一樓按下了五樓。',
    questions: {
      small: { q: '查查要去幾樓？', a: '五樓。' },
      medium: { q: '從一樓到五樓，電梯往上走了幾層？', a: '四層。' },
      big: { q: '買完東西，他們要去十二樓吃飯，再下到三樓看書。從五樓到十二樓往上幾層？從十二樓到三樓往下幾層？', a: '往上七層，往下九層。' },
    },
  },
  {
    id: 'slide',
    title: '溜滑梯排隊',
    place: '公園',
    cast: 'pangolin',
    strands: ['D', 'B'],
    text: '公園的溜滑梯前面排了一排小朋友。穿山甲排排有點緊張，他站在最後面，慢慢地深呼吸。他的前面有五個人。',
    questions: {
      small: { q: '排排的前面有五個人。你可以拍五下手嗎？', a: '拍、拍、拍、拍、拍，五下。' },
      medium: { q: '已經有兩個人溜下去了，排排的前面還有幾個人？', a: '三個人。' },
      big: { q: '溜滑梯的樓梯有八階。排排每次爬兩階，要爬幾次才到上面？如果每次爬三階呢？', a: '每次兩階要爬四次。每次三階要爬三次：三、六，最後一次只要爬兩階。' },
    },
  },
  {
    id: 'fireflies',
    title: '池塘邊的螢火蟲',
    place: '池塘邊',
    cast: 'leopardCat',
    strands: ['A', 'B', 'C'],
    text: '晚上，石虎點點到池塘邊看螢火蟲。左邊的草叢裡亮了四隻，右邊的樹上亮了五隻。點點說：「我要再看一次，才不會看錯。」',
    questions: {
      small: { q: '左邊亮了幾隻？用手指比比看。', a: '四隻。' },
      medium: { q: '哪一邊的螢火蟲比較多？多幾隻？', a: '右邊，多一隻。' },
      big: { q: '一共亮了幾隻？如果又飛來六隻，一共有幾隻？', a: '九隻。再飛來六隻是十五隻：先拿一隻湊成十，剩下五隻，十和五是十五。' },
    },
  },
  {
    id: 'oranges',
    title: '菜市場的橘子',
    place: '菜市場',
    cast: 'frog',
    strands: ['E', 'D'],
    text: '小青蛙陪阿嬤去菜市場。賣水果的阿伯說：「橘子一袋十顆！」阿嬤買了三袋，又另外挑了兩顆特別大的。',
    questions: {
      small: { q: '阿嬤另外挑了幾顆特別大的橘子？', a: '兩顆。' },
      medium: { q: '三袋橘子，一袋十顆，一共是幾顆？', a: '三十顆。十、二十、三十。' },
      big: { q: '阿嬤一共買了幾顆橘子？回家以後送給五家鄰居，每家兩顆，還剩幾顆？', a: '三十二顆。送掉十顆，還剩二十二顆。' },
    },
  },
  {
    id: 'xiaolongbao',
    title: '一籠小籠包',
    place: '小吃店',
    cast: 'pangolin',
    strands: ['C', 'E'],
    text: '穿山甲排排去吃小籠包。蒸籠打開，十個小籠包排得整整齊齊：兩排，一排五個。排排看了好開心，先吹一吹，吃了三個。',
    questions: {
      small: { q: '一排有幾個小籠包？', a: '五個。' },
      medium: { q: '排排吃了三個，蒸籠裡還剩幾個？', a: '七個。十個拿走三個。' },
      big: { q: '排排又點了兩籠。現在桌上一共有幾個小籠包？別忘了第一籠剩下的。', a: '二十七個：剩下的七個，加上兩籠二十個。' },
    },
  },
];

export const STORY_BY_ID: Record<string, Story> = Object.fromEntries(STORIES.map((s) => [s.id, s]));
