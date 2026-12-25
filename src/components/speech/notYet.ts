// 點什麼都念: a button that cannot be pressed yet (grey, dashed) says why when
// it is tapped, instead of staying silent. Short and calm: what to do first,
// never that the child did something wrong.

/** Reasons for the buttons children meet most, by their words. */
const REASONS: Record<string, string> = {
  確定: '先選一個答案。',
  重新選: '先選一個答案。',
  提示: '提示都看過了。',
  上一步: '這是第一步。',
};

/** The reason a Button gives when it is disabled (data-disabled-speak), or undefined for the general one. */
export function notYetReason(label: string): string | undefined {
  return REASONS[label];
}

/**
 * What a button that cannot be pressed yet says when tapped: its own reason
 * (data-disabled-speak, set by Button), else its name and 「現在還不能按」.
 */
export function notYetText(btn: Element): string {
  const reason = btn.getAttribute('data-disabled-speak');
  if (reason) return reason;
  const name = btn.getAttribute('data-speak') || btn.getAttribute('aria-label') || btn.textContent?.trim() || '';
  return name ? `${name}，現在還不能按。` : '現在還不能按。';
}
