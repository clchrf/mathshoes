import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { FrogSays } from '../../components/branding/Brand';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { removeKey } from '../../engine/persistence/storage';
import { getWidget } from '../learning/widgets/registry';
import { DoneBar } from '../world/DoneBar';
import { activityFor } from '../../world/activities';
import { ActivityExit, ActivityHeader, ActivityIndex, ItemNotFound, Stage, usePersistentState, useRecordRecent } from '../toolbox/activityKit';
import { LAB_ITEMS, type LabItem } from './labItems';
import { OddEvenView } from './OddEvenView';
import './lab.css';

const BACK = { backTo: '/lab', backLabel: '回到實驗室' };
const stateKey = (id: string) => `lab:${id}`;

/** Renders a registered widget in lab mode, with its state saved per item. */
function WidgetActivity({ item, widget, props }: { item: LabItem; widget: string; props: Record<string, unknown> }) {
  const [state, setState] = usePersistentState<Record<string, unknown> | null>(stateKey(item.id), null);
  const Widget = getWidget(widget);
  if (!Widget) {
    return (
      <p className="lab-pending" data-speak="這個實驗還在準備中，先試試其他實驗吧。" data-speak-kind="content">
        <Zh>這個實驗還在準備中，先試試其他實驗吧。</Zh>
      </p>
    );
  }
  return <Widget mode="lab" props={props} state={state ?? undefined} setState={setState} hintLevel={0} />;
}

function LabItemView({ item }: { item: LabItem }) {
  // The activity remounts with a new key on reset so it re-reads fresh state.
  const [version, setVersion] = useState(0);
  const reset = () => {
    removeKey(stateKey(item.id));
    setVersion((v) => v + 1);
  };
  return (
    <>
      <ActivityHeader title={item.title} purpose={item.purpose} onReset={reset} done={<DoneBar activity={activityFor('lab', item.id)} />} />
      <FrogSays mood="thinking" size={64}>
        {item.question}
      </FrogSays>
      <Stage label={item.title} className="lab-stage">
        {item.activity.kind === 'widget' ? (
          <WidgetActivity key={version} item={item} widget={item.activity.widget} props={item.activity.props} />
        ) : (
          <OddEvenView key={version} storageKey={stateKey(item.id)} />
        )}
      </Stage>
      <ActivityExit {...BACK} />
    </>
  );
}

/**
 * 數學實驗室: free manipulation, no scores, no single required way to play.
 * Items come from labItems.ts.
 */
export function LabPage() {
  const { itemId } = useParams();
  const item = itemId ? LAB_ITEMS.find((i) => i.id === itemId) : undefined;
  useRecordRecent('lab', item?.id, item?.title, `/lab/${itemId ?? ''}`);

  if (!itemId) {
    return (
      <main id="main" className="page activity activity--lab">
        <ActivityIndex
          title="數學實驗室"
          intro="這裡沒有對錯，也沒有分數。動手試試看，說說你發現了什麼。"
          listLabel="數學實驗"
          entries={LAB_ITEMS.map((i) => ({ id: i.id, title: i.title, description: i.purpose, tag: i.tag, path: `/lab/${i.id}` }))}
        />
      </main>
    );
  }

  return (
    <main id="main" className="page activity activity--lab">
      {item ? <LabItemView key={item.id} item={item} /> : <ItemNotFound {...BACK} />}
    </main>
  );
}
