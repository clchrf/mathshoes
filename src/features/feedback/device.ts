// A coarse, readable device description for 意見回饋 (「iPad，Safari 17」
// 「Android 手機，Chrome 120」), read from the user agent. Only the kind of
// device and the browser's major version: enough to reproduce a problem on
// an old phone, nothing that singles a device out. Small on purpose; a wrong
// guess only makes a report a little less exact.

export interface DeviceInput {
  userAgent: string;
  /** navigator.maxTouchPoints: tells an iPad asking for desktop sites from a Mac */
  maxTouchPoints?: number;
}

function deviceKind(ua: string, touchPoints: number): string {
  if (/iPad/.test(ua)) return 'iPad';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPod/.test(ua)) return 'iPod';
  // iPadOS 13+ asks for desktop sites by default: a "Mac" with a touch screen is an iPad
  if (/Macintosh/.test(ua) && touchPoints > 1) return 'iPad';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android 手機' : 'Android 平板';
  if (/CrOS/.test(ua)) return 'Chromebook';
  if (/Windows/.test(ua)) return 'Windows 電腦';
  if (/Macintosh|Mac OS X/.test(ua)) return 'Mac 電腦';
  if (/Linux|X11/.test(ua)) return 'Linux 電腦';
  return '其他裝置';
}

/** [pattern, name]: the first match wins, so browsers built on Chrome or Safari come first. */
const BROWSERS: Array<[RegExp, string]> = [
  [/\bLine\//, 'LINE 裡的瀏覽器'],
  [/FBAN|FBAV/, 'Facebook 裡的瀏覽器'],
  [/Instagram/, 'Instagram 裡的瀏覽器'],
  [/EdgiOS\/(\d+)/, 'Edge'],
  [/Edg(?:e|A)?\/(\d+)/, 'Edge'],
  [/OPiOS\/(\d+)/, 'Opera'],
  [/OPR\/(\d+)/, 'Opera'],
  [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
  [/FxiOS\/(\d+)/, 'Firefox'],
  [/Firefox\/(\d+)/, 'Firefox'],
  [/CriOS\/(\d+)/, 'Chrome'],
  [/Chrome\/(\d+)/, 'Chrome'],
  [/Version\/(\d+)[\d.]*.*Safari/, 'Safari'],
  [/Safari/, 'Safari'],
];

function browserName(ua: string): string {
  for (const [re, name] of BROWSERS) {
    const m = re.exec(ua);
    if (m) return m[1] ? `${name} ${m[1]}` : name;
  }
  return '其他瀏覽器';
}

/** 「iPhone，Safari 17」「iPhone，Chrome 120（iOS 17）」「Windows 電腦，Edge 120」 */
export function describeDevice({ userAgent, maxTouchPoints = 0 }: DeviceInput): string {
  const ua = userAgent || '';
  const kind = deviceKind(ua, maxTouchPoints);
  const browser = browserName(ua);
  // Every browser on an iPhone or iPad runs on the system's Safari engine: its
  // iOS version matters more than the app's own number (Safari's is the same).
  const ios = /(?:iPhone|iPad|iPod)/.test(kind) && !/^Safari/.test(browser) ? / OS (\d+)[_\d]* like Mac OS X/.exec(ua)?.[1] : undefined;
  return `${kind}，${browser}${ios ? `（iOS ${ios}）` : ''}`;
}
