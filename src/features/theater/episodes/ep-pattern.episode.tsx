// 第一季 2 · 找找規律 (重複的規律 G2). 排排 threads beads on a new shoelace:
// round, square, round, square… The lace slips, the beads roll away, 排排
// curls into a ball, breathes, opens again, and finds the part that repeats.
// Mantra: 找找規律. Home: look for something that repeats at home.
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { BeadLace, OptionArt, Bead, ScaleRows } from '../stage/props';
import type { Episode, FrameCtx } from '../types';

type B = 'round' | 'square';
const R: B = 'round';
const S: B = 'square';
const AB: B[] = [R, S, R, S, R];
const ABB: B[] = [R, S, S, R, S, S, R, S];

const beadOptions = [
  {
    value: 'round',
    label: '圓的',
    art: (
      <OptionArt label="round">
        <Bead x={40} y={32} kind="round" k={1.5} />
      </OptionArt>
    ),
  },
  {
    value: 'square',
    label: '方的',
    art: (
      <OptionArt label="square">
        <Bead x={40} y={32} kind="square" k={1.5} />
      </OptionArt>
    ),
  },
];

/** The lace across the middle of the stage, beads from the left. */
function Lace({ beads, missing = false, y = 150 }: { beads: B[]; missing?: boolean; y?: number }) {
  const n = beads.length + (missing ? 1 : 0);
  const gap = n > 7 ? 44 : 52;
  const x = 240 - ((n - 1) * gap) / 2;
  return <BeadLace x={x} y={y} beads={beads} gap={gap} missing={missing} k={n > 7 ? 1.4 : 1.6} />;
}

const pickAB = (c: FrameCtx) => (c.picks['p-ab'] === 'round' ? R : S);
const pickABB = (c: FrameCtx) => (c.picks['p-abb'] === 'round' ? R : S);

export const episode: Episode = {
  id: 'ep-pattern',
  title: '找找規律',
  mantra: '找找規律',
  home: '找一找：家裡有沒有一再重複的東西？像是地磚、衣服的條紋。說給家人聽。',
  frames: [
    {
      id: 'hello',
      set: 'shop',
      speaker: 'pangolin',
      caption: '我是排排。我喜歡一樣的事情，一再重複。',
      scene: () => (
        <>
          <Actor who="pangolin" x={200} s={1.05} pose="wave" />
          <Actor who="frog" x={380} s={0.9} flip />
        </>
      ),
    },
    {
      id: 'lace',
      set: 'shop',
      speaker: 'frog',
      caption: '排排在幫新鞋子串鞋帶珠珠：圓的、方的、圓的、方的、圓的……',
      scene: () => (
        <>
          <Lace beads={AB} y={140} />
          <Shoe x={240} y={FLOOR} w={120} />
          <Actor who="pangolin" x={90} s={0.8} mood="thinking" />
        </>
      ),
    },
    {
      id: 'p-ab',
      set: 'shop',
      speaker: 'pangolin',
      caption: '想想看：接下來要串哪一顆珠珠？',
      scene: () => (
        <>
          <Lace beads={AB} missing y={150} />
          <Actor who="pangolin" x={90} s={0.8} mood="thinking" />
        </>
      ),
      pause: { id: 'p-ab', question: '圓的、方的、圓的、方的、圓的，接下來是哪一顆？', options: beadOptions, fits: 'square', skills: ['G2'] },
    },
    {
      id: 'ab-yours',
      set: 'shop',
      speaker: 'pangolin',
      caption: (c) =>
        pickAB(c) === S ? '圓、方、圓、方、圓、方。念起來一樣，一再重複！' : '圓、方、圓、方、圓、圓……咦？念起來不一樣了。',
      scene: (c) => (
        <>
          <Lace beads={[...AB, pickAB(c)]} y={150} />
          <Actor who="pangolin" x={90} s={0.8} mood={pickAB(c) === S ? 'happy' : 'thinking'} />
        </>
      ),
    },
    {
      id: 'ab-other',
      set: 'shop',
      speaker: 'frog',
      caption: (c) =>
        pickAB(c) === S ? '如果串圓的呢？圓、圓，兩顆圓的黏在一起，規律就斷掉了。' : '換方的試試：圓、方、圓、方、圓、方。一再重複，對上了！',
      scene: (c) => (
        <>
          <Lace beads={[...AB, pickAB(c) === S ? R : S]} y={150} />
          <Actor who="frog" x={400} s={0.86} flip mood={pickAB(c) === S ? 'thinking' : 'happy'} />
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'shop',
      speaker: 'pangolin',
      caption: '哎呀！鞋帶滑掉了，珠珠滾得到處都是……我緊張得捲成一顆球了。',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="pangolin" x={240} s={1} curled mood="stuck" />
          <Bead x={90} y={FLOOR + 20} kind="round" k={1.1} />
          <Bead x={140} y={FLOOR + 34} kind="square" k={1.1} />
          <Bead x={360} y={FLOOR + 22} kind="square" k={1.1} />
          <Bead x={410} y={FLOOR + 36} kind="round" k={1.1} />
          <Bead x={320} y={FLOOR + 40} kind="round" k={1.1} />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'shop',
      speaker: 'frog',
      caption: '沒關係，排排。我們一起慢慢吸氣，慢慢吐氣。',
      beats: ['breathe'],
      scene: () => (
        <>
          <Actor who="pangolin" x={200} s={1} curled mood="breathe" />
          <Actor who="frog" x={380} s={0.9} flip mood="breathe" />
        </>
      ),
    },
    {
      id: 'open',
      set: 'shop',
      speaker: 'pangolin',
      caption: '我打開了！再串一次。我們找找規律：看看哪一段一直重複？',
      beats: ['mantra'],
      scene: () => (
        <>
          <Lace beads={ABB} y={140} />
          <Actor who="pangolin" x={110} s={0.8} pose="point" />
        </>
      ),
    },
    {
      id: 'p-abb',
      set: 'shop',
      speaker: 'pangolin',
      caption: '圓、方、方，圓、方、方，圓、方……想想看：接下來是哪一顆？',
      scene: () => (
        <>
          <Lace beads={ABB} missing y={150} />
          <Actor who="pangolin" x={70} s={0.7} mood="thinking" />
        </>
      ),
      pause: { id: 'p-abb', question: '圓、方、方，圓、方、方，圓、方，接下來是哪一顆？', options: beadOptions, fits: 'square', skills: ['G2'] },
    },
    {
      id: 'abb-result',
      set: 'shop',
      speaker: 'pangolin',
      caption: (c) =>
        pickABB(c) === S
          ? '圓、方、方，一直重複。重複的那一段是「圓、方、方」！'
          : '圓、方、圓……這一段變短了。重複的那一段是「圓、方、方」，所以要串方的。',
      scene: (c) => (
        <>
          <Lace beads={[...ABB, pickABB(c)]} y={130} />
          {pickABB(c) === R && <Lace beads={[...ABB, S]} y={200} />}
          <Actor who="pangolin" x={70} s={0.7} mood="happy" />
        </>
      ),
    },
    {
      id: 'p-scales',
      set: 'shop',
      speaker: 'frog',
      caption: '排排身上也有規律！鱗片一排淺、一排深。想想看：下一排是什麼？',
      scene: () => (
        <>
          <g transform="translate(250 104) scale(1.15) translate(-51 0)">
            <ScaleRows x={0} y={0} rows={['light', 'dark', 'light', 'dark', 'light', 'dark']} hide />
          </g>
          <Actor who="pangolin" x={90} s={0.72} pose="point" />
          <Actor who="frog" x={420} s={0.72} flip mood="thinking" />
        </>
      ),
      pause: {
        id: 'p-scales',
        question: '淺、深、淺、深、淺，下一排是淺的還是深的？',
        options: [
          {
            value: 'light',
            label: '淺的',
            art: (
              <OptionArt label="light">
                <g transform="translate(14 22) scale(0.5)">
                  <ScaleRows x={14} y={20} rows={['light', 'light']} />
                </g>
              </OptionArt>
            ),
          },
          {
            value: 'dark',
            label: '深的',
            art: (
              <OptionArt label="dark">
                <g transform="translate(14 22) scale(0.5)">
                  <ScaleRows x={14} y={20} rows={['dark', 'dark']} />
                </g>
              </OptionArt>
            ),
          },
        ],
        fits: 'dark',
        skills: ['G2'],
      },
    },
    {
      id: 'scales-result',
      set: 'shop',
      speaker: 'pangolin',
      caption: (c) =>
        c.picks['p-scales'] === 'light'
          ? '淺、淺？兩排淺的連在一起，不像我。淺、深、淺、深，下一排是深的！'
          : '淺、深、淺、深、淺、深。就算我捲成一顆球，規律也不會變！',
      scene: () => (
        <>
          <g transform="translate(250 104) scale(1.15) translate(-51 0)">
            <ScaleRows x={0} y={0} rows={['light', 'dark', 'light', 'dark', 'light', 'dark']} />
          </g>
          <Actor who="pangolin" x={90} s={0.72} mood="happy" />
          <Actor who="frog" x={420} s={0.72} flip mood="happy" />
        </>
      ),
    },
    {
      id: 'home',
      set: 'shop',
      speaker: 'pangolin',
      caption: '找一找：家裡有沒有一再重複的東西？像是地磚、衣服的條紋。',
      beats: ['home'],
      scene: () => (
        <>
          <Lace beads={[R, S, R, S, R, S]} y={120} />
          <Actor who="pangolin" x={170} s={1} pose="wave" mood="happy" />
          <Shoe x={350} y={FLOOR} w={100} />
        </>
      ),
    },
  ],
};
