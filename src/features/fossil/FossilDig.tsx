import { Button } from '../../components/accessibility/Button';
import { ChoiceGroup, Segmented } from '../../components/accessibility/Controls';
import { FrogSays } from '../../components/branding/Brand';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { playChime } from '../../components/speech/sfx';
import { useSettings } from '../settings/SettingsContext';
import { Stage, usePersistentState } from '../toolbox/activityKit';
import { BOX, DINOS, DIRT_PATCHES, boneLayout, boneOptions, boxesFor, describeBones, digHint, dinoFor, museumLit, newBoneCount, patchOf, type DigLevel } from './fossilLogic';
import { BonePiece, DirtPatch, Fossil } from './fossilArt';
import { usePieces } from '../world/usePieces';
import { PieceEnd } from '../world/PieceEnd';
import { FOSSIL_FINDING } from '../world/pieceFindings';
import './fossil.css';

interface DigState {
  level: DigLevel;
  bones: number;
  seed: number;
  /** dirt patches still on the site (brushed away left to right) */
  dirt: number;
  packed: number;
  selected: string | null;
  confirmed: string | null;
  hint: boolean;
  /** digs finished (the museum) */
  found: number;
  /** dinosaur of this dig (revealed at the end) */
  dino: number;
}

const newDig = (level: DigLevel, found: number): Omit<DigState, 'found'> & { found: number } => ({
  level,
  bones: newBoneCount(level),
  seed: Math.floor(Math.random() * 1e9) + 1,
  dirt: DIRT_PATCHES,
  packed: 0,
  selected: null,
  confirmed: null,
  hint: false,
  found,
  dino: dinoFor(found),
});

/**
 * 恐龍化石挖掘: brush the dirt away (one press per patch), pack the bones ten
 * to a box, say how many. Then the bones turn out to be a dinosaur that goes
 * to the museum. Nothing on screen states the total before the answer.
 */
export default function FossilDig() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<DigState>('play:fossil', () => newDig('one', 0));
  const piece = usePieces('classic', 'fossil');
  const layout = boneLayout(s.seed, s.bones);
  const onGround = s.bones - s.packed;
  const brushed = DIRT_PATCHES - s.dirt;
  const phase = s.dirt > 0 ? 'dig' : onGround > 0 ? 'pack' : 'ask';
  const correct = s.confirmed !== null && s.confirmed === String(s.bones);
  const wrong = s.confirmed !== null && s.confirmed === s.selected && !correct;
  const dinoName = DINOS[s.dino];

  const message = correct
    ? `${describeBones(s.bones)}你挖到的骨頭拼起來，是${dinoName}！送到博物館了。`
    : wrong
      ? '再看一看化石箱。可以按「提示」。'
      : phase === 'dig'
        ? brushed === 0
          ? '挖掘場上蓋著泥土。按「刷一刷」，把泥土刷乾淨，看看下面有什麼。'
          : `還有 ${s.dirt} 塊泥土，繼續刷一刷。`
        : phase === 'pack'
          ? s.packed === 0
            ? '挖到好多骨頭！把骨頭放進化石箱，一格放一根。'
            : '一根一根放進去。'
          : '骨頭都裝好了。一共挖到幾根骨頭？';

  const confirm = () => {
    if (s.selected === null) return;
    const ok = s.selected === String(s.bones);
    if (ok) playChime(settings.soundEffects);
    setS({ ...s, confirmed: s.selected, found: ok && !correct ? s.found + 1 : s.found });
  };

  if (piece.ended) return <PieceEnd piece={piece} finding={FOSSIL_FINDING[s.level]} />;
  return (
    <Stage label="恐龍化石挖掘" className="fossil-game">
      <Segmented<DigLevel>
        scanGroup="tools"
        legend="要挖多少骨頭？"
        value={s.level}
        onChange={(level) => setS(newDig(level, s.found))}
        options={[
          { value: 'one', label: '裝一箱' },
          { value: 'two', label: '裝兩箱' },
        ]}
      />
      <Museum found={s.found} />

      {correct ? (
        <figure className="fossil-reveal">
          <Fossil index={s.dino} className="fossil-reveal__art" assemble />
          <figcaption>
            <Zh>{`${dinoName}化石`}</Zh>
          </figcaption>
        </figure>
      ) : phase === 'ask' ? null : (
        <div
          className="fossil-site"
          role="img"
          aria-label={phase === 'dig' ? `挖掘場，還有 ${s.dirt} 塊泥土` : onGround > 0 ? '挖掘場，地上還有骨頭' : '挖掘場，地上沒有骨頭了'}
        >
          {layout.slice(0, onGround).map((b, i) => (
            <span key={i} className={`fossil-site__bone ${patchOf(b.x) < brushed ? '' : 'is-buried'}`} style={{ left: `${b.x}%`, top: `${b.y}%` }}>
              <BonePiece dino={s.dino} k={s.bones - 1 - i} size={58} rot={Math.round(b.rot / 3)} />
            </span>
          ))}
          {Array.from({ length: DIRT_PATCHES }, (_, i) => (
            <span key={i} className={`fossil-site__dirt ${i < brushed ? 'is-gone' : ''}`} style={{ left: `${(i * 100) / DIRT_PATCHES - 3}%` }}>
              <DirtPatch index={i} />
            </span>
          ))}
        </div>
      )}

      {phase !== 'dig' && <Boxes count={boxesFor(s.level)} packed={s.packed} dino={s.dino} />}

      <FrogSays mood={correct ? 'happy' : wrong ? 'thinking' : 'default'} size={56} live>
        {message}
      </FrogSays>
      {s.hint && !correct && (
        <p className="fossil-hint" role="note">
          <Zh speak>{digHint(s.level)}</Zh>
        </p>
      )}

      {phase === 'dig' && (
        <div className="tool-actions">
          <Button label="刷一刷" variant="primary" size="lg" onClick={() => setS({ ...s, dirt: s.dirt - 1 })} />
        </div>
      )}
      {phase === 'pack' && (
        <div className="fossil-pack">
          <Button label="拿出一根" icon="arrow-left" variant="secondary" disabled={s.packed === 0} onClick={() => setS({ ...s, packed: s.packed - 1 })} />
          <div className="fossil-pack__in">
            <Button label="放進一根" iconAfter="arrow-right" variant="primary" size="lg" onClick={() => setS({ ...s, packed: s.packed + 1 })} />
            <Button label="放進五根" iconAfter="arrow-right" variant="secondary" disabled={onGround < 5} onClick={() => setS({ ...s, packed: s.packed + 5 })} />
          </div>
        </div>
      )}
      {phase === 'ask' && (
        <div className="choice-task">
          <ChoiceGroup
            legend="一共挖到幾根骨頭？"
            options={boneOptions(s.bones, s.level).map((n) => ({ value: String(n), label: String(n), speak: `${n} 根`, numeric: true }))}
            selected={s.selected}
            onSelect={(v) => setS({ ...s, selected: v })}
            disabled={correct}
            columns={3}
            feedbackFor={s.confirmed !== null && s.confirmed === s.selected ? { value: s.confirmed, correct } : null}
          />
          {!correct && (
            <div className="choice-task__actions">
              <Button label="重新選" icon="reselect" variant="ghost" disabled={s.selected === null} onClick={() => setS({ ...s, selected: null, confirmed: null })} />
              <Button label="確定" icon="check" variant="primary" size="lg" disabled={s.selected === null || s.selected === s.confirmed} onClick={confirm} />
            </div>
          )}
        </div>
      )}

      <div className="tool-actions">
        {correct ? (
          <Button label={piece.last ? '完成這一小段' : '再挖一次'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(newDig(s.level, s.found)))} />
        ) : (
          <>
            {phase === 'ask' && <Button label="提示" icon="hint" variant="secondary" disabled={s.hint} onClick={() => setS({ ...s, hint: true })} />}
            {phase === 'pack' && s.packed > 0 && <Button label="全部拿出來" icon="undo" onClick={() => setS({ ...s, packed: 0 })} />}
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!correct && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一個挖掘場" icon="swap" onClick={() => setS(newDig(s.level, s.found))} />
        </div>
      )}
    </Stage>
  );
}

/** Ten-frame boxes (2 × 5, top row first). Each cell is a list item so screen readers can count too. */
function Boxes({ count, packed, dino }: { count: number; packed: number; dino: number }) {
  return (
    <div className="fossil-boxes">
      {Array.from({ length: count }, (_, b) => (
        <ul key={b} className="fossil-box list-plain" aria-label={count > 1 ? `第 ${b + 1} 個化石箱` : '化石箱'}>
          {Array.from({ length: BOX }, (_, c) => {
            const filled = b * BOX + c < packed;
            return (
              <li key={c} className={`fossil-box__cell ${filled ? 'is-filled' : ''}`}>
                {filled && <BonePiece dino={dino} k={b * BOX + c} size={42} />}
                <span className="sr-only">{filled ? '骨頭' : '空格'}</span>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

function Museum({ found }: { found: number }) {
  const lit = museumLit(found);
  return (
    <div className="fossil-museum">
      <h2 className="fossil-museum__title">
        <Zh>{lit === DINOS.length ? '博物館的恐龍都到齊了！' : '我的恐龍博物館'}</Zh>
      </h2>
      <ul className="fossil-museum__list list-plain">
        {DINOS.map((d, i) => {
          const on = i < lit;
          return (
            <li key={d} className={`fossil-museum__item ${on ? 'is-on' : ''}`} data-speak={`${d}，${on ? '在博物館裡' : '還沒挖到'}`} data-speak-kind="ui">
              <span className="fossil-museum__frame">{on ? <Fossil index={i} /> : <span aria-hidden="true">?</span>}</span>
              <Zh>{d}</Zh>
              <span className="sr-only">{on ? '在博物館裡' : '還沒挖到'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
