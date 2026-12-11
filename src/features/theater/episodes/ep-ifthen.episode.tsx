// 第一季 6 · 如果就 (如果……就……). Before going to the pond the friends make
// two rules: 如果下雨，就穿雨鞋；如果出太陽，就戴帽子. The weather changes and
// 查查 gets stuck about which rule to use, breathes, and checks the weather
// first. Back at the shop, a sorting rule: big shoes up, small shoes down.
// No skill is recorded (the activity observes none yet).
// Mantra: 如果……就……. Home: make an 如果……就…… with the family.
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { Hat, OptionArt, RainBoot, RainIcon, Sandal, SHELF_BOTTOM, SHELF_TOP, Shelf, SunIcon, Umbrella } from '../stage/props';
import { NEUTRAL } from '../../../design/palette';
import type { Episode, FrameCtx } from '../types';

const ARROW = { fill: 'none', stroke: NEUTRAL.ink2, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** The two weather rules as picture signs: rain → boots, sun → hat. */
function RuleSigns() {
  return (
    <g>
      {[
        { x: 126, a: <RainIcon x={0} y={-6} k={1.3} />, b: <RainBoot x={0} y={26} k={0.9} /> },
        { x: 354, a: <SunIcon x={0} y={-12} k={1.3} />, b: <Hat x={0} y={18} k={1.1} /> },
      ].map(({ x, a, b }) => (
        <g key={x} transform={`translate(${x} 176) scale(1.2)`}>
          <rect x={-90} y={-70} width={180} height={140} rx={20} fill={NEUTRAL.surface} stroke={NEUTRAL.line} strokeWidth={3} />
          <g transform="translate(-44 0)">{a}</g>
          <path d="M-10 0h22M6 -8l8 8-8 8" {...ARROW} />
          <g transform="translate(46 0)">{b}</g>
        </g>
      ))}
    </g>
  );
}

const boots = (c: FrameCtx) => c.picks['p-rain'] !== 'sandals';
const hat = (c: FrameCtx) => c.picks['p-sun'] !== 'boots';

function ShoeShelf({ extra }: { extra?: 'top' | 'bottom' }) {
  const top = FLOOR - SHELF_TOP * 1.25;
  const bottom = FLOOR - SHELF_BOTTOM * 1.25;
  return (
    <g>
      <Shelf x={220} y={FLOOR} k={1.25} />
      <Shoe x={150} y={top} w={76} />
      <Shoe x={236} y={top} w={76} />
      <Shoe x={140} y={bottom} w={40} />
      <Shoe x={190} y={bottom} w={40} />
      {extra === 'top' && <Shoe x={300} y={top} w={40} />}
      {extra === 'bottom' && <Shoe x={240} y={bottom} w={40} />}
    </g>
  );
}

const upDown = [
  {
    value: 'top',
    label: '上面',
    art: (
      <OptionArt label="top">
        <path d="M40 54V14M28 26l12-12 12 12" {...ARROW} />
      </OptionArt>
    ),
  },
  {
    value: 'bottom',
    label: '下面',
    art: (
      <OptionArt label="bottom">
        <path d="M40 10v40M28 38l12 12 12-12" {...ARROW} />
      </OptionArt>
    ),
  },
];

export const episode: Episode = {
  id: 'ep-ifthen',
  title: '如果就',
  mantra: '如果……就……',
  home: '和家人一起說一個「如果……就……」：如果天黑了，就要怎麼辦？',
  frames: [
    {
      id: 'go',
      set: 'shop',
      speaker: 'frog',
      caption: '大家要去池塘邊玩。出門前，先看看天氣！',
      scene: () => (
        <>
          <Actor who="frog" x={80} s={0.85} pose="wave" />
          <Actor who="pangolin" x={230} s={0.66} />
          <Actor who="magpie" x={400} s={0.7} flip />
        </>
      ),
    },
    {
      id: 'rules',
      set: 'shop',
      speaker: 'frog',
      caption: '我們的規則：如果下雨，就穿雨鞋。如果出太陽，就戴帽子。',
      beats: ['mantra'],
      scene: () => <RuleSigns />,
    },
    {
      id: 'rain',
      set: 'rain',
      speaker: 'magpie',
      caption: '咦，外面下雨了！',
      scene: () => (
        <>
          <Actor who="magpie" x={230} s={0.95} mood="thinking" />
          <Umbrella x={270} y={FLOOR - 70} k={1.1} />
        </>
      ),
    },
    {
      id: 'p-rain',
      set: 'rain',
      speaker: 'frog',
      caption: '想想看：如果下雨，就要穿哪一雙？',
      scene: () => (
        <>
          <RainBoot x={160} y={FLOOR + 20} k={1.5} />
          <RainBoot x={210} y={FLOOR + 20} k={1.5} />
          <Sandal x={300} y={FLOOR + 20} k={1.5} />
          <Sandal x={370} y={FLOOR + 20} k={1.5} />
        </>
      ),
      pause: {
        id: 'p-rain',
        question: '如果下雨，就要穿哪一雙？',
        options: [
          {
            value: 'boots',
            label: '雨鞋',
            art: (
              <OptionArt label="boots">
                <RainBoot x={36} y={60} k={0.9} />
              </OptionArt>
            ),
          },
          {
            value: 'sandals',
            label: '涼鞋',
            art: (
              <OptionArt label="sandals">
                <Sandal x={38} y={48} k={1.2} />
              </OptionArt>
            ),
          },
        ],
        fits: 'boots',
      },
    },
    {
      id: 'rain-result',
      set: 'rain',
      speaker: 'magpie',
      caption: (c) => (boots(c) ? '下雨，就穿雨鞋。踩到水也不怕！' : '穿涼鞋……腳都濕了！規則說：下雨，就穿雨鞋。'),
      scene: (c) => (
        <>
          <Actor who="magpie" x={220} s={0.95} mood={boots(c) ? 'happy' : 'thinking'} />
          {boots(c) ? (
            <>
              <RainBoot x={300} y={FLOOR + 24} k={1.3} />
              <RainBoot x={340} y={FLOOR + 24} k={1.3} />
            </>
          ) : (
            <>
              <Sandal x={300} y={FLOOR + 24} k={1.3} />
              <Sandal x={350} y={FLOOR + 24} k={1.3} />
            </>
          )}
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'sunny',
      speaker: 'magpie',
      caption: '雨停了，太陽出來了……我還穿著雨鞋。現在要用哪一個規則？',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="magpie" x={200} s={0.95} mood="stuck" />
          <RainBoot x={330} y={FLOOR + 10} k={1.2} />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'sunny',
      speaker: 'magpie',
      caption: '深呼吸。先看天氣，再想：如果……就……',
      beats: ['breathe'],
      scene: () => (
        <>
          <Actor who="magpie" x={170} s={0.95} mood="breathe" />
          <Actor who="pangolin" x={360} s={0.8} flip mood="breathe" />
        </>
      ),
    },
    {
      id: 'p-sun',
      set: 'sunny',
      speaker: 'pangolin',
      caption: '想想看：如果出太陽，就要怎麼辦？',
      scene: () => (
        <>
          <Hat x={160} y={FLOOR + 10} k={2.4} />
          <RainBoot x={320} y={FLOOR + 14} k={1.9} />
        </>
      ),
      pause: {
        id: 'p-sun',
        question: '如果出太陽，就要怎麼辦？',
        options: [
          {
            value: 'hat',
            label: '戴帽子',
            art: (
              <OptionArt label="hat">
                <Hat x={40} y={46} k={0.9} />
              </OptionArt>
            ),
          },
          {
            value: 'boots',
            label: '穿雨鞋',
            art: (
              <OptionArt label="boots">
                <RainBoot x={36} y={60} k={0.9} />
              </OptionArt>
            ),
          },
        ],
        fits: 'hat',
      },
    },
    {
      id: 'sun-result',
      set: 'sunny',
      speaker: 'magpie',
      caption: (c) => (hat(c) ? '出太陽，就戴帽子。換上帽子，出發！' : '出太陽還穿雨鞋，腳好熱！規則說：出太陽，就戴帽子。'),
      scene: () => (
        <>
          <Actor who="magpie" x={200} s={0.95} mood="happy" pose="jump" />
          <Hat x={210} y={FLOOR - 128} k={1.1} />
        </>
      ),
    },
    {
      id: 'shelf',
      set: 'shop',
      speaker: 'frog',
      caption: '小鞋店也有規則：如果是大鞋子，就放上面；如果是小鞋子，就放下面。',
      scene: () => <ShoeShelf />,
    },
    {
      id: 'p-shelf',
      set: 'shop',
      speaker: 'frog',
      caption: '想想看：這隻小鞋子，要放在哪裡？',
      scene: () => (
        <>
          <ShoeShelf />
          <Shoe x={410} y={FLOOR} w={40} />
        </>
      ),
      pause: { id: 'p-shelf', question: '這隻小鞋子要放在上面，還是下面？', options: upDown, fits: 'bottom' },
    },
    {
      id: 'shelf-result',
      set: 'shop',
      speaker: 'pangolin',
      caption: (c) =>
        c.picks['p-shelf'] === 'top' ? '小鞋子放到上面，和大鞋子在一起了。規則說：小的，就放下面。' : '是小鞋子，就放下面。照著規則，一下就排好了！',
      scene: (c) => <ShoeShelf extra={c.picks['p-shelf'] === 'top' ? 'top' : 'bottom'} />,
    },
    {
      id: 'home',
      set: 'shop',
      speaker: 'frog',
      caption: '和家人一起說一個「如果……就……」：如果天黑了，就要怎麼辦？',
      beats: ['home'],
      scene: () => (
        <>
          <Actor who="frog" x={80} s={0.85} pose="wave" mood="happy" />
          <Actor who="pangolin" x={230} s={0.66} mood="happy" />
          <Actor who="magpie" x={400} s={0.7} flip mood="happy" />
        </>
      ),
    },
  ],
};
