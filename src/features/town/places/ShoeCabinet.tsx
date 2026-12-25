import { Button } from '../../../components/accessibility/Button';
import { ChoiceGroup, Segmented } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { PAIRS_PER_SHELF, describeShoes, newShoeCount, shelvesFor, shoeOptions, type ShoeSize } from '../townLogic';
import { useTown } from '../townProgress';
import { Shoe } from '../art';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { SHOES_FINDING } from '../../world/pieceFindings';

interface CabinetState {
  size: ShoeSize;
  shoes: number;
  placed: number;
  selected: string | null;
  confirmed: string | null;
  hint: boolean;
  tidied: boolean;
}
const fresh = (size: ShoeSize): CabinetState => ({ size, shoes: newShoeCount(size), placed: 0, selected: null, confirmed: null, hint: false, tidied: false });
/** fixed, gentle tilts so the floor looks messy but never jumps around */
const TILT = [-8, 6, -3, 9, -6, 4, -10, 7, -2, 5];

/**
 * 鞋櫃整理: put shoes away pair by pair (5 pairs fill a shelf = 10 shoes),
 * then say how many shoes there are. Counting by twos, and the lonely
 * last shoe shows odd and even. The skip-count labels appear only as a
 * hint or after answering, so the picture never gives the total away.
 */
export default function ShoeCabinet() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [s, setS] = usePersistentState<CabinetState>('town:shoes', () => fresh('small'));
  const piece = usePieces('town', 'shoes');
  const floor = s.shoes - s.placed * 2;
  const asking = floor < 2;
  const correct = s.confirmed !== null && s.confirmed === String(s.shoes);
  const showCounts = s.hint || correct;
  const slots = shelvesFor(s.size) * PAIRS_PER_SHELF;

  const confirm = () => {
    if (s.selected === null) return;
    const ok = s.selected === String(s.shoes);
    const next = { ...s, confirmed: s.selected };
    if (ok && !s.tidied) {
      next.tidied = true;
      helpOut('shoes');
      playChime(settings.soundEffects);
    }
    setS(next);
  };

  const message = correct
    ? describeShoes(s.shoes)
    : s.confirmed !== null && s.confirmed === s.selected
      ? '再數數看。可以按「提示」，兩隻兩隻數，最後看看有沒有一隻沒有伴。'
      : asking
        ? '鞋子都收好了！鞋子一共有幾隻？'
        : s.placed === 0
          ? '地上好亂！一次拿一雙，把鞋子放進鞋櫃。'
          : '一雙一雙放進去。';

  if (piece.ended) return <PieceEnd piece={piece} finding={SHOES_FINDING} />;
  return (
    <Stage label="鞋櫃整理" className="town-scene town-shoes">
      <Segmented<ShoeSize>
        scanGroup="tools"
        legend="要整理哪一個鞋櫃？"
        value={s.size}
        onChange={(size) => setS(fresh(size))}
        options={[
          { value: 'small', label: '小鞋櫃' },
          { value: 'big', label: '大鞋櫃' },
        ]}
      />

      <div className="shoe-cabinet" role="img" aria-label={`鞋櫃裡有 ${s.placed} 雙鞋`}>
        {Array.from({ length: shelvesFor(s.size) }, (_, shelf) => (
          <div key={shelf} className="shoe-cabinet__shelf">
            {Array.from({ length: PAIRS_PER_SHELF }, (_, k) => {
              const idx = shelf * PAIRS_PER_SHELF + k;
              const filled = idx < s.placed;
              return (
                <div key={k} className={`shoe-slot ${filled ? 'is-filled' : ''}`}>
                  {filled && (
                    <span className="shoe-slot__pair">
                      <Shoe left size={42} />
                      <Shoe size={42} />
                    </span>
                  )}
                  {filled && showCounts && <span className="shoe-slot__count num">{(idx + 1) * 2}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="shoe-floor" role="img" aria-label={floor === 0 ? '地上沒有鞋子了' : floor === 1 ? '地上還有 1 隻鞋，沒有伴' : '地上還有鞋子'}>
        {Array.from({ length: floor }, (_, i) => (
          <span key={i} className="shoe-floor__shoe">
            <Shoe left={i % 2 === 0} size={40} tilt={TILT[i % TILT.length]} />
          </span>
        ))}
        {floor === 1 && showCounts && <span className="shoe-floor__plus num">+1</span>}
      </div>

      <FrogSays mood={correct ? 'happy' : s.confirmed !== null && !correct ? 'thinking' : 'default'} size={56} live>
        {message}
      </FrogSays>

      {!asking && (
        <div className="move-buttons">
          <Button label="拿出一雙" icon="arrow-left" variant="secondary" disabled={s.placed === 0} onClick={() => setS({ ...s, placed: s.placed - 1 })} />
          <Button label="放進一雙" iconAfter="arrow-right" variant="primary" size="lg" disabled={floor < 2 || s.placed >= slots} onClick={() => setS({ ...s, placed: s.placed + 1 })} />
        </div>
      )}

      {asking && (
        <div className="choice-task">
          <ChoiceGroup
            legend="鞋子一共有幾隻？"
            options={shoeOptions(s.shoes).map((n) => ({ value: String(n), label: String(n), speak: `${n} 隻`, numeric: true }))}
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
          <Button label={piece.last ? '完成這一小段' : '下一個鞋櫃'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.size)))} />
        ) : (
          <>
            {s.placed > 0 && <Button label="提示" icon="hint" variant="secondary" disabled={s.hint} onClick={() => setS({ ...s, hint: true })} />}
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!correct && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一堆鞋子" icon="swap" onClick={() => setS(fresh(s.size))} />
        </div>
      )}
    </Stage>
  );
}

