// Places in 數鞋小鎮, as data. Order = order on the town street.
// Each place's component is its own file, downloaded the first time the place
// is opened (TownPage wraps it in <Suspense>).
import type { ComponentType } from 'react';
import { lazyDefault } from '../../../app/lazyPage';
import type { BuildingKind } from '../art';

const BreakfastShop = lazyDefault(() => import('./BreakfastShop'));
const ShoeCabinet = lazyDefault(() => import('./ShoeCabinet'));
const Supermarket = lazyDefault(() => import('./Supermarket'));
const BusStop = lazyDefault(() => import('./BusStop'));
const Party = lazyDefault(() => import('./Party'));
const Elevator = lazyDefault(() => import('./Elevator'));

export interface PlaceDef {
  id: string;
  title: string;
  /** one-sentence math purpose */
  purpose: string;
  tag: string;
  building: BuildingKind;
  Component: ComponentType;
}

export const PLACES: PlaceDef[] = [
  {
    id: 'breakfast',
    title: '早餐店',
    purpose: '當早餐店的小店員：收錢、算兩樣東西一共多少錢、幫客人找錢。',
    tag: '錢、加減',
    building: 'breakfast',
    Component: BreakfastShop,
  },
  {
    id: 'shoes',
    title: '鞋櫃整理',
    purpose: '把鞋子一雙一雙放進鞋櫃，兩隻兩隻數，看看有沒有一隻沒有伴。',
    tag: '兩個兩個數、單雙數',
    building: 'shoes',
    Component: ShoeCabinet,
  },
  {
    id: 'market',
    title: '超市',
    purpose: '雞蛋一盒 10 顆：用一盒一盒和一顆一顆拿出客人要的數量；比比看哪一樣比較便宜。',
    tag: '十和一、比大小',
    building: 'market',
    Component: Supermarket,
  },
  {
    id: 'bus',
    title: '公車站',
    purpose: '公車停下來，有人上車、有人下車。車上 20 個座位排成兩個十格板，數一數現在車上有幾位。',
    tag: '加入、拿走',
    building: 'bus',
    Component: BusStop,
  },
  {
    id: 'party',
    title: '生日派對',
    purpose: '幫忙把糖果一圈一圈平均分給朋友，看看會不會剩下；兩個兩個數氣球。',
    tag: '公平分配、兩個兩個數',
    building: 'party',
    Component: Party,
  },
  {
    id: 'lift',
    title: '電梯',
    purpose: '大樓的樓層是一條直直的數線：往上是加，往下是減。幫客人把電梯開到對的樓層。',
    tag: '數線、往上往下的加減',
    building: 'lift',
    Component: Elevator,
  },
];

/** Shown on the street as an empty lot; not playable yet. */
export const COMING_SOON: string[] = [];
