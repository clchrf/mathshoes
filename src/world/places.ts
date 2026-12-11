// The child's world (docs/design/BLUEPRINT.md §5): five places around the
// pond plus the frog's shoe shop, which holds 小劇場. Each place has ONE host
// character (single focus, ART_DIRECTION §1). Pure data, no React.
import type { CastId } from '../components/characters/cast';
import type { PlaceId } from '../components/scenes/places';

export interface WorldPlace {
  id: PlaceId;
  /** visible name, through <Zh> */
  name: string;
  host: CastId;
  /** what the host says when the child arrives (read aloud; one sentence) */
  greeting: string;
  /** the host's thinking mantra (口訣) */
  mantra: string;
  /** grown-up facing: what math lives here */
  about: string;
}

export const WORLD_PLACES: WorldPlace[] = [
  {
    id: 'path',
    name: '數鞋步道',
    host: 'frog',
    greeting: '穿上數鞋，我們一步一步走！',
    mantra: '一步一步來',
    about: '數線、數到一百、往上數、在數線上估一估。',
  },
  {
    id: 'night',
    name: '螢火蟲夜空',
    host: 'leopardCat',
    greeting: '螢火蟲亮起來了，一眼看看有幾隻？',
    mantra: '一眼看出來',
    about: '一眼看出數量、五和十當好幫手、比多少。',
  },
  {
    id: 'warehouse',
    name: '熊熊倉庫',
    host: 'bear',
    greeting: '東西要整理好，十個一包！',
    mantra: '十個一包',
    about: '合起來和拆開、湊十、十個一換一個十、位值。',
  },
  {
    id: 'garden',
    name: '規律花園',
    host: 'pangolin',
    greeting: '花一排一排種，你看出規律了嗎？',
    mantra: '找找規律',
    about: '規律、排順序、分類、數量不會因為排法改變。',
  },
  {
    id: 'town',
    name: '小鎮',
    host: 'magpie',
    greeting: '小鎮裡有好多事要幫忙，我們照順序來！',
    mantra: '哪裡出錯了',
    about: '生活裡的數學：錢、上車下車、平分，還有不同的想法。',
  },
  {
    id: 'shop',
    name: '小鞋店',
    host: 'frog',
    greeting: '歡迎來到小鞋店！一起看小劇場。',
    mantra: '一步一步來',
    about: '小劇場：排順序、規律、分類、一個對一個、方位、如果……就……。',
  },
];

export const WORLD_PLACE_BY_ID = Object.fromEntries(WORLD_PLACES.map((p) => [p.id, p])) as Record<PlaceId, WorldPlace>;

/** The five places on the child's home screen, in map order (the shop is the frog's home, shown separately). */
export const HOME_PLACES: PlaceId[] = ['path', 'night', 'warehouse', 'garden', 'town'];
