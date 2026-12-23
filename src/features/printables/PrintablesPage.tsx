// 列印 (家長角落 › print): the index of printables and each printable page
// at /grownups/print/:sheetId. Everything is A4 and black-and-white friendly.
import type { ComponentType } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { UiIcon, type UiIconName } from '../../components/icons/UiIcon';
import { BoardGameSheet } from './BoardGameSheet';
import { ShoeCardsSheet } from './ShoeCardsSheet';
import { StorySheetPage } from './StorySheetPage';
import { TenFrameSheet } from './TenFrameSheet';
import { WorksheetPage } from './WorksheetPage';
import '../grownups/grownups.css';
import './printables.css';

interface Printable {
  id: string;
  title: string;
  description: string;
  icon: UiIconName;
  Component: ComponentType;
}

const PRINTABLES: Printable[] = [
  { id: 'path-game', title: '數鞋步道桌遊', description: '一直線的數字步道：1 到 10、1 到 30 或 1 到 100，附上大人看的玩法。', icon: 'footsteps', Component: BoardGameSheet },
  { id: 'shoe-cards', title: '數鞋卡', description: '一號鞋到十號鞋，剪下來排一排、比長短、玩接龍。', icon: 'shoe', Component: ShoeCardsSheet },
  { id: 'ten-frames', title: '十格板', description: '放豆子、瓶蓋或硬幣，一起看出五和十。', icon: 'box', Component: TenFrameSheet },
  { id: 'worksheet', title: '直式學習單', description: '兩位數的直式加法和減法，大方格、可以選提示和答案頁。', icon: 'print', Component: WorksheetPage },
  { id: 'story-problems', title: '故事題學習單', description: '小鎮故事題的紙本版：生活小故事，有長條圖的格子可以畫，再寫算式和答案；可以附答案頁。', icon: 'story', Component: StorySheetPage },
];

export function PrintablesPage() {
  const { sheetId } = useParams();
  if (sheetId) {
    const sheet = PRINTABLES.find((p) => p.id === sheetId);
    if (sheet) return <sheet.Component />;
    return (
      <div className="panel stack">
        <h1>
          <Zh>找不到這張列印</Zh>
        </h1>
        <LinkButton to="/grownups/print" label="回到列印" icon="arrow-left" variant="primary" />
      </div>
    );
  }
  return (
    <div className="stack-lg">
      <div className="gu-intro">
        <h1>
          <Zh>列印</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>印出來在桌上玩。都是 A4 大小，黑白印也看得清楚。</Zh>
        </p>
      </div>
      <ul className="gu-cards list-plain" aria-label="可以列印的東西">
        {PRINTABLES.map((p) => (
          <li key={p.id}>
            <Link className="gu-card" to={`/grownups/print/${p.id}`} data-speak={`${p.title}。${p.description}`} data-speak-kind="ui">
              <span className="gu-card__icon">
                <UiIcon name={p.icon} size={26} />
              </span>
              <span className="gu-card__title">
                <Zh>{p.title}</Zh>
              </span>
              <span className="gu-card__desc">
                <Zh>{p.description}</Zh>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
