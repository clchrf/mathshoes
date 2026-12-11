import type { CSSProperties, ReactNode } from 'react';
import type { Showcase } from '../../app/studio/showcase';
import { NEUTRAL, SCENE } from '../../design/palette';
import { Zh } from '../zhuyin/ZhuyinText';
import { Coin, COIN_VALUES } from './Coin';
import { Dice } from './Dice';
import { DotGroup } from './DotGroup';
import { FireflyGroup } from './Firefly';
import { HundredSquare } from './HundredSquare';
import { LilyPad } from './LilyPad';
import { PlaceValueMat } from './PlaceValueMat';
import { SteamerBasket, SteamerStack } from './SteamerBasket';
import { TenBar } from './TenBar';
import { TenFrame } from './TenFrame';
import { UnitDot } from './UnitDot';

// Studio sheet for the manipulatives: each block shows one structural idea
// with a one-line reason (through <Zh>, so it has zhuyin like everything else).

const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function Block({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <Zh as="h3" className="manip-h3">
        {title}
      </Zh>
      <Zh as="p" className="studio-note">
        {note}
      </Zh>
      {children}
    </div>
  );
}

function Cell({ caption, children, white, style }: { caption?: ReactNode; children: ReactNode; white?: boolean; style?: CSSProperties }) {
  return (
    <figure className={`studio-cell${white ? ' studio-cell--white' : ''}`} style={style}>
      {children}
      {caption !== undefined && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

// numerals sit on the first row of units (24px unit → 31px cell + 2px pad)
const numStyle: CSSProperties = { fontFamily: 'var(--font-num)', fontWeight: 800, fontSize: '1.5rem', lineHeight: '35px', color: NEUTRAL.ink, textAlign: 'right' };

function SameStructure() {
  const unit = 24;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto auto', justifyContent: 'start', alignItems: 'start', columnGap: 36, rowGap: 10 }}>
      {NUMS.map((n) => (
        <div key={n} style={{ display: 'contents' }}>
          <span style={numStyle}>{n}</span>
          <DotGroup a={n} unit={unit} />
          <TenFrame a={n} unit={unit} />
          <TenFrame a={n} kind="strip" unit={unit} />
        </div>
      ))}
      <span style={numStyle}>10</span>
      <span />
      <span />
      <TenBar unit={unit} />
    </div>
  );
}

function GroupsAndStates() {
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="studio-row">
        {[24, 32, 48].map((s) => (
          <Cell key={s} white caption={<span className="num">{s}px</span>}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <UnitDot size={s} />
              <UnitDot size={s} variant="ring" />
            </div>
          </Cell>
        ))}
        <Cell white caption={<Zh>{'數過'}</Zh>}>
          <div style={{ display: 'flex', gap: 12 }}>
            <UnitDot size={40} counted />
            <UnitDot size={40} variant="ring" counted />
          </div>
        </Cell>
        <Cell white caption={<Zh>{'拿走中'}</Zh>}>
          <div style={{ display: 'flex', gap: 12 }}>
            <UnitDot size={40} crossed />
            <UnitDot size={40} variant="ring" crossed />
          </div>
        </Cell>
        <Cell white caption={<Zh>{'拿走後'}</Zh>}>
          <UnitDot size={40} ghost />
        </Cell>
      </div>
      <div className="studio-row">
        <Cell white caption={<span className="num">5 + 3</span>}>
          <DotGroup a={5} b={3} />
        </Cell>
        <Cell white caption={<span className="num">5 + 3</span>}>
          <TenFrame a={5} b={3} />
        </Cell>
        <Cell white caption={<span className="num">8 − 3</span>}>
          <TenFrame a={8} crossed={[5, 6, 7]} />
        </Cell>
        <Cell white caption={<span className="num">8 − 3 = 5</span>}>
          <TenFrame a={5} ghost={3} />
        </Cell>
      </div>
      <div className="studio-row">
        <Cell white caption={<span className="num">8 + 5</span>}>
          <TenFrame double a={8} b={5} />
        </Cell>
        <Cell white caption={<span className="num">8 + 5</span>}>
          <TenFrame double a={8} b={5} bOnSecond />
        </Cell>
        <Cell white caption={<span className="num">17</span>}>
          <DotGroup a={17} />
        </Cell>
      </div>
      <div className="studio-row">
        <Cell white caption={<span className="num">7</span>}>
          <DotGroup a={7} layout="line" />
        </Cell>
        <Cell white caption={<span className="num">7</span>}>
          <DotGroup a={7} layout="dice" />
        </Cell>
        <Cell white caption={<span className="num">7</span>}>
          <DotGroup a={7} layout="scatter" seed={1} counted={[0, 1, 2]} />
        </Cell>
        <Cell white caption={<span className="num">7</span>}>
          <DotGroup a={7} layout="scatter" seed={2} />
        </Cell>
      </div>
    </div>
  );
}

function PlaceValue() {
  const unit = 16;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="studio-row" style={{ alignItems: 'flex-end' }}>
        <Cell white caption={<span className="num">1</span>}>
          <UnitDot size={unit} />
        </Cell>
        <Cell white caption={<span className="num">10</span>}>
          <TenBar orientation="vertical" unit={unit} />
        </Cell>
        <Cell white caption={<span className="num">100</span>}>
          <HundredSquare unit={unit} />
        </Cell>
      </div>
      <div style={{ display: 'grid', gap: 12, justifyContent: 'start' }}>
        {[37, 60, 100].map((v) => (
          <PlaceValueMat key={v} value={v} unit={18} showHundreds digits />
        ))}
      </div>
    </div>
  );
}

function Night({ children }: { children: ReactNode }) {
  return <div style={{ background: SCENE.dusk, borderRadius: 24, padding: 20, display: 'flex', flexWrap: 'wrap', gap: 20 }}>{children}</div>;
}

function ManipulativesShowcase() {
  return (
    <div style={{ display: 'grid', gap: 40 }}>
      <style>{`.manip-h3{margin:0;font-size:1.15rem}`}</style>
      <Block title="同一個數，同一個樣子" note="7 永遠是一排 5 個、再一排 2 個：圓點、十格板、十格條都一樣，大小也一樣。滿 10 個，就是一條十。">
        <SameStructure />
      </Block>
      <Block title="兩組、數過、拿走" note="第二組是空心加圓點，不只靠顏色。打勾是數過了，斜線是正在拿走，虛線是拿走後留下的位置。">
        <GroupsAndStates />
      </Block>
      <Block title="一、十、百" note="一條十，是十個一連在一起；一片百，是十條十排在一起。十位永遠在個位的左邊。">
        <PlaceValue />
      </Block>
      <Block title="骰子" note="骰子的點有固定的排法：3 是 2 再加中間一點，5 是 4 再加中間一點。">
        <div className="studio-row">
          {[1, 2, 3, 4, 5, 6].map((v) => (
            <Cell key={v} white caption={<span className="num">{v}</span>}>
              <Dice value={v} />
            </Cell>
          ))}
        </div>
      </Block>
      <Block title="錢幣" note="大小照真的錢幣比例：1 元最小，50 元最大。不只看顏色，也看大小和數字。">
        <div className="studio-row" style={{ alignItems: 'flex-end' }}>
          {COIN_VALUES.map((v) => (
            <Cell key={v} white caption={<span className="num">{v}</span>}>
              <Coin value={v} size={88} />
            </Cell>
          ))}
        </div>
      </Block>
      <Block title="小籠包蒸籠" note="一籠小籠包剛好 10 顆，排成兩排五個，就像十格板。三籠疊在一起就是 30 顆。">
        <div className="studio-row">
          {[0, ...NUMS].map((n) => (
            <Cell key={n} white caption={<span className="num">{n}</span>}>
              <SteamerBasket count={n} unit={20} />
            </Cell>
          ))}
        </div>
        <div className="studio-row" style={{ alignItems: 'flex-end' }}>
          <Cell white caption={<span className="num">30</span>}>
            <SteamerStack stack={3} unit={20} />
          </Cell>
          <Cell white caption={<span className="num">10 + 10 + 10</span>}>
            <div style={{ display: 'flex', gap: 8 }}>
              <SteamerBasket count={10} unit={20} />
              <SteamerBasket count={10} unit={20} />
              <SteamerBasket count={10} unit={20} />
            </div>
          </Cell>
        </div>
      </Block>
      <Block title="螢火蟲" note="亮的螢火蟲五隻一排，一眼就看得出有幾隻；暗的只畫外框。">
        <Night>
          {NUMS.map((n) => (
            <figure key={n} style={{ margin: 0, display: 'grid', justifyItems: 'center', gap: 6 }}>
              <FireflyGroup lit={n} unit={18} />
              <figcaption className="num" style={{ color: NEUTRAL.surface, fontWeight: 800 }}>
                {n}
              </figcaption>
            </figure>
          ))}
        </Night>
      </Block>
      <Block title="荷葉" note="換了場景，數學的樣子不變：荷葉上的十格板和白紙上的一樣。">
        <div style={{ background: SCENE.pond, borderRadius: 24, padding: 20, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
          <LilyPad a={7} />
          <LilyPad a={4} b={3} />
          <LilyPad frame={false} unit={14} />
        </div>
      </Block>
    </div>
  );
}

export const showcase: Showcase = {
  id: 'manipulatives',
  title: '數學教具',
  order: 30,
  Component: ManipulativesShowcase,
};
