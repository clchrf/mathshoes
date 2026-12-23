// Playground games as data: the page renders the index and /play/:gameId
// from this list. Order = order on the index page.
// Each game's component is its own file, downloaded the first time the game
// is opened (PlaygroundPage wraps it in <Suspense>).
import type { ComponentType } from 'react';
import { lazyDefault } from '../../../app/lazyPage';

const FrogJumpGame = lazyDefault(() => import('./FrogJumpGame'));
const AppleBoxGame = lazyDefault(() => import('./AppleBoxGame'));
const ShopGame = lazyDefault(() => import('./ShopGame'));
const FairShareGame = lazyDefault(() => import('./FairShareGame'));
const MakeTenGame = lazyDefault(() => import('./MakeTenGame'));
const SpaceMission = lazyDefault(() => import('../../space/SpaceMission'));
const FossilDig = lazyDefault(() => import('../../fossil/FossilDig'));

export interface GameDef {
  id: string;
  title: string;
  /** one-sentence math purpose (shown on the tile and the game page) */
  purpose: string;
  /** short tag on the index tile */
  tag: string;
  Component: ComponentType;
}

export const GAMES: GameDef[] = [
  {
    id: 'space',
    title: '太空任務',
    purpose: '幫火箭加剛好 10 格燃料，再用大引擎和小引擎飛到星球。',
    tag: '湊十、數線',
    Component: SpaceMission,
  },
  {
    id: 'fossil',
    title: '恐龍化石挖掘',
    purpose: '刷開泥土挖出骨頭，十根裝一箱，數一數一共挖到幾根，再把恐龍送到博物館。',
    tag: '數數、十和一',
    Component: FossilDig,
  },
  {
    id: 'frogjump',
    title: '青蛙跳格子',
    purpose: '用跳 1、跳 2、跳 5 和往回跳，剛好跳到荷葉上，跳法會寫成算式。',
    tag: '數線加減',
    Component: FrogJumpGame,
  },
  {
    id: 'applebox',
    title: '蘋果裝箱',
    purpose: '十顆裝一箱，看出一個數是幾個十和幾個一。',
    tag: '十和一',
    Component: AppleBoxGame,
  },
  {
    id: 'shop',
    title: '小小商店',
    purpose: '用十元和一元剛好付錢，練習用十和一組成一個數。',
    tag: '十和一',
    Component: ShopGame,
  },
  {
    id: 'fairshare',
    title: '公平分配',
    purpose: '把餅乾公平分給青蛙，每隻一樣多，分不完的就是剩下的。',
    tag: '平分',
    Component: FairShareGame,
  },
  {
    id: 'maketen',
    title: '數字拼圖',
    purpose: '找出兩張合起來剛好是 10 的數字卡。',
    tag: '湊十',
    Component: MakeTenGame,
  },
];
