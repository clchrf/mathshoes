// Studio section for the UI icon set: every icon at 24 and 48 px, a mixed
// strip to judge optical weight side by side, and the fixed spatial pairs.
import type { ReactNode } from 'react';
import type { Showcase } from '../../app/studio/showcase';
import { Zh } from '../zhuyin/ZhuyinText';
import { ALL_UI_ICONS, UiIcon, type UiIconName } from './UiIcon';
import './icons.showcase.css';

const STRIP: UiIconName[] = ['home', 'map', 'speaker', 'hint', 'eye', 'confirm', 'reselect', 'replay', 'box', 'shoe', 'settings', 'place-garden'];
const PLACES: UiIconName[] = ['place-path', 'place-night', 'place-warehouse', 'place-garden', 'place-town', 'place-shop'];

function Block({ note, children }: { note: string; children: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p className="studio-note">
        <Zh>{note}</Zh>
      </p>
      {children}
    </div>
  );
}

function IconsShowcase() {
  return (
    <>
      <Block note="同一種線條粗細、同樣的留白，放在一起重量一樣。左邊是按鈕裡的實際大小，右邊放大兩倍檢查細節。">
        <div className="icons-grid">
          {ALL_UI_ICONS.map((name) => (
            <figure className="icons-cell" key={name}>
              <div className="icons-cell__pair">
                <UiIcon name={name} size={24} />
                <UiIcon name={name} size={48} />
              </div>
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </Block>

      <Block note="排成一排看看：每個圖示看起來一樣大、一樣重，沒有哪一個特別搶眼。">
        <div className="icons-strip">
          {STRIP.map((n) => (
            <UiIcon key={n} name={n} size={24} />
          ))}
        </div>
        <div className="icons-strip icons-strip--large">
          {STRIP.map((n) => (
            <UiIcon key={n} name={n} size={40} />
          ))}
        </div>
        <div className="icons-strip icons-strip--dark">
          {STRIP.map((n) => (
            <UiIcon key={n} name={n} size={32} />
          ))}
        </div>
      </Block>

      <Block note="方向固定：上一步在左、下一步在右；減少在左、增加在右；關掉的設定都用同一個小叉叉表示。">
        <div className="icons-pairs">
          <div className="icons-pair">
            <span className="icons-btn">
              <UiIcon name="arrow-left" />
            </span>
            <span className="icons-btn icons-btn--primary">
              <UiIcon name="arrow-right" />
            </span>
          </div>
          <div className="icons-pair">
            <span className="icons-btn icons-btn--round">
              <UiIcon name="minus" size={28} />
            </span>
            <span className="icons-btn icons-btn--round">
              <UiIcon name="plus" size={28} />
            </span>
          </div>
          <div className="icons-pair">
            <span className="icons-btn">
              <UiIcon name="reselect" />
            </span>
            <span className="icons-btn icons-btn--primary">
              <UiIcon name="confirm" />
            </span>
          </div>
          <div className="icons-pair">
            <UiIcon name="sound-on" size={32} />
            <UiIcon name="sound-off" size={32} />
            <UiIcon name="motion-on" size={32} />
            <UiIcon name="motion-off" size={32} />
          </div>
        </div>
      </Block>

      <Block note="五個地方和小鞋店：和地圖上的圖畫是同一個樣子，看不懂字也找得到。">
        <div className="icons-strip icons-strip--large">
          {PLACES.map((n) => (
            <UiIcon key={n} name={n} size={48} />
          ))}
        </div>
      </Block>
    </>
  );
}

export const showcase: Showcase = { id: 'icons', title: '圖示', order: 40, Component: IconsShowcase };
