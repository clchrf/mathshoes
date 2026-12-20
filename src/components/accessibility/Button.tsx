import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Zh } from '../zhuyin/ZhuyinText';
import { Icon, type IconName } from './Icon';
import { playReceived } from '../speech/sfx';
import { useSettings } from '../../features/settings/SettingsContext';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet';

interface CommonProps {
  /** Visible Chinese label (also the accessible name and the spoken text). */
  label: string;
  /** The label with spaces between its words ('裝成 一箱'): a narrow button breaks only between
   *  words. `label` stays the accessible name and the spoken text. */
  display?: string;
  icon?: IconName;
  iconAfter?: IconName;
  variant?: ButtonVariant;
  size?: 'md' | 'lg' | 'xl';
  /** Override what is spoken on click (e.g. "下一步"). false = silent. */
  speak?: string | false;
  /** Visually hide the label (icon-only); label still used for a11y + speech. */
  iconOnly?: boolean;
  block?: boolean;
  /** extra content after label (e.g. a number) */
  extra?: ReactNode;
  noZhuyin?: boolean;
}

function classes(variant: ButtonVariant, size: string, block?: boolean, iconOnly?: boolean, extra?: string) {
  return ['btn', `btn--${variant}`, `btn--${size}`, block ? 'btn--block' : '', iconOnly ? 'btn--icon' : '', extra ?? '']
    .filter(Boolean)
    .join(' ');
}

function Inner({ label, display, icon, iconAfter, iconOnly, extra, noZhuyin }: CommonProps) {
  return (
    <>
      {icon && <Icon name={icon} />}
      {iconOnly ? (
        <>
          <span className="sr-only">{label}</span>
          {/* Shown only in large-button mode (CSS), where an icon never stands alone; a button
              that already shows content (extra, e.g. a numbered shoe) needs no words added.
              aria-hidden: the name stays the one sr-only label, so it is never read twice. */}
          {!extra && (
            <span className="btn__icon-label" aria-hidden="true">
              <Zh noZhuyin={noZhuyin} words={display !== undefined}>{display ?? label}</Zh>
            </span>
          )}
        </>
      ) : (
        <Zh noZhuyin={noZhuyin} words={display !== undefined}>{display ?? label}</Zh>
      )}
      {extra}
      {iconAfter && <Icon name={iconAfter} />}
    </>
  );
}

export type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    /**
     * Hands in an answer: plays the soft 收到了 sound first — the same sound
     * right or not (owner decision 2026-12-20; off with 輕柔的音效).
     * Default: on for every 確定.
     */
    receive?: boolean;
  };

/** The standard button: ≥48×48px, text label (with zhuyin), click-to-speak. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { label, display, icon, iconAfter, variant = 'secondary', size = 'md', speak, iconOnly, block, extra, noZhuyin, className, type = 'button', receive, onClick, ...rest },
  ref,
) {
  const { settings } = useSettings();
  const speakText = speak === false ? undefined : (speak ?? label);
  const received = receive ?? label === '確定';
  return (
    <button
      ref={ref}
      type={type}
      className={classes(variant, size, block, iconOnly, className)}
      data-speak={speakText}
      data-speak-kind="ui"
      title={iconOnly ? label : undefined}
      onClick={
        received && onClick
          ? (e) => {
              playReceived(settings.soundEffects);
              onClick(e);
            }
          : onClick
      }
      {...rest}
    >
      <Inner label={label} display={display} icon={icon} iconAfter={iconAfter} iconOnly={iconOnly} extra={extra} noZhuyin={noZhuyin} />
    </button>
  );
});

export type LinkButtonProps = CommonProps & Omit<LinkProps, 'children'>;

export function LinkButton({ label, display, icon, iconAfter, variant = 'secondary', size = 'md', speak, iconOnly, block, extra, noZhuyin, className, ...rest }: LinkButtonProps) {
  const speakText = speak === false ? undefined : (speak ?? label);
  return (
    <Link className={classes(variant, size, block, iconOnly, className)} data-speak={speakText} data-speak-kind="ui" {...rest}>
      <Inner label={label} display={display} icon={icon} iconAfter={iconAfter} iconOnly={iconOnly} extra={extra} noZhuyin={noZhuyin} />
    </Link>
  );
}
