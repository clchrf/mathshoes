import { MATH, NEUTRAL } from '../../design/palette';

import { useSpeechScope } from '../speech/SpeechProvider';

/** One "ten": a box/rod of 10 unit cells. Drawn so the 10 units stay visible. */
export function TenRod({ size = 14, label }: { size?: number; label?: string }) {
  return (
    <span className="ten-rod" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ gridTemplateRows: `repeat(10, ${size}px)`, width: size + 8 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="ten-rod__cell" style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

export function UnitCube({ size = 14 }: { size?: number }) {
  return <span className="unit-cube" aria-hidden="true" style={{ width: size, height: size }} />;
}

/** "Box of ten" (蘋果箱) — a closed box labelled 10, used in the boxing lesson. */
export function TenBox({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" focusable="false" className="ten-box">
      <rect x={4} y={14} width={48} height={38} rx={6} fill={MATH.tenSoft} stroke={NEUTRAL.ink} strokeWidth={3} />
      <path d="M4 22h48" stroke={NEUTRAL.ink} strokeWidth={3} />
      <path d="M22 14v8M34 14v8" stroke={NEUTRAL.ink} strokeWidth={3} />
      <text x={28} y={44} textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight={900} fontSize={16} fill={NEUTRAL.ink}>
        10
      </text>
    </svg>
  );
}

/** Tens and ones as base-ten blocks, tens on the LEFT, ones on the RIGHT. */
export function BaseTenBlocks({ tens, ones, size = 14, label }: { tens: number; ones: number; size?: number; label?: string | false }) {
  const { assessment } = useSpeechScope();
  const auto = assessment ? '十進位積木' : `${tens}個十和${ones}個一`;
  const l = label === false ? undefined : (label ?? auto);
  return (
    <div className="base-ten" role="img" aria-label={l} data-speak={l} data-speak-kind="content">
      <div className="base-ten__tens">
        {Array.from({ length: tens }, (_, i) => (
          <TenRod key={i} size={size} />
        ))}
      </div>
      <div className="base-ten__ones" style={{ gridTemplateColumns: `repeat(2, ${size}px)` }}>
        {Array.from({ length: ones }, (_, i) => (
          <UnitCube key={i} size={size} />
        ))}
      </div>
    </div>
  );
}
