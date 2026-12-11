// The whole mathshoes cast in one typed list: the frog (kept as drawn) and the
// four Taiwan-native companions. Text follows docs/design/CHARACTERS.md; names
// are proposals awaiting the creative director's decision.
//
// heightRatio: full-body height relative to the frog (frog = 1), measured in
// the shared world units every full-body viewBox uses (ground at y 146, the
// viewBox bottom at y 160). The bear is the tallest.
import { createElement, type ComponentType } from 'react';
import { FrogMascot, type FrogPose } from '../branding/FrogMascot';
import { BlueMagpie, MAGPIE_BODY_BOX } from './BlueMagpie';
import { BEAR_BODY_BOX, FormosanBear } from './FormosanBear';
import { LEOPARD_CAT_BODY_BOX, LeopardCat } from './LeopardCat';
import { PANGOLIN_BODY_BOX, Pangolin } from './Pangolin';
import type { CharacterPose, CharacterProps } from './types';

export type CastId = 'frog' | 'leopardCat' | 'bear' | 'pangolin' | 'magpie';

export interface CastMember {
  id: CastId;
  /** given name, e.g. 點點 (the frog is 小青蛙 for now) */
  name: string;
  /** species, e.g. 石虎 */
  species: string;
  /** the thinking mantra (口訣) the character carries */
  mantra: string;
  personality: string;
  /** growth point (成長點): what the character models for children */
  growth: string;
  /** home ground (主場) */
  home: string;
  /** full-body height relative to the frog (frog = 1) */
  heightRatio: number;
  /** full-body viewBox [x, y, width, height]; all share the same world units */
  bodyBox: readonly [number, number, number, number];
  /** poses the character draws itself (others fall back to the nearest one) */
  poses: CharacterPose[];
  Component: ComponentType<CharacterProps>;
}

const FROG_POSE: Record<CharacterPose, FrogPose> = {
  stand: 'stand',
  wave: 'wave',
  jump: 'jump',
  point: 'wave', // the frog has no pointing arm yet
  sit: 'stand', // nor a sitting body
};

/** FrogMascot behind the shared character API */
export function FrogCharacter({ pose, ...rest }: CharacterProps) {
  return createElement(FrogMascot, { ...rest, pose: pose ? FROG_POSE[pose] : undefined });
}

// frog: head top at y 7.5, feet at y 146 → 138.5 world units tall
const FROG_HEIGHT = 138.5;
const ratio = (top: number) => Math.round(((146 - top) / FROG_HEIGHT) * 100) / 100;

export const CAST_MEMBERS: CastMember[] = [
  {
    id: 'frog',
    name: '小青蛙',
    species: '青蛙',
    mantra: '一步一步來',
    personality: '穩定、好奇、陪伴，會把想法說出來',
    growth: '不是什麼都知道；卡住時會說「我們一起想」',
    home: '數鞋步道（數線）',
    heightRatio: 1,
    bodyBox: [0, -8, 200, 168],
    poses: ['stand', 'wave', 'jump'],
    Component: FrogCharacter,
  },
  {
    id: 'leopardCat',
    name: '點點',
    species: '石虎',
    mantra: '一眼看出來',
    personality: '動作快、眼睛利、好奇',
    growth: '太快說答案時，學會「再看一次」',
    home: '螢火蟲夜空（速認、十格板）',
    heightRatio: ratio(-1),
    bodyBox: LEOPARD_CAT_BODY_BOX,
    poses: ['stand', 'wave', 'jump', 'point', 'sit'],
    Component: LeopardCat,
  },
  {
    id: 'bear',
    name: '包包',
    species: '台灣黑熊',
    mantra: '十個一包',
    personality: '慢慢來、溫柔、力氣大、愛整理',
    growth: '東西亂了會緊張，學會「拆開來看看」',
    home: '熊熊倉庫（合成分解、十進位）',
    heightRatio: ratio(-52),
    bodyBox: BEAR_BODY_BOX,
    poses: ['stand', 'wave', 'jump', 'point', 'sit'],
    Component: FormosanBear,
  },
  {
    id: 'pangolin',
    name: '排排',
    species: '穿山甲',
    mantra: '找找規律',
    personality: '害羞、細心、喜歡一樣的事情重複',
    growth: '緊張時會捲成球；深呼吸後再打開',
    home: '規律花園（規律、排序、空間）',
    heightRatio: ratio(-3),
    bodyBox: PANGOLIN_BODY_BOX,
    poses: ['stand', 'wave', 'jump', 'point', 'sit'],
    Component: Pangolin,
  },
  {
    id: 'magpie',
    name: '查查',
    species: '台灣藍鵲',
    mantra: '哪裡出錯了',
    personality: '愛說話、愛冒險、常常衝第一',
    growth: '太急會排錯順序，學會「照順序檢查」',
    home: '小鎮（生活情境、順序）',
    heightRatio: ratio(11),
    bodyBox: MAGPIE_BODY_BOX,
    poses: ['stand', 'wave', 'jump', 'point', 'sit'],
    Component: BlueMagpie,
  },
];

export const CAST_BY_ID = Object.fromEntries(CAST_MEMBERS.map((c) => [c.id, c])) as Record<CastId, CastMember>;
