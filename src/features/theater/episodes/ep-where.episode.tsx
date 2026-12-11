// 第一季 5 · 在哪裡 (方位 H1). 查查 lost one new shoe. Everyone looks — and
// says where each find is: 上面／下面, 裡面／外面, 前面／後面. 小青蛙 gets
// stuck, breathes, and they look one place at a time.
// Mantra: 說出在哪裡. Home: hide-and-find a sock and say where it is.
import { Actor, FLOOR, Shoe } from '../stage/Stage';
import { Chair, Door, OpenBox, OptionArt, TABLE_TOP, Table } from '../stage/props';
import type { Episode, FrameCtx } from '../types';

const upDown = (shoeOn: boolean) => [
  {
    value: 'on',
    label: '上面',
    art: (
      <OptionArt label="on">
        <Table x={40} y={60} k={0.36} />
        {shoeOn && <Shoe x={40} y={34} w={28} />}
        <path d="M40 8v14M34 14l6-6 6 6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </OptionArt>
    ),
  },
  {
    value: 'under',
    label: '下面',
    art: (
      <OptionArt label="under">
        <Table x={40} y={44} k={0.36} />
        <path d="M40 48v12M34 54l6 6 6-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </OptionArt>
    ),
  },
];

function TableScene() {
  return (
    <g>
      <Table x={240} y={FLOOR} k={1.7} />
      <Shoe x={240} y={FLOOR - TABLE_TOP * 1.7} w={64} />
      <OpenBox x={240} y={FLOOR} k={0.7} />
    </g>
  );
}

function BoxScene({ open = false }: { open?: boolean }) {
  return (
    <g>
      <OpenBox x={220} y={FLOOR + 4} k={1.6} inside={open ? undefined : <Shoe x={8} y={-66} w={70} />} />
    </g>
  );
}

const pick = (c: FrameCtx, id: string) => c.picks[id];

export const episode: Episode = {
  id: 'ep-where',
  title: '在哪裡',
  mantra: '說出在哪裡',
  home: '在家裡玩找找看：請家人藏一隻襪子。找到了，說出它在哪裡：上面、下面、裡面，還是後面？',
  frames: [
    {
      id: 'lost',
      set: 'shop',
      speaker: 'magpie',
      caption: '我的新鞋子只剩一隻了！另一隻不見了。',
      scene: () => (
        <>
          <Actor who="magpie" x={170} s={0.9} mood="thinking" />
          <Shoe x={340} y={FLOOR} w={70} />
        </>
      ),
    },
    {
      id: 'mantra',
      set: 'shop',
      speaker: 'frog',
      caption: '我們一起找。找到了，要說出在哪裡！',
      beats: ['mantra'],
      scene: () => (
        <>
          <Actor who="frog" x={150} s={1} pose="wave" />
          <Actor who="magpie" x={340} s={0.9} flip />
        </>
      ),
    },
    {
      id: 'p-table',
      set: 'shop',
      speaker: 'frog',
      caption: '桌子那裡有一隻鞋子。想想看：它在桌子的上面，還是下面？',
      scene: () => <TableScene />,
      pause: { id: 'p-table', question: '鞋子在桌子的上面，還是下面？', options: upDown(true), fits: 'on', skills: ['H1'] },
    },
    {
      id: 'table-result',
      set: 'shop',
      speaker: 'leopardCat',
      caption: (c) =>
        pick(c, 'p-table') === 'under'
          ? '桌子下面只有一個箱子。鞋子在桌子的上面……這隻小小的，是我的！'
          : '在桌子的上面！可是這隻小小的，是我的鞋子。',
      scene: () => (
        <>
          <TableScene />
          <Actor who="leopardCat" x={415} s={0.62} flip mood="happy" />
        </>
      ),
    },
    {
      id: 'p-box',
      set: 'shop',
      speaker: 'frog',
      caption: '箱子那裡也有一隻鞋子。想想看：它在箱子的裡面，還是外面？',
      scene: () => <BoxScene />,
      pause: {
        id: 'p-box',
        question: '鞋子在箱子的裡面，還是外面？',
        options: [
          {
            value: 'in',
            label: '裡面',
            art: (
              <OptionArt label="in">
                <OpenBox x={40} y={60} k={0.45} inside={<Shoe x={0} y={-64} w={60} />} />
              </OptionArt>
            ),
          },
          {
            value: 'out',
            label: '外面',
            art: (
              <OptionArt label="out">
                <OpenBox x={30} y={60} k={0.38} />
                <Shoe x={64} y={60} w={24} />
              </OptionArt>
            ),
          },
        ],
        fits: 'in',
        skills: ['H1'],
      },
    },
    {
      id: 'box-result',
      set: 'shop',
      speaker: 'bear',
      caption: (c) =>
        pick(c, 'p-box') === 'out'
          ? '箱子外面什麼都沒有。看看裡面……這隻好大的鞋子，是我的！'
          : '在箱子的裡面！拿出來……這隻好大的鞋子，是我的！',
      scene: () => (
        <>
          <BoxScene open />
          <Shoe x={220} y={150} w={110} />
          <Actor who="bear" x={400} s={0.65} flip mood="happy" />
        </>
      ),
    },
    {
      id: 'stuck',
      set: 'shop',
      speaker: 'frog',
      caption: '上面、下面、裡面都找了……還是找不到查查的鞋子。',
      beats: ['stuck'],
      scene: () => (
        <>
          <Actor who="frog" x={170} s={1} mood="stuck" />
          <Actor who="magpie" x={350} s={0.85} flip mood="thinking" />
        </>
      ),
    },
    {
      id: 'breathe',
      set: 'shop',
      speaker: 'frog',
      caption: '先深呼吸。我們一個地方、一個地方，慢慢找。',
      beats: ['breathe'],
      scene: () => (
        <>
          <Actor who="frog" x={170} s={1} mood="breathe" />
          <Actor who="magpie" x={350} s={0.85} flip mood="breathe" />
        </>
      ),
    },
    {
      id: 'p-door',
      set: 'shop',
      speaker: 'magpie',
      caption: '門那邊露出一點點鞋子！想想看：鞋子在門的前面，還是後面？',
      scene: () => <Door x={240} y={FLOOR} k={1.2} behind={<Shoe x={72} y={0} w={64} />} />,
      pause: {
        id: 'p-door',
        question: '鞋子在門的前面，還是後面？',
        options: [
          {
            value: 'front',
            label: '前面',
            art: (
              <OptionArt label="front">
                <Door x={34} y={62} k={0.3} />
                <Shoe x={40} y={62} w={30} />
              </OptionArt>
            ),
          },
          {
            value: 'behind',
            label: '後面',
            art: (
              <OptionArt label="behind">
                <Door x={34} y={62} k={0.3} behind={<Shoe x={56} y={0} w={60} />} />
              </OptionArt>
            ),
          },
        ],
        fits: 'behind',
        skills: ['H1'],
      },
    },
    {
      id: 'door-result',
      set: 'shop',
      speaker: 'magpie',
      caption: (c) =>
        pick(c, 'p-door') === 'front' ? '門的前面什麼都沒有。看看門的後面……找到了！是我的鞋子！' : '在門的後面！找到我的鞋子了！',
      scene: () => (
        <>
          <Door x={150} y={FLOOR} k={1.2} />
          <Shoe x={290} y={FLOOR} w={70} />
          <Actor who="magpie" x={400} s={0.8} flip mood="happy" pose="jump" />
        </>
      ),
    },
    {
      id: 'p-chair',
      set: 'shop',
      speaker: 'frog',
      caption: '查查把一雙鞋收好了。想想看：鞋子在椅子的上面，還是下面？',
      scene: () => (
        <>
          <Chair x={240} y={FLOOR} k={2} />
          <Shoe x={212} y={FLOOR} w={48} />
          <Shoe x={262} y={FLOOR} w={48} />
        </>
      ),
      pause: { id: 'p-chair', question: '鞋子在椅子的上面，還是下面？', options: upDown(false), fits: 'under', skills: ['H1'] },
    },
    {
      id: 'chair-result',
      set: 'shop',
      speaker: 'magpie',
      caption: (c) =>
        pick(c, 'p-chair') === 'on' ? '椅子上面是坐的地方。鞋子在椅子的下面，收得好好的。' : '在椅子的下面。收好了，明天出門一下就找到！',
      scene: () => (
        <>
          <Chair x={190} y={FLOOR} k={2} />
          <Shoe x={162} y={FLOOR} w={48} />
          <Shoe x={212} y={FLOOR} w={48} />
          <Actor who="magpie" x={380} s={0.8} flip mood="happy" />
        </>
      ),
    },
    {
      id: 'home',
      set: 'shop',
      speaker: 'frog',
      caption: '在家裡玩找找看：請家人藏一隻襪子。找到了，說出它在哪裡！',
      beats: ['home'],
      scene: () => (
        <>
          <Actor who="frog" x={170} s={1} pose="wave" mood="happy" />
          <Actor who="magpie" x={350} s={0.85} flip mood="happy" />
        </>
      ),
    },
  ],
};

