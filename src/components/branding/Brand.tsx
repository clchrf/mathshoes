import type { ReactNode } from 'react';
import { FrogMascot, type FrogMood, type FrogPose } from './FrogMascot';
import { Zh } from '../zhuyin/ZhuyinText';

export const BRAND = {
  name: 'mathshoes',
  nameZh: '數鞋',
  tagline: '學數學的一小步',
};

/**
 * The logo: frog head + 數鞋 wordmark in the rounded display face, with a
 * small "mathshoes" in the number face underneath. Decorative inside a link
 * that carries the accessible name (the frog is aria-hidden).
 * showZh={false}: frog + "mathshoes" only (where Chinese would repeat).
 */
export function Logo({ size = 40, showZh = true }: { size?: number; showZh?: boolean }) {
  return (
    <span className={showZh ? 'logo' : 'logo logo--latin'}>
      <FrogMascot size={size} />
      <span className="logo__text">
        {showZh && (
          <span className="logo__zh">
            <Zh noZhuyin>{BRAND.nameZh}</Zh>
          </span>
        )}
        <span className="logo__word">{BRAND.name}</span>
      </span>
    </span>
  );
}

/** The frog talking: bubble text is speakable lesson content. */
export function FrogSays({
  children,
  mood = 'default',
  size = 72,
  speak = true,
  extra,
  live,
  pose,
}: {
  children: string;
  mood?: FrogMood;
  size?: number;
  speak?: boolean | string;
  extra?: ReactNode;
  /** announce changes politely to screen readers (hints, feedback) */
  live?: boolean;
  /** full-body frog (only where there is room) */
  pose?: FrogPose;
}) {
  return (
    <div className={`frog-says ${pose ? 'frog-says--body' : ''}`}>
      <FrogMascot mood={mood} size={size} pose={pose} className="frog-says__frog" />
      <div className="frog-says__bubble" aria-live={live ? 'polite' : undefined}>
        <Zh speak={speak}>{children}</Zh>
        {extra}
      </div>
    </div>
  );
}
