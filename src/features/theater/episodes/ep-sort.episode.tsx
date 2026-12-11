// 第一季 3 · 分一分 (分類 G5, 比較多和少 B1). A heap of shoes and socks in the
// storeroom. 包包 loves things tidy, so a heap makes him stuck; he breathes,
// "拆開來看看", and sorts: same with same. Then: which basket has more?
// (左邊｜一樣多｜右邊, fixed) and a second way to sort: big and small.
// Mantra: 一樣的放一起. Home: sort the family's shoes.
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { Basket, OptionArt, PairLine, Sock, Tag } from '../stage/props';
import type { Episode, FrameCtx } from '../types';

const SHOES = 4;
const SOCKS = 6;

function Heap() {
  return (
    <g>
      <Shoe x={250} y={FLOOR + 6} w={56} />
      <Sock x={310} y={FLOOR + 14} k={0.8} />
      <Shoe x={370} y={FLOOR + 22} w={50} flip />
      <Sock x={214} y={FLOOR + 30} k={0.8} flip />
      <Shoe x={300} y={FLOOR + 40} w={54} />
      <Sock x={410} y={FLOOR - 6} k={0.75} />
      <Sock x={180} y={FLOOR + 2} k={0.75} />
      <Shoe x={430} y={FLOOR + 40} w={46} flip />
      <Sock x={360} y={FLOOR + 44} k={0.7} flip />
      <Sock x={250} y={FLOOR + 50} k={0.7} />
    </g>
  );
}

/** Two baskets with picture tags: shoes on the left, socks on the right.
 * Basket children use the basket's own coordinates (rim at y −62). */
function Baskets({ shoes = 0, socks = 0, wrongSock = false }: { shoes?: number; socks?: number; wrongSock?: boolean }) {
  return (
    <g>
      <Basket x={130} y={FLOOR + 6} k={1.5}>
        {Array.from({ length: shoes }, (_, i) => (
          // one row, fanned: every shoe sits fully above the rim
          <Shoe key={i} x={-((shoes - 1) * 30) / 2 + i * 30} y={-58 - (i % 2) * 8} w={38} />
        ))}
        {wrongSock && <Sock x={0} y={-84} k={0.62} />}
      </Basket>
      <Tag x={130} y={FLOOR - 36}>
        <Shoe x={0} y={10} w={34} />
      </Tag>
      <Basket x={350} y={FLOOR + 6} k={1.5}>
        {/* two staggered rows, back row first: each sock shows more than half above the rim */}
        {Array.from({ length: socks }, (_, i) => {
          const back = i >= 3;
          const col = i % 3;
          return <Sock key={i} x={back ? -26 + col * 32 : -42 + col * 32} y={back ? -80 : -54} k={0.62} />;
        })}
      </Basket>
      <Tag x={350} y={FLOOR - 36}>
        <Sock x={-2} y={16} k={0.5} />
      </Tag>
    </g>
  );
}

/** Big shoes on the left, small on the right (basket coordinates). */
function SizeBaskets({ extra }: { extra?: 'big' | 'small' }) {
  return (
    <g>
      <Basket x={130} y={FLOOR + 6} k={1.5}>
        <Shoe x={-8} y={-58} w={78} />
        {extra === 'big' && <Shoe x={14} y={-74} w={78} />}
      </Basket>
      <Basket x={350} y={FLOOR + 6} k={1.5}>
        <Shoe x={-20} y={-58} w={36} />
        <Shoe x={20} y={-62} w={36} />
        {extra === 'small' && <Shoe x={0} y={-78} w={78} />}
      </Basket>
    </g>
  );
}

/** Taken out and lined up: shoes on top, socks below, matched one to one. */
function Lined({ pairs }: { pairs: boolean }) {
  const x = (i: number) => 60 + i * 72;
  return (
    <g>
      {Array.from({ length: SHOES }, (_, i) => (
        <Shoe key={`h${i}`} x={x(i)} y={140} w={62} />
      ))}
      {Array.from({ length: SOCKS }, (_, i) => (
        <Sock key={`s${i}`} x={x(i)} y={280} k={1.05} />
      ))}
      {pairs && Array.from({ length: SHOES }, (_, i) => <PairLine key={`p${i}`} x1={x(i)} y1={150} x2={x(i)} y2={208} />)}
    </g>
  );
}

const moreText = (c: FrameCtx) => {
  const pick = c.picks['p-more'];
  if (pick === 'right') return '排成兩排，一個對一個：襪子多出來2隻。右邊的襪子比較多！';
  if (pick === 'same') return '排成兩排，一個對一個……襪子多出來2隻，不是一樣多。右邊的襪子比較多。';
  return '排成兩排，一個對一個……鞋子都配到了，襪子還多出來2隻。右邊的襪子比較多。';
};

const bigFirst = (c: FrameCtx) => c.picks['p-size'] !== 'small';

export const episode: Episode = {
  id: 'ep-sort',
  title: '分一分',
  mantra: '一樣的放一起',
  home: '幫家人把門口的鞋子分一分：大人的放一邊，小孩的放一邊。哪一邊比較多？',
  frames: [
    {
      id: 'hello',
      set: 'storeroom',
      speaker: 'bear',
      caption: '我是包包。今天倉庫來了好多鞋子和襪子！',
      scene: () => (
        <>
          <Actor who="bear" x={110} s={0.78} pose="wave" />
          <Heap />
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'storeroom',
      speaker: 'bear',
      caption: '好亂喔……我不知道要從哪裡開始。',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="bear" x={110} s={0.78} mood="stuck" />
          <Heap />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'storeroom',
      speaker: 'bear',
      caption: '先深呼吸。拆開來看看：一樣的放一起。',
      beats: ['breathe', 'mantra'],
      scene: () => (
        <>
          <Actor who="bear" x={110} s={0.78} mood="breathe" />
          <Heap />
        </>
      ),
    },
    {
      id: 'baskets',
      set: 'storeroom',
      speaker: 'bear',
      caption: '左邊這一籃放鞋子，右邊那一籃放襪子。',
      scene: () => <Baskets shoes={2} socks={3} />,
    },
    {
      id: 'p-kind',
      set: 'storeroom',
      speaker: 'bear',
      caption: '想想看：這隻襪子要放到哪一籃？',
      scene: () => (
        <>
          <Baskets shoes={2} socks={3} />
          <Sock x={240} y={140} k={1.6} />
        </>
      ),
      pause: {
        id: 'p-kind',
        question: '這隻襪子要放到哪一籃？',
        options: [
          {
            value: 'shoes',
            label: '左邊的鞋子籃',
            art: (
              <OptionArt label="shoes">
                <Shoe x={40} y={48} w={56} />
              </OptionArt>
            ),
          },
          {
            value: 'socks',
            label: '右邊的襪子籃',
            art: (
              <OptionArt label="socks">
                <Sock x={38} y={60} k={0.85} />
              </OptionArt>
            ),
          },
        ],
        fits: 'socks',
        skills: ['G5'],
      },
    },
    {
      id: 'kind-result',
      set: 'storeroom',
      speaker: 'bear',
      caption: (c) =>
        c.picks['p-kind'] === 'shoes'
          ? '襪子跑到鞋子籃裡，和別的都不一樣。把它換到襪子籃，和襪子放一起。'
          : '襪子和襪子放一起。一樣的放一起！',
      scene: (c) => <Baskets shoes={2} socks={c.picks['p-kind'] === 'shoes' ? 3 : 4} wrongSock={c.picks['p-kind'] === 'shoes'} />,
    },
    {
      id: 'sorted',
      set: 'storeroom',
      speaker: 'bear',
      caption: '全部分好了！左邊是鞋子，右邊是襪子。',
      scene: () => (
        <>
          <Baskets shoes={SHOES} socks={SOCKS} />
        </>
      ),
    },
    {
      id: 'p-more',
      set: 'storeroom',
      speaker: 'bear',
      caption: '想想看：哪一籃比較多？還是一樣多？',
      scene: () => <Baskets shoes={SHOES} socks={SOCKS} />,
      pause: {
        id: 'p-more',
        question: '鞋子籃和襪子籃，哪一籃比較多？',
        options: [
          { value: 'left', label: '左邊' },
          { value: 'same', label: '一樣多' },
          { value: 'right', label: '右邊' },
        ],
        fits: 'right',
        skills: ['B1'],
      },
    },
    {
      id: 'more-result',
      set: 'storeroom',
      speaker: 'bear',
      caption: moreText,
      scene: () => <Lined pairs />,
    },
    {
      id: 'size',
      set: 'storeroom',
      speaker: 'frog',
      caption: '鞋子還可以怎麼分？包包說：可以分大的和小的。',
      scene: () => (
        <>
          <SizeBaskets />
        </>
      ),
    },
    {
      id: 'p-size',
      set: 'storeroom',
      speaker: 'bear',
      caption: '想想看：這隻大鞋子要放到哪一邊？',
      scene: () => (
        <>
          <SizeBaskets />
          <Shoe x={240} y={140} w={110} />
        </>
      ),
      pause: {
        id: 'p-size',
        question: '這隻大鞋子要放到哪一邊？',
        options: [
          {
            value: 'big',
            label: '左邊，大的',
            art: (
              <OptionArt label="big">
                <Shoe x={40} y={50} w={66} />
              </OptionArt>
            ),
          },
          {
            value: 'small',
            label: '右邊，小的',
            art: (
              <OptionArt label="small">
                <Shoe x={40} y={46} w={32} />
              </OptionArt>
            ),
          },
        ],
        fits: 'big',
        skills: ['G5'],
      },
    },
    {
      id: 'size-result',
      set: 'storeroom',
      speaker: 'bear',
      caption: (c) =>
        bigFirst(c)
          ? '大的和大的放一起，小的和小的放一起。同樣是鞋子，也可以這樣分！'
          : '大鞋子放到小鞋子那邊，看起來不一樣。換到大的那一邊吧！',
      scene: (c) => (
        <>
          <SizeBaskets extra={bigFirst(c) ? 'big' : 'small'} />
        </>
      ),
    },
    {
      id: 'home',
      set: 'storeroom',
      speaker: 'bear',
      caption: '幫家人把門口的鞋子分一分：大人的放一邊，小孩的放一邊。哪一邊比較多？',
      beats: ['home'],
      scene: () => (
        <>
          <Actor who="bear" x={150} s={0.8} pose="wave" mood="happy" />
          <Shoe x={310} y={FLOOR} w={80} />
          <Shoe x={400} y={FLOOR} w={40} />
        </>
      ),
    },
  ],
};
