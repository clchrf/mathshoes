// Studio section: place badges, activity backdrops (landscape + portrait with
// the safe stage outlined) and the world map with HTML labels on top.
import type { ReactNode } from 'react';
import type { Showcase } from '../../app/studio/showcase';
import { Zh } from '../zhuyin/ZhuyinText';
import { PlaceBadge } from './PlaceBadge';
import { BACKDROPS, PLACES, WORLD_MAP_SPOTS, type BackdropId } from './places';
import { SceneBackdrop } from './SceneBackdrop';
import { WorldMap } from './WorldMap';
import './scenes.showcase.css';

const BACKDROP_NAMES: Record<BackdropId, string> = {
  pond: '池塘步道',
  night: '螢火蟲夜空',
  warehouse: '熊熊倉庫',
  garden: '規律花園',
  town: '小鎮街道',
};

function Block({ note, children }: { note: string; children: ReactNode }) {
  return (
    <div className="scenes-block">
      <p className="studio-note">
        <Zh>{note}</Zh>
      </p>
      {children}
    </div>
  );
}

/** A device-sized frame, drawn at `scale` so it fits the studio column. */
function Frame({ w, h, scale, children }: { w: number; h: number; scale: number; children: ReactNode }) {
  return (
    <div className="scenes-frame" style={{ width: w * scale, height: h * scale }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}

function ScenesShowcase() {
  return (
    <>
      <Block note="六個地方：每個都有自己的形狀和底色。不認得字，也一眼分得出來；變成灰色也分得出來。">
        <div className="scenes-badges">
          {PLACES.map((p) => (
            <figure className="scenes-badge" key={p.id}>
              <PlaceBadge place={p.id} size={176} />
              <figcaption>
                <Zh>{p.name}</Zh>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="scenes-row">
          {PLACES.map((p) => (
            <PlaceBadge key={p.id} place={p.id} size={72} />
          ))}
        </div>
        <div className="scenes-row scenes-row--gray">
          {PLACES.map((p) => (
            <PlaceBadge key={p.id} place={p.id} size={72} />
          ))}
        </div>
      </Block>

      <Block note="活動背景：只在上下兩條細帶放一點線索，中間虛線框是安靜的舞台，題目和教具放在這裡。電腦橫放和手機直放都一樣。">
        {BACKDROPS.map((id) => (
          <div className="scenes-backdrop-row" key={id}>
            <p className="scenes-backdrop-name">
              <Zh>{BACKDROP_NAMES[id]}</Zh>
            </p>
            <div className="scenes-frames">
              <Frame w={1200} h={700} scale={0.5}>
                <SceneBackdrop scene={id} showStage />
              </Frame>
              <Frame w={390} h={800} scale={0.4375}>
                <SceneBackdrop scene={id} showStage />
              </Frame>
            </div>
          </div>
        ))}
      </Block>

      <Block note="地圖：池塘在中間，步道從左到右走到荷葉；小鞋店在池塘上方，四個地方在四個角落。名字是網頁文字，不畫在圖裡。">
        <div className="scenes-map">
          <WorldMap width={640} />
          {PLACES.map((p) => (
            <span
              key={p.id}
              className="scenes-map__label"
              style={{ left: `${WORLD_MAP_SPOTS[p.id].x}%`, top: `${WORLD_MAP_SPOTS[p.id].below}%` }}
            >
              <Zh>{p.name}</Zh>
            </span>
          ))}
        </div>
      </Block>
    </>
  );
}

export const showcase: Showcase = { id: 'scenes', title: '場景與地點', order: 50, Component: ScenesShowcase };
