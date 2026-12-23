// 「剛剛你發現了：…」 at the end of a short piece in the town places and the
// older playground games (usePieces / PieceEnd). One sentence of MATH the
// rounds were about — never praise, never a count of right answers. When a
// place has two or three ways to help, the sentence follows the way the child
// chose. Kept together here so they can be read (and proofread) side by side.
import type { BreakfastLevel } from '../town/townLogic';
import type { MarketLevel } from '../town/marketLogic';
import type { PartyLevel } from '../town/partyLogic';
import type { DigLevel } from '../fossil/fossilLogic';

export const BREAKFAST_FINDING: Record<BreakfastLevel, string> = {
  one: '價錢的十位是幾，就放幾個十元；個位是幾，就放幾個一元。',
  two: '兩樣一共多少錢：先把十元合起來，再把一元合起來。',
  change: '找錢可以從價錢往上數，數到客人給的錢。',
};

export const SHOES_FINDING = '鞋子兩隻兩隻數比較快。每一隻都有伴是雙數，多一隻沒有伴是單數。';

export const MARKET_FINDING: Record<MarketLevel, string> = {
  eggs: '一盒是 10 顆：要幾個十就拿幾盒，剩下的再一顆一顆拿。',
  compare: '比價錢先看十位，十位小的比較便宜；十位一樣，再看個位。',
};

export const BUS_FINDING = '有人上車，車上就變多，是加；有人下車，車上就變少，是減。';

export const PARTY_FINDING: Record<PartyLevel, string> = {
  share: '一圈一圈發，每個人就一樣多；不夠再發一圈的，就是剩下的。',
  balloons: '每個人拿一樣多，可以兩個兩個數、五個五個數，比一個一個數快。',
};

export const LIFT_FINDING = '大樓是一條直直的數線：往上幾層就是加幾，往下幾層就是減幾。';

export const SPACE_FINDING: Record<'fuel' | 'flight', string> = {
  fuel: '油箱滿了是 10 格：還有幾格是空的，就加幾格。',
  flight: '大引擎一次飛 10，小引擎一次飛 1：先十個十個飛，再一個一個飛。',
};

export const FOSSIL_FINDING: Record<DigLevel, string> = {
  one: '化石箱是一個十格板：裝滿是 10 根，空的格子有幾格，就比 10 少幾根。',
  two: '滿滿一箱是 10 根：一箱再加幾根，就是十幾根。',
};

export const FROG_JUMP_FINDING = '往前跳是加，往回跳是減；不同的跳法，也能跳到同一片荷葉。';

export const APPLE_BOX_FINDING = '十顆裝一箱：幾箱就是幾個十，沒裝箱的就是幾個一。';

export const SHOP_FINDING = '一個十元就是 10 個一元：價錢有幾個十，就放幾個十元。';

export const FAIR_SHARE_FINDING = '一隻一片輪流分，每隻就一樣多；不夠每隻再分一片的，就是剩下的。';

export const MAKE_TEN_FINDING = '1 和 9、2 和 8、3 和 7、4 和 6、5 和 5，合起來都是 10。';
