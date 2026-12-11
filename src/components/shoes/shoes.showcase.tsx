import type { ReactNode } from 'react';
import type { Showcase } from '../../app/studio/showcase';
import { FrogMascot, type FrogMood, type FrogPose } from '../branding/FrogMascot';
import { Zh } from '../zhuyin/ZhuyinText';
import { NumberPath } from './NumberPath';
import { NumberShoe, shoeLabel, type ShoeMood } from './NumberShoe';
import { ShoeStairs } from './ShoeStairs';
import { ShoeTrain } from './ShoeTrain';

const SHOE_MOOD_LABELS: Array<[ShoeMood, string]> = [
  ['default', '平常'],
  ['happy', '開心'],
  ['thinking', '想一想'],
  ['hint', '看這裡'],
  ['stuck', '卡住了'],
];
const FROG_MOOD_LABELS: Array<[FrogMood, string]> = [
  ['default', '平常'],
  ['happy', '開心'],
  ['thinking', '想一想'],
  ['hint', '看這裡'],
  ['listening', '聽我念'],
  ['stuck', '卡住了'],
  ['breathe', '深呼吸'],
];
const POSES: Array<[FrogPose, FrogMood, string]> = [
  ['stand', 'default', '站著'],
  ['wave', 'happy', '揮手'],
  ['jump', 'happy', '跳起來'],
];
const FIVES: number[][] = [
  [1, 4],
  [2, 3],
  [3, 2],
  [4, 1],
];

const S = 48; // px per step in this showcase

function Block({ note, children }: { note: string; children: ReactNode }) {
  return (
    <div className="shoes-block" style={{ display: 'grid', gap: 12 }}>
      <p className="studio-note">
        <Zh>{note}</Zh>
      </p>
      {children}
    </div>
  );
}

function Stack({ children, gap = 6 }: { children: ReactNode; gap?: number }) {
  return <div style={{ display: 'grid', gap, justifyItems: 'start' }}>{children}</div>;
}

function ShoesShowcase() {
  return (
    <>
      <Block note="一號鞋到十號鞋：鞋子的號碼，就是它有幾步長。排在一起像樓梯，號碼越大，鞋子越長。">
        <ShoeStairs stepPx={S} title="一號鞋到十號鞋，排成樓梯" />
      </Block>

      <Block note="大小都要好看：一號鞋放大來看；三號鞋的五種表情。">
        <div className="studio-row">
          <NumberShoe n={1} stepPx={160} mood="happy" />
          <NumberShoe n={1} stepPx={96} />
          <NumberShoe n={1} stepPx={48} />
          <NumberShoe n={2} stepPx={48} />
        </div>
        <div className="studio-grid" style={{ ['--studio-cell' as string]: '180px' }}>
          {SHOE_MOOD_LABELS.map(([m, label]) => (
            <figure key={m} className="studio-cell">
              <NumberShoe n={3} stepPx={52} mood={m} />
              <figcaption>
                <Zh>{label}</Zh>
              </figcaption>
            </figure>
          ))}
        </div>
      </Block>

      <Block note="放在步道上：鞋子一步蓋住一格。三號鞋接二號鞋，和五號鞋一樣長，鞋尖都停在 5。">
        <NumberPath
          stepPx={S}
          trains={[
            { start: 1, sizes: [3, 2] },
            { start: 1, sizes: [5], row: 1 },
          ]}
          current={5}
        />
      </Block>

      <Block note="五可以怎麼分：一號鞋和四號鞋、二號鞋和三號鞋、三號鞋和二號鞋、四號鞋和一號鞋，都和五號鞋一樣長。">
        <Stack gap={8}>
          {FIVES.map((parts) => (
            <ShoeTrain key={parts.join('+')} sizes={parts} stepPx={S} title={`${parts[0]}號鞋和${parts[1]}號鞋`} />
          ))}
          <ShoeTrain sizes={[5]} stepPx={S} mood="happy" title={shoeLabel(5)} />
        </Stack>
      </Block>

      <Block note="穿二號鞋走路：一步跨兩格，0、2、4、6。">
        <div className="studio-row" style={{ alignItems: 'end' }}>
          <NumberShoe n={2} stepPx={S} mood="happy" title={shoeLabel(2)} />
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <NumberPath stepPx={S} frogAt={6} jumps={[{ from: 0, to: 2 }, { from: 2, to: 4 }, { from: 4, to: 6 }]} visited={[0, 2, 4]} />
          </div>
        </div>
      </Block>

      <Block note="十號鞋可以包成一個十：一樣長，還看得到 5 和 5。">
        <Stack gap={14}>
          <NumberShoe n={10} stepPx={S} title={shoeLabel(10)} />
          <NumberShoe n={10} stepPx={S} packed title={shoeLabel(10, true)} />
        </Stack>
      </Block>

      <Block note="小青蛙的七種表情：卡住了不要緊，先深呼吸，再換一個方法。">
        <div className="studio-grid" style={{ ['--studio-cell' as string]: '130px' }}>
          {FROG_MOOD_LABELS.map(([m, label]) => (
            <figure key={m} className="studio-cell">
              <FrogMascot mood={m} size={104} />
              <figcaption>
                <Zh>{label}</Zh>
              </figcaption>
            </figure>
          ))}
        </div>
      </Block>

      <Block note="全身的小青蛙：不穿鞋，和穿上自己的數鞋（一步一顆點：一步一步來）。">
        <div className="studio-grid" style={{ ['--studio-cell' as string]: '170px' }}>
          {POSES.map(([p, m, label]) => (
            <figure key={p} className="studio-cell">
              <FrogMascot pose={p} mood={m} size={150} />
              <figcaption>
                <Zh>{label}</Zh>
              </figcaption>
            </figure>
          ))}
          {POSES.map(([p, m, label]) => (
            <figure key={`${p}-shoes`} className="studio-cell">
              <FrogMascot pose={p} mood={m} size={150} shoes />
              <figcaption>
                <Zh>{`${label}・穿鞋`}</Zh>
              </figcaption>
            </figure>
          ))}
          <figure className="studio-cell">
            <FrogMascot pose="stand" mood="stuck" size={150} shoes />
            <figcaption>
              <Zh>{'卡住了・穿鞋'}</Zh>
            </figcaption>
          </figure>
          <figure className="studio-cell">
            <FrogMascot pose="stand" mood="breathe" size={150} shoes />
            <figcaption>
              <Zh>{'深呼吸・穿鞋'}</Zh>
            </figcaption>
          </figure>
        </div>
      </Block>

      <Block note="零到二十：一排最多放二十格，小的在左邊，大的在右邊。">
        <NumberPath from={0} to={20} stepPx={S} current={13} />
      </Block>

      <Block note="一百格步道：十格一排，左到右，再換下一排。每一排都剛好十步，和十號鞋一樣長。">
        <div style={{ maxWidth: 560 }}>
          <NumberPath layout="hundred" from={0} to={100} stepPx={S} current={37} visited={[10, 20, 30]} />
        </div>
      </Block>
    </>
  );
}

export const showcase: Showcase = { id: 'shoes', title: '數鞋家族', order: 20, Component: ShoesShowcase };
