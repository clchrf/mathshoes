// When an automated browser drives the page (Playwright tests, screenshot
// scripts), speech and sound effects stay silent: the calls still happen, so
// tests can check them, but nothing is heard through the speakers.
export function isAutomated(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.webdriver === true;
  } catch {
    return false;
  }
}
