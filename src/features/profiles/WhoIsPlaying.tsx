// 「誰要玩？」: when two or more children share the device, each tab starts
// here (any address: the child goes straight on to it after choosing), and the
// animal in the top bar opens it again to switch (ChildSwitch). No name, no
// adult check: a child chooses their animal and plays. The animals are big
// buttons in the same order every time; they are the first stop for the keys
// and for one-key scanning (data-scan-start). Choosing goes straight on.
import { useEffect, useRef, type Ref } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { HostLine } from '../world/HostLine';
import { AnimalHead } from './animals';
import { animalName, type ChildProfile } from './profiles';
import { useProfiles } from './ProfilesContext';
import './profiles.css';

export const WHO_LINE = '誰要玩？';

function AnimalChoices({ list, current, onChoose }: { list: readonly ChildProfile[]; current?: string; onChoose: (id: string) => void }) {
  return (
    <ul className="who-plays__list list-plain" data-scan-start="">
      {list.map((c) => {
        const name = animalName(c.animal);
        const now = c.id === current;
        return (
          <li key={c.id}>
            <button
              type="button"
              className="who-plays__pick"
              data-child={c.animal}
              aria-current={now ? 'true' : undefined}
              onClick={() => onChoose(c.id)}
              data-speak={now ? `${name}，現在是你` : name}
              data-speak-kind="ui"
            >
              <AnimalHead animal={c.animal} size={96} className="who-plays__head" />
              <span className="who-plays__name">
                <Zh>{name}</Zh>
              </span>
              {now && (
                <span className="who-plays__now">
                  <Icon name="check" size={18} />
                  <Zh words>{'現在 是你'}</Zh>
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The page every tab starts on while nobody is chosen yet (mode 'picking'). */
export function WhoIsPlayingPage() {
  const { children, choose } = useProfiles();
  return (
    <main id="main" className="page who-plays">
      <h1 className="sr-only">{WHO_LINE}</h1>
      <HostLine host="frog" text={WHO_LINE} size={72} className="who-plays__ask" />
      <AnimalChoices list={children} onChoose={choose} />
    </main>
  );
}

/** Opened from the animal in the top bar: switch to another child, or 不換了. The page under it stays as it was. */
export function WhoIsPlayingDialog() {
  const { children, current, pickerOpen, closePicker, choose } = useProfiles();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (pickerOpen && !d.open) d.showModal?.();
    else if (!pickerOpen && d.open) d.close();
  }, [pickerOpen]);
  const pick = (id: string) => {
    // another child starts at the pond, not in the middle of someone else's
    // game; a grown-up looking at the records stays where they are
    if (id !== current?.id && !/^\/grownups(\/|$)/.test(pathname)) navigate('/');
    choose(id);
  };
  return (
    <dialog
      ref={ref}
      className="who-dialog"
      aria-labelledby="who-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        closePicker();
      }}
    >
      {pickerOpen && (
        <div className="stack who-plays who-plays--dialog">
          <h2 id="who-dialog-title" className="sr-only">
            {WHO_LINE}
          </h2>
          <HostLine host="frog" text={WHO_LINE} size={56} className="who-plays__ask" />
          <AnimalChoices list={children} current={current?.id} onChoose={pick} />
          <div className="who-plays__back">
            <Button label="不換了" icon="arrow-left" variant="quiet" settle="leave" onClick={closePicker} />
          </div>
        </div>
      )}
    </dialog>
  );
}

/** The small animal in the top bar: who is playing now; pressing it asks 「誰要玩？」 again. */
export function ChildSwitch() {
  const { current, openPicker } = useProfiles();
  if (!current) return null;
  const name = animalName(current.animal);
  return (
    <button
      type="button"
      className="btn btn--secondary btn--md btn--icon child-switch"
      onClick={openPicker}
      data-speak={`現在是${name}。換人玩`}
      data-speak-kind="ui"
      data-child={current.animal}
      title={`換人玩（現在是${name}）`}
    >
      <AnimalHead animal={current.animal} size={36} />
      <span className="sr-only">{`換人玩（現在是${name}）`}</span>
      <span className="btn__icon-label" aria-hidden="true">
        <Zh>換人</Zh>
      </span>
    </button>
  );
}

/** 家長角落 with two or more children (or 大人示範): whose records these pages show. */
export function WhoseRecords({ className }: { className?: string }) {
  const { shared, current, mode } = useProfiles();
  if (mode === 'demo')
    return (
      <div className={className}>
        <p className="whose-records">
          <Zh>大人示範中：這裡看到的是示範的紀錄，從頭開始，不會存下來。</Zh>
        </p>
      </div>
    );
  if (!shared || !current) return null;
  const name = animalName(current.animal);
  return (
    <div className={className}>
      <p className="whose-records">
        <AnimalHead animal={current.animal} size={40} />
        <Zh>{`這裡看到的是${name}的紀錄和設定。要看別的孩子，按最上面的小動物換人。`}</Zh>
      </p>
    </div>
  );
}

/** 大人示範: always in sight while it is on; nothing is recorded. */
export function DemoNote({ noteRef }: { noteRef?: Ref<HTMLDivElement> }) {
  const { endDemo } = useProfiles();
  return (
    <div className="demo-note" role="status" ref={noteRef}>
      <span className="demo-note__text">
        <Icon name="eye" size={22} />
        <Zh words>{'大人示範中， 不會記錄'}</Zh>
      </span>
      <Button label="結束示範" icon="close" variant="ghost" settle="leave" onClick={endDemo} />
    </div>
  );
}
