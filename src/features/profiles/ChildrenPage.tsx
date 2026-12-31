// 家長角落 › 孩子和示範 (behind 大人確認, like everything in the corner):
// add a child, remove a child and their records, and 大人示範 (nothing is
// recorded). A child is an animal: there is no name field anywhere, nothing
// to type.
import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { ANIMALS, AnimalHead, type AnimalId } from './animals';
import { animalName, freeAnimals, MAX_CHILDREN } from './profiles';
import { useProfiles } from './ProfilesContext';
import './profiles.css';

/** Choose one animal (a setting, not an answer: a plain radio, no 確定 step). */
function AnimalRadios({ legend, value, options, onChange }: { legend: string; value: AnimalId | null; options: readonly AnimalId[]; onChange: (a: AnimalId) => void }) {
  const name = useId();
  return (
    <fieldset className="segmented animal-radios">
      <legend className="segmented__legend">
        <Zh>{legend}</Zh>
      </legend>
      <div className="segmented__options animal-radios__options">
        {ANIMALS.filter((a) => options.includes(a.id)).map((a) => {
          const on = a.id === value;
          return (
            <label key={a.id} className="segmented__option animal-radios__option" data-speak={a.name} data-speak-kind="ui" data-animal={a.id}>
              <input type="radio" className="sr-only" name={name} value={a.id} checked={on} onChange={() => onChange(a.id)} />
              <span className="segmented__box animal-radios__box">
                <AnimalHead animal={a.id} size={44} />
                <Zh>{a.name}</Zh>
                {on && <Icon name="check" size={20} />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function AddChild({ onDone }: { onDone: (added: AnimalId | null) => void }) {
  const { children, add } = useProfiles();
  const first = children.length === 0;
  const [firstAnimal, setFirstAnimal] = useState<AnimalId | null>(null);
  const [animal, setAnimal] = useState<AnimalId | null>(null);
  const taken = first ? (firstAnimal ? [firstAnimal] : []) : children.map((c) => c.animal);
  const free = ANIMALS.map((a) => a.id).filter((a) => !taken.includes(a));
  const ready = !!animal && (!first || !!firstAnimal) && animal !== firstAnimal;
  return (
    <div className="stack gu-children__add" data-scan-block="加一個孩子">
      {first && (
        <>
          <p>
            <Zh>先幫已經在用的孩子選一隻小動物。他的學習紀錄和設定都會留著，不會改變。</Zh>
          </p>
          <AnimalRadios
            legend="已經在用的孩子選哪一隻？"
            value={firstAnimal}
            options={ANIMALS.map((a) => a.id)}
            onChange={(a) => {
              setFirstAnimal(a);
              if (animal === a) setAnimal(null);
            }}
          />
        </>
      )}
      <AnimalRadios legend="新的孩子選哪一隻？" value={animal} options={free} onChange={setAnimal} />
      <p className="muted">
        <Zh>新的孩子從頭開始，用預設的學習設定。</Zh>
      </p>
      <div className="row">
        <Button label="取消" onClick={() => onDone(null)} />
        <Button
          label="加進來"
          variant="primary"
          disabled={!ready}
          disabledSpeak={first ? '先幫兩個孩子都選一隻小動物。' : '先選一隻小動物。'}
          onClick={() => {
            if (animal && add(animal, firstAnimal ?? undefined)) onDone(animal);
          }}
        />
      </div>
    </div>
  );
}

function ChildrenPanel() {
  const { children, current, remove, mode } = useProfiles();
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const titleId = useId();
  const askingChild = children.find((c) => c.id === asking) ?? null;

  if (mode === 'demo') {
    return (
      <section className="panel stack" aria-labelledby={titleId}>
        <h2 id={titleId}>
          <Zh>這台裝置的孩子</Zh>
        </h2>
        <p>
          <Zh>現在是大人示範。結束示範以後，才能加入或刪除孩子。</Zh>
        </p>
      </section>
    );
  }

  return (
    <section className="panel stack gu-children" aria-labelledby={titleId}>
      <h2 id={titleId}>
        <Zh>這台裝置的孩子</Zh>
      </h2>
      {children.length === 0 ? (
        <p>
          <Zh>現在這台裝置上只有一個孩子的紀錄，打開網站時不會問「誰要玩？」。</Zh>
        </p>
      ) : (
        <ul className="list-plain gu-children__list">
          {children.map((c) => {
            const name = animalName(c.animal);
            return (
              <li key={c.id} className="gu-children__item" data-child={c.animal}>
                <AnimalHead animal={c.animal} size={56} />
                <span className="gu-children__name">
                  <Zh>{name}</Zh>
                  {current?.id === c.id && (
                    <span className="muted gu-children__now">
                      <Zh>（現在在玩）</Zh>
                    </span>
                  )}
                </span>
                {children.length > 1 && (
                  <Button
                    label={`刪除${name}的紀錄`}
                    icon="close"
                    variant="ghost"
                    onClick={() => {
                      setAsking(c.id);
                      setAdding(false);
                      setSaid(null);
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {askingChild && (
        <div className="confirm-box stack" role="alert">
          <p>
            <Zh>{`確定要刪除${animalName(askingChild.animal)}的紀錄嗎？`}</Zh>
          </p>
          <p>
            <Zh>{`${animalName(askingChild.animal)}在這台裝置上的學習紀錄、探險結果、能力地圖、今天的冒險、一題一頁的題目和學習設定都會刪掉，不能復原。其他孩子的紀錄不會改變。`}</Zh>
          </p>
          <div className="row">
            <Button label="取消" onClick={() => setAsking(null)} />
            <Button
              label="確定刪除"
              variant="primary"
              onClick={() => {
                const gone = animalName(askingChild.animal);
                if (remove(askingChild.id)) setSaid(`${gone}的紀錄已經刪除了。`);
                setAsking(null);
              }}
            />
          </div>
        </div>
      )}

      {adding ? (
        <AddChild
          onDone={(added) => {
            setAdding(false);
            if (added) setSaid(`加好了：${animalName(added)}。下次打開網站時，會先問「誰要玩？」。`);
          }}
        />
      ) : (
        children.length < MAX_CHILDREN &&
        !askingChild && (
          <div className="row">
            <Button
              label={children.length === 0 ? '加一個孩子' : '再加一個孩子'}
              icon="parent"
              onClick={() => {
                setAdding(true);
                setSaid(null);
              }}
            />
          </div>
        )
      )}
      {children.length >= MAX_CHILDREN && freeAnimals(children).length === 0 && (
        <p className="muted">
          <Zh>每一隻小動物都有孩子了。</Zh>
        </p>
      )}
      {said && (
        <p role="status">
          <Zh>{said}</Zh>
        </p>
      )}
    </section>
  );
}

function DemoPanel() {
  const { mode, startDemo, endDemo } = useProfiles();
  const navigate = useNavigate();
  const titleId = useId();
  return (
    <section className="panel stack" aria-labelledby={titleId}>
      <h2 id={titleId}>
        <Zh>大人示範（不會記錄）</Zh>
      </h2>
      <p>
        <Zh>在孩子面前示範活動時用。示範從頭開始、用預設的學習設定；示範時做的每一件事都不會記錄，也不會改到任何孩子的紀錄或設定。</Zh>
      </p>
      <p>
        <Zh>示範的時候，畫面最上面一直會有「大人示範中，不會記錄」。重新整理會重新開始示範；按「結束示範」就回到孩子。</Zh>
      </p>
      <div className="row">
        {mode === 'demo' ? (
          <Button label="結束示範" icon="close" onClick={endDemo} />
        ) : (
          <Button
            label="開始大人示範"
            icon="eye"
            onClick={() => {
              // the demo starts at the pond, like a new child
              navigate('/');
              startDemo();
            }}
          />
        )}
      </div>
    </section>
  );
}

export function ChildrenPage() {
  return (
    <div className="stack-lg">
      <div className="gu-intro">
        <h1>
          <Zh>幾個孩子一起用</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>兄弟姊妹或幾個學生用同一台裝置時，每個孩子選一隻小動物，學習紀錄和學習設定就分開存。打開網站時會先問「誰要玩？」，孩子按自己的小動物就可以玩；想換人時，按上方的小動物。</Zh>
        </p>
        <p className="gu-lead">
          <Zh>不用打名字，也不會存名字、照片或年齡。紀錄只存在這台裝置，不會傳到網路上。</Zh>
        </p>
      </div>
      <ChildrenPanel />
      <DemoPanel />
    </div>
  );
}
