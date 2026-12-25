import { Button } from '../../../components/accessibility/Button';
import { NumberLine } from '../../../components/math/NumberLine';
import { Equation } from '../../../components/math/Equation';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { FROG_JUMP_FINDING } from '../../world/pieceFindings';
import { canJump, demoJump, JUMP_MAX, JUMP_MIN, JUMP_STEPS, jumpExpression, jumpHintAt, jumpPath, newJumpRound, positionAfter } from './logic';

interface JumpState {
  start: number;
  target: number;
  jumps: number[];
  /** 0 = no hint yet, 1–5 = 五級提示 */
  hint?: number;
}
const INITIAL: JumpState = { start: 3, target: 10, jumps: [], hint: 0 };

/**
 * 青蛙跳格子: reach the lily pad exactly with +1, +2, +5 and −1 jumps.
 * The path is written as an expression, so the jumps ARE the addition.
 */
export default function FrogJumpGame() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<JumpState>('play:frogjump', INITIAL);
  const piece = usePieces('classic', 'frogjump');
  const pos = positionAfter(s.start, s.jumps);
  const landed = pos === s.target;
  const hint = s.hint ?? 0;
  const showHint = () => {
    // the first press starts at the level chosen in 設定; level 4 makes ONE jump for the child
    const next = hint === 0 ? Math.max(1, settings.hintStart) : hint + 1;
    const demo = next >= 4 && hint < 4 ? demoJump(pos, s.target) : 0;
    setS({ ...s, hint: next, jumps: demo !== 0 && canJump(pos, demo) ? [...s.jumps, demo] : s.jumps });
  };

  const jump = (d: number) => {
    if (!canJump(pos, d)) return;
    const next = { ...s, jumps: [...s.jumps, d] };
    if (positionAfter(next.start, next.jumps) === s.target) playChime(settings.soundEffects);
    setS(next);
  };

  const status = landed
    ? `剛好跳到 ${s.target}！`
    : s.jumps.length === 0
      ? `小青蛙在 ${s.start}，要跳到 ${s.target} 的荷葉上。`
      : pos > s.target
        ? `小青蛙在 ${pos}，跳過荷葉了，可以往回跳。`
        : `小青蛙在 ${pos}，荷葉在 ${s.target}。`;

  if (piece.ended) return <PieceEnd piece={piece} finding={FROG_JUMP_FINDING} />;
  return (
    <Stage label="青蛙跳格子" className="game game--jump">
      <p className="game-goal">
        <span className="tag tag--accent">
          <Zh>荷葉</Zh> <span className="num">{s.target}</span>
        </span>
      </p>
      <div className="game-line">
        <NumberLine min={JUMP_MIN} max={JUMP_MAX} frogAt={pos} target={s.target} jumps={jumpPath(s.start, s.jumps)} hideLabelsExcept={[0, 5, 10, 15, 20, s.start, s.target, pos]} showJumpSizes label={`數線，從 0 到 20，小青蛙在 ${pos}，荷葉在 ${s.target}`} />
      </div>
      <div className="math-card">
        <Equation text={jumpExpression(s.start, s.jumps)} size="xl" />
      </div>
      <FrogSays mood={landed ? 'happy' : 'default'} size={56} live>
        {status}
      </FrogSays>
      <div className="move-buttons" role="group" aria-label="選一種跳法">
        <div className="move-buttons__back">
          {JUMP_STEPS.filter((d) => d < 0).map((d) => (
            <Button key={d} label={`往回跳 ${-d}`} icon="arrow-left" size="lg" disabled={!canJump(pos, d)} onClick={() => jump(d)} speak={`往回跳 ${-d} 格`} />
          ))}
        </div>
        <div className="move-buttons__forward">
          {JUMP_STEPS.filter((d) => d > 0).map((d) => (
            <Button key={d} label={`跳 ${d}`} iconAfter="arrow-right" size="lg" disabled={!canJump(pos, d)} onClick={() => jump(d)} speak={`往前跳 ${d} 格`} />
          ))}
        </div>
      </div>
      {hint > 0 && !landed && (
        <p className="game-hint" role="note" aria-live="polite">
          <Zh speak>{jumpHintAt(pos, s.target, hint)}</Zh>
        </p>
      )}
      <div className="tool-actions">
        {!landed && <Button label="提示" icon="hint" disabled={hint >= 5} onClick={showHint} />}
        <Button label="收回一跳" icon="undo" disabled={s.jumps.length === 0} onClick={() => setS({ ...s, jumps: s.jumps.slice(0, -1) })} />
        {landed && (
          <Button label={piece.last ? '完成這一小段' : '新的一局'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS({ ...newJumpRound(), jumps: [], hint: 0 }))} />
        )}
      </div>
      {!landed && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="新的一局" icon="replay" onClick={() => piece.next(false, () => setS({ ...newJumpRound(), jumps: [], hint: 0 }))} />
        </div>
      )}
    </Stage>
  );
}
