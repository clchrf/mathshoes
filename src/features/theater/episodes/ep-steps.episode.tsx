// 第一季 1 · 一步一步來 (排序 G1). 小青蛙 puts on new shoes and 查查 helps —
// a little too fast. Then they plant a flower by the pond: 查查 waters first,
// gets stuck, breathes, and they go one step at a time.
// Mantra: 一步一步來. Home: say the order of socks and shoes tomorrow morning.
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { OptionArt, Pot, SeedBag, Sock, WateringCan } from '../stage/props';
import { NEUTRAL } from '../../../design/palette';
import type { Episode, FrameCtx } from '../types';

const sockFirst = (c: FrameCtx) => c.picks['p-sock'] !== 'shoe';

const FROG_X = 240;
const FROG_S = 1.25;

/**
 * Socks pulled OVER the frog's sneakers (the silly order). Drawn in the frog's
 * own units on top of the full-body frog: its shoes stand 4.5 units below the
 * stage floor, heels 4 units either side of the feet centre, toes outward.
 */
function SocksOverShoes({ x, s }: { x: number; s: number }) {
  const sock = (
    <g>
      <path
        d="M-1 -42H27V-24C34 -21 47 -18 48 -7C48.5 0 45 1.5 40 1.5H1C-2 1.5 -3 -1 -3 -5Z"
        fill={NEUTRAL.surface}
        stroke={NEUTRAL.grid}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <path d="M-1 -37H27M-1 -32H27" stroke={NEUTRAL.grid} strokeWidth={2} />
    </g>
  );
  return (
    <g data-part="socks-over-shoes">
      <g transform={`translate(${x + 4 * s} ${FLOOR + 4.5 * s}) scale(${s})`}>{sock}</g>
      <g transform={`translate(${x - 4 * s} ${FLOOR + 4.5 * s}) scale(${-s} ${s})`}>{sock}</g>
    </g>
  );
}

/** The frog in the middle; barefoot with the sock and shoe waiting either side, or dressed. */
function Dressing({ order }: { order: 'none' | 'right' | 'silly' }) {
  if (order === 'none')
    return (
      <g data-dress="none">
        <Sock x={88} y={FLOOR} k={1.45} />
        <Actor who="frog" x={FROG_X} s={FROG_S} mood="thinking" />
        <Shoe x={392} y={FLOOR} w={104} />
      </g>
    );
  return (
    <g data-dress={order}>
      <Actor who="frog" x={FROG_X} s={FROG_S} shoes mood={order === 'right' ? 'happy' : 'thinking'} />
      {order === 'silly' && <SocksOverShoes x={FROG_X} s={FROG_S} />}
    </g>
  );
}

function Garden({ seed = false, wet = false, plant = 'none', bag = true }: { seed?: boolean; wet?: boolean; plant?: 'none' | 'sprout' | 'flower'; bag?: boolean }) {
  return (
    <g>
      <Pot x={256} y={FLOOR + 8} k={1.35} seed={seed} wet={wet} plant={plant} />
      {bag && <SeedBag x={346} y={FLOOR + 8} k={1.3} />}
      <WateringCan x={420} y={FLOOR + 8} k={1.2} />
    </g>
  );
}

export const episode: Episode = {
  id: 'ep-steps',
  title: '一步一步來',
  mantra: '一步一步來',
  home: '明天早上穿鞋子的時候，說給家人聽：先穿什麼，再穿什麼？',
  frames: [
    {
      id: 'hello',
      set: 'shop',
      speaker: 'frog',
      caption: '早安！今天我要穿新鞋子，和查查去池塘邊散步。',
      scene: () => (
        <>
          <Actor who="frog" x={170} pose="wave" s={1} />
          <Actor who="magpie" x={340} s={0.86} flip />
        </>
      ),
    },
    {
      id: 'hurry',
      set: 'shop',
      speaker: 'magpie',
      caption: '我來幫忙！快、快、快！',
      scene: () => (
        <>
          <Actor who="frog" x={120} s={1} mood="thinking" />
          <Sock x={236} y={FLOOR} k={1.1} />
          <Shoe x={300} y={FLOOR} w={70} />
          <Actor who="magpie" x={400} s={0.86} pose="jump" mood="happy" flip />
        </>
      ),
    },
    {
      id: 'p-sock',
      set: 'shop',
      speaker: 'frog',
      caption: '想想看：要先穿襪子，還是先穿鞋子？',
      scene: () => <Dressing order="none" />,
      pause: {
        id: 'p-sock',
        question: '要先穿襪子，還是先穿鞋子？',
        options: [
          {
            value: 'sock',
            label: '先穿襪子',
            art: (
              <OptionArt label="sock">
                <Sock x={40} y={60} k={0.85} />
              </OptionArt>
            ),
          },
          {
            value: 'shoe',
            label: '先穿鞋子',
            art: (
              <OptionArt label="shoe">
                <Shoe x={40} y={50} w={64} />
              </OptionArt>
            ),
          },
        ],
        fits: 'sock',
        skills: ['G1'],
      },
    },
    {
      id: 'your-way',
      set: 'shop',
      speaker: (c) => (sockFirst(c) ? 'frog' : 'magpie'),
      caption: (c) => (sockFirst(c) ? '先穿襪子，再穿鞋子。襪子在裡面，鞋子在外面，剛剛好！' : '先穿鞋子，再穿襪子……襪子套在鞋子外面了！'),
      scene: (c) => <Dressing order={sockFirst(c) ? 'right' : 'silly'} />,
    },
    {
      id: 'other-way',
      set: 'shop',
      speaker: (c) => (sockFirst(c) ? 'magpie' : 'frog'),
      caption: (c) => (sockFirst(c) ? '如果先穿鞋子呢？襪子就套在鞋子外面了，好好笑！' : '換一個順序：先穿襪子，再穿鞋子。這樣就穿好了！'),
      scene: (c) => <Dressing order={sockFirst(c) ? 'silly' : 'right'} />,
    },
    {
      id: 'mantra',
      set: 'shop',
      speaker: 'frog',
      caption: '先穿襪子，再穿鞋子。一步一步來！',
      beats: ['mantra'],
      scene: () => (
        <>
          <Actor who="frog" x={190} s={1.04} shoes mood="happy" pose="wave" />
          <Actor who="magpie" x={350} s={0.86} mood="happy" flip />
        </>
      ),
    },
    {
      id: 'pond',
      set: 'garden',
      speaker: 'magpie',
      caption: '到池塘邊了！我們來種一朵花。',
      scene: () => (
        <>
          <Actor who="magpie" x={120} s={0.86} pose="wave" />
          <Garden />
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'garden',
      speaker: 'magpie',
      caption: '我一直澆水……咦？種子還在袋子裡！',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="magpie" x={110} s={0.86} mood="stuck" />
          <Pot x={256} y={FLOOR + 8} k={1.35} wet />
          <SeedBag x={346} y={FLOOR + 8} k={1.3} />
          <WateringCan x={312} y={FLOOR - 44} k={1.2} pour toward="left" />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'garden',
      speaker: 'frog',
      caption: '卡住了沒關係。我們先深呼吸，再一步一步來。',
      beats: ['breathe'],
      scene: () => (
        <>
          <Actor who="magpie" x={130} s={0.86} mood="breathe" />
          <Actor who="frog" x={350} s={1} shoes mood="breathe" flip />
        </>
      ),
    },
    {
      id: 'p-first',
      set: 'garden',
      speaker: 'frog',
      caption: '想想看：種花的第一步，要做什麼？',
      scene: () => (
        <>
          <Actor who="magpie" x={110} s={0.86} mood="thinking" />
          <Garden />
        </>
      ),
      pause: {
        id: 'p-first',
        question: '種花的第一步，要做什麼？',
        options: [
          {
            value: 'seed',
            label: '放種子',
            art: (
              <OptionArt label="seed">
                <SeedBag x={40} y={60} k={1.1} />
              </OptionArt>
            ),
          },
          {
            value: 'water',
            label: '澆水',
            art: (
              <OptionArt label="water">
                <WateringCan x={36} y={60} k={1} />
              </OptionArt>
            ),
          },
          {
            value: 'wait',
            label: '等花長大',
            art: (
              <OptionArt label="wait">
                <Pot x={40} y={62} k={0.5} plant="flower" />
              </OptionArt>
            ),
          },
        ],
        fits: 'seed',
        skills: ['G1'],
      },
    },
    {
      id: 'first-step',
      set: 'garden',
      speaker: 'magpie',
      caption: (c) =>
        c.picks['p-first'] === 'water'
          ? '又先澆水，土濕濕的，種子還在袋子裡。先把種子放進土裡吧！'
          : c.picks['p-first'] === 'wait'
            ? '等了好久，土裡什麼都沒有長出來。先把種子放進土裡吧！'
            : '第一步，把種子放進土裡。',
      scene: (c) =>
        c.picks['p-first'] === 'water' ? (
          <>
            <Actor who="magpie" x={110} s={0.86} mood="thinking" />
            <Garden wet />
          </>
        ) : c.picks['p-first'] === 'wait' ? (
          <>
            <Actor who="magpie" x={110} s={0.86} pose="sit" mood="thinking" />
            <Garden />
          </>
        ) : (
          <>
            <Actor who="magpie" x={110} s={0.86} mood="happy" />
            <Garden seed bag={false} />
          </>
        ),
    },
    {
      id: 'p-next',
      set: 'garden',
      speaker: 'frog',
      caption: '種子放進土裡了。想想看：接下來要做什麼？',
      scene: () => (
        <>
          <Actor who="magpie" x={110} s={0.86} mood="thinking" />
          <Garden seed bag={false} />
        </>
      ),
      pause: {
        id: 'p-next',
        question: '種子放好了，接下來要做什麼？',
        options: [
          {
            value: 'water',
            label: '澆水',
            art: (
              <OptionArt label="water">
                <WateringCan x={36} y={60} k={1} />
              </OptionArt>
            ),
          },
          {
            value: 'wait',
            label: '等花長大',
            art: (
              <OptionArt label="wait">
                <Pot x={40} y={62} k={0.5} plant="flower" />
              </OptionArt>
            ),
          },
        ],
        fits: 'water',
        skills: ['G1'],
      },
    },
    {
      id: 'bloom',
      set: 'garden',
      speaker: 'magpie',
      caption: (c) =>
        c.picks['p-next'] === 'wait'
          ? '沒有水，種子長不大。我們澆了水，過了幾天……花長出來了！'
          : '澆了水，過了幾天……花長出來了！先放種子，再澆水，最後等花長大。',
      scene: () => (
        <>
          <Actor who="magpie" x={120} s={0.86} mood="happy" pose="jump" />
          <Pot x={250} y={FLOOR + 8} k={1.4} plant="flower" />
          <Actor who="frog" x={390} s={1} shoes mood="happy" flip />
        </>
      ),
    },
    {
      id: 'home',
      set: 'shop',
      speaker: 'frog',
      caption: '明天早上穿鞋子的時候，說給家人聽：先穿什麼，再穿什麼？',
      beats: ['home'],
      scene: () => (
        <>
          <Actor who="frog" x={180} s={1.04} shoes pose="wave" mood="happy" />
          <Sock x={310} y={FLOOR} k={1.1} />
          <Shoe x={384} y={FLOOR} w={70} />
        </>
      ),
    },
  ],
};
