// 第一季 4 · 一個對一個 (一個對一個 A2, 一樣多 B2). Juice at the shoe shop:
// 點點 brings cups and, a little too fast, says "spread out so long — enough!"
// Matching one cup to one friend shows one is missing. 點點 gets stuck,
// breathes, "再看一次". Then socks and shoes that LOOK different in size are
// matched one to one: the same number.
// Mantra: 一個對一個. Home: set the table, one bowl for each person.
import { CAST_BY_ID, type CastId } from '../../../components/characters/cast';
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { Cup, PairLine, Sock } from '../stage/props';
import type { Episode, FrameCtx } from '../types';

const FRIENDS: CastId[] = ['frog', 'bear', 'pangolin', 'magpie'];
const FX = [90, 190, 290, 390];
const HEAD_Y = 140;
const CUP_Y = 280;

/** The four friends as heads in a row (head art is 132 units wide, about 104 tall). */
function Heads({ mood = 'default' }: { mood?: 'default' | 'happy' | 'thinking' }) {
  const size = 88;
  return (
    <g>
      {FRIENDS.map((id, i) => {
        const C = CAST_BY_ID[id].Component;
        return (
          <g key={id} transform={`translate(${FX[i] - size / 2} ${HEAD_Y - size * 0.4})`}>
            <C size={size} mood={id === 'magpie' && mood === 'happy' ? 'happy' : mood} />
          </g>
        );
      })}
    </g>
  );
}

/** Cups: `spread` = 3 cups spaced wider than the friends; otherwise one under each friend. */
function Cups({ spread = false, n = 3, extra = 0, lines = false }: { spread?: boolean; n?: number; extra?: number; lines?: boolean }) {
  if (spread) {
    return (
      <g>
        {[40, 240, 440].map((x) => (
          <Cup key={x} x={x} y={CUP_Y} k={1.7} />
        ))}
      </g>
    );
  }
  return (
    <g>
      {FX.map((x, i) => (i < n ? <Cup key={x} x={x} y={CUP_Y} k={1.7} /> : <Cup key={x} x={x} y={CUP_Y} k={1.7} ghost />))}
      {Array.from({ length: extra }, (_, i) => (
        <Cup key={`e${i}`} x={455} y={CUP_Y - 70} k={1.3} />
      ))}
      {lines && FX.slice(0, Math.min(n, 4)).map((x) => <PairLine key={`l${x}`} x1={x} y1={HEAD_Y + 44} x2={x} y2={CUP_Y - 66} />)}
    </g>
  );
}

const enough = (c: FrameCtx) => c.picks['p-enough'] === 'yes';
const moreOk = (c: FrameCtx) => c.picks['p-more'] !== '2';

/** Socks bunched on the left, shoes spread wide on the right: the same number. */
function SocksShoes({ lines = false }: { lines?: boolean }) {
  // socks bunched close together; shoes spread far apart: it LOOKS like more shoes
  const socks = [0, 1, 2, 3].map((i) => [118, 172 + i * 42]);
  const shoes = [0, 1, 2, 3].map((i) => [340, 100 + i * 66]);
  return (
    <g>
      {socks.map(([x, y], i) => (
        <Sock key={`s${i}`} x={x} y={y} k={0.64} />
      ))}
      {shoes.map(([x, y], i) => (
        <Shoe key={`h${i}`} x={x} y={y} w={72} />
      ))}
      {lines && socks.map(([x, y], i) => <PairLine key={`l${i}`} x1={x + 24} y1={y - 14} x2={shoes[i][0] - 46} y2={shoes[i][1] - 14} />)}
    </g>
  );
}

export const episode: Episode = {
  id: 'ep-pairs',
  title: '一個對一個',
  mantra: '一個對一個',
  home: '吃飯的時候幫忙擺碗：每個人一個碗。碗夠不夠？一個對一個看看。',
  frames: [
    {
      id: 'hello',
      set: 'shop',
      speaker: 'frog',
      caption: '今天小鞋店請朋友喝果汁！點點去拿杯子。',
      scene: () => (
        <>
          <Actor who="leopardCat" x={250} s={0.95} pose="wave" />
        </>
      ),
    },
    {
      id: 'fast',
      set: 'shop',
      speaker: 'leopardCat',
      caption: '杯子來了！你看，杯子排得好長，一定夠！',
      scene: () => (
        <>
          <Heads />
          <Cups spread />
        </>
      ),
    },
    {
      id: 'p-enough',
      set: 'shop',
      speaker: 'frog',
      caption: '想想看：杯子夠不夠每個朋友一個？',
      scene: () => (
        <>
          <Heads mood="thinking" />
          <Cups spread />
        </>
      ),
      pause: {
        id: 'p-enough',
        question: '杯子夠不夠每個朋友一個？',
        options: [
          { value: 'yes', label: '夠' },
          { value: 'no', label: '不夠' },
        ],
        fits: 'no',
        skills: ['A2'],
      },
    },
    {
      id: 'enough-result',
      set: 'shop',
      speaker: (c) => (enough(c) ? 'leopardCat' : 'frog'),
      caption: (c) =>
        enough(c) ? '一人一杯，倒果汁囉……咦？查查前面沒有杯子！' : '我們一個對一個，把杯子放到朋友前面看看……查查前面沒有杯子。',
      scene: () => (
        <>
          <Heads />
          <Cups n={3} lines />
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'shop',
      speaker: 'leopardCat',
      caption: '我太快說了……杯子排得很長，可是不夠。',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="leopardCat" x={240} s={0.95} mood="stuck" />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'shop',
      speaker: 'leopardCat',
      caption: '深呼吸，再看一次。一個對一個！',
      beats: ['breathe', 'mantra'],
      scene: () => (
        <>
          <Actor who="leopardCat" x={240} s={0.95} mood="breathe" pose="sit" />
        </>
      ),
    },
    {
      id: 'p-more',
      set: 'shop',
      speaker: 'leopardCat',
      caption: '想想看：還要再拿幾個杯子，每個朋友才都有一個？',
      scene: () => (
        <>
          <Heads />
          <Cups n={3} lines />
        </>
      ),
      pause: {
        id: 'p-more',
        question: '還要再拿幾個杯子？',
        options: [
          { value: '1', label: '1個' },
          { value: '2', label: '2個' },
        ],
        fits: '1',
        skills: ['B2'],
      },
    },
    {
      id: 'more-result',
      set: 'shop',
      speaker: 'leopardCat',
      caption: (c) =>
        moreOk(c) ? '再拿1個杯子。一個對一個，剛剛好：朋友和杯子一樣多！' : '拿了2個……一個對一個，多了一個杯子沒有人用。拿1個就剛剛好。',
      scene: (c) => (
        <>
          <Heads mood="happy" />
          <Cups n={4} lines extra={moreOk(c) ? 0 : 1} />
        </>
      ),
    },
    {
      id: 'socks',
      set: 'shop',
      speaker: 'frog',
      caption: '要回家了。襪子放左邊，鞋子放右邊。',
      scene: () => <SocksShoes />,
    },
    {
      id: 'p-same',
      set: 'shop',
      speaker: 'frog',
      caption: '想想看：襪子和鞋子，哪一邊比較多？還是一樣多？',
      scene: () => <SocksShoes />,
      pause: {
        id: 'p-same',
        question: '左邊的襪子和右邊的鞋子，哪一邊比較多？',
        options: [
          { value: 'left', label: '左邊' },
          { value: 'same', label: '一樣多' },
          { value: 'right', label: '右邊' },
        ],
        fits: 'same',
        skills: ['B2'],
      },
    },
    {
      id: 'same-result',
      set: 'shop',
      speaker: 'leopardCat',
      caption: (c) =>
        c.picks['p-same'] === 'same'
          ? '一隻襪子對一隻鞋子，全部都配到了。一樣多！'
          : '鞋子排得比較開，看起來比較多。一個對一個，全部都配到了：一樣多！',
      scene: () => <SocksShoes lines />,
    },
    {
      id: 'home',
      set: 'shop',
      speaker: 'leopardCat',
      caption: '吃飯的時候幫忙擺碗：每個人一個碗。碗夠不夠？一個對一個看看。',
      beats: ['home'],
      scene: () => (
        <>
          <Actor who="leopardCat" x={170} s={0.95} pose="wave" mood="happy" />
          <Cup x={340} y={FLOOR} k={1.3} />
          <Cup x={400} y={FLOOR} k={1.3} />
        </>
      ),
    },
  ],
};

