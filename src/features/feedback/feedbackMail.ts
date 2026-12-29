// 意見回饋: the email a grown-up sends themselves (a mailto: link, or the
// same text copied). Pure functions: everything the letter says comes in as
// arguments, so nothing here can read learning records or any other storage.
// What is put in: the grown-up's own words, the page they came from, the
// date, the site version, a coarse device description, the screen size and
// the preferences that differ from the defaults. Never: learning records,
// skills, which activities were played, a child's profile.
import { DEFAULT_SETTINGS, type Settings } from '../settings/settingsModel';
import { ACTIVITIES, activityPath } from '../../world/activities';
import { WORLD_PLACES } from '../../world/places';

export const FEEDBACK_SUBJECT = '數鞋意見回饋';

/** Suggested prompts in the letter; the grown-up writes under them or deletes them. */
export const FEEDBACK_PROMPTS = ['孩子在哪裡卡住，或不知道要按哪裡：', '哪裡讓孩子覺得有壓力或煩：', '注音或念法有錯的地方：', '其他想說的：'] as const;

/** The text box starts with the prompts and room under each. */
export const PROMPT_TEMPLATE = FEEDBACK_PROMPTS.map((p) => `${p}\n\n`).join('\n');

/** Old mail apps (and old Windows) drop or refuse longer mailto: links. */
export const MAILTO_MAX = 1800;

/** The line above the automatic part. */
export const AUTO_HEADER = '--- 數鞋自動附上 ---';

/** Said in the letter where it had to be cut for the mailto: link. */
export const CUT_NOTE = '……（後面太長放不下，請用數鞋的「複製內容」貼上）';

/** No single automatic line may grow the letter much (a long voice name, a long path). */
const LINE_MAX = 90;

export interface FeedbackFacts {
  /** the page the grown-up came from (a clean path), or null */
  page: string | null;
  /** YYYY-MM-DD, this device's date */
  date: string;
  version: string;
  device: string;
  screen: { width: number; height: number; viewWidth: number; viewHeight: number };
  settings: Settings;
  /** the reading voice in use: a name, 'none' (this device cannot read aloud) or null (unknown) */
  voice: string | null | 'none';
}

export interface FactLine {
  label: string;
  value: string;
}

// ---------------------------------------------------------------- the page

const SECTION_NAMES: Record<string, string> = {
  '': '池塘冒險（首頁）',
  start: '我喜歡的學習方式',
  explore: '探險小任務',
  learn: '我的學習',
  map: '能力探索地圖',
  lab: '數學實驗室',
  town: '數鞋小鎮',
  play: '數學遊戲',
  tools: '數學工具箱',
  print: '學習單',
  settings: '學習設定',
  today: '今天的冒險',
  place: '池塘地圖',
  go: '池塘活動',
  theater: '小劇場',
  'one-page': '一題一頁',
};

/** 「同一個數 /go/number-match」: a readable name (when the site knows one) and the path. */
export function describePage(path: string | null): string {
  if (!path) return '沒有記到（直接打開了這一頁）';
  const activity = ACTIVITIES.find((a) => activityPath(a) === path);
  const place = /^\/place\/([\w-]+)$/.exec(path);
  const name = activity?.name ?? (place ? WORLD_PLACES.find((p) => p.id === place[1])?.name : undefined) ?? SECTION_NAMES[path.split('/')[1] ?? ''];
  return name ? `${name} ${path}` : path;
}

// ------------------------------------------------------------- preferences

const ZHUYIN_NAMES: Record<Settings['zhuyinMode'], string> = { all: '全部都有注音', hard: '只有難的字有注音', off: '不要注音' };
const SPEECH_NAMES: Record<Settings['speechMode'], string> = { all: '點什麼都念', content: '只念題目和數學', manual: '按喇叭才念', off: '關閉朗讀' };
const HINT_NAMES: Record<Settings['hintStart'], string> = { 1: '小提醒', 2: '方法提示', 3: '圖像提示' };
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** 「全部都有注音，按喇叭才念」: always said, whatever they are. */
export function describeReading(s: Settings): string {
  return `${ZHUYIN_NAMES[s.zhuyinMode]}，${SPEECH_NAMES[s.speechMode]}`;
}

/** The preferences that differ from the defaults, by the names 學習設定 uses. */
export function changedPreferences(s: Settings): string[] {
  const d = DEFAULT_SETTINGS;
  const out: string[] = [];
  if (s.textScale !== d.textScale) out.push(`文字大小 ${pct(s.textScale)}`);
  if (s.zhuyinScale !== d.zhuyinScale) out.push(`注音大小 ${pct(s.zhuyinScale)}`);
  if (s.zhuyinStroke !== d.zhuyinStroke) out.push('注音粗細改過');
  if (s.speechRate !== d.speechRate) out.push(`朗讀速度 ${pct(s.speechRate)}`);
  if (s.focusMode) out.push('讓畫面簡單一點');
  if (s.largeButtons) out.push('更大的按鈕');
  if (s.buttonSpacing) out.push('按鈕之間空大一點');
  if (s.highContrast) out.push('更清楚的邊框');
  if (s.motion === 'off') out.push('不要動畫');
  if (s.motion === 'on') out.push('有動畫');
  if (s.scanMode !== 'off') out.push(`一個按鍵也能玩（${s.scanMode === 'keys' ? '用兩個按鍵' : `自動輪流亮起，${s.scanSeconds} 秒`}）`);
  if (s.tapGuard) out.push(`誤觸保護（${(s.tapGuardMs / 1000).toFixed(1)} 秒）`);
  if (!s.soundEffects) out.push('關掉音效');
  if (!s.stepByStep) out.push('關掉一步一步學');
  if (!s.shortPieces) out.push('關掉一小段一小段學');
  else if (s.pieceSize !== d.pieceSize) out.push(`一小段 ${s.pieceSize} 件`);
  if (s.hintStart !== d.hintStart) out.push(`提示先看到${HINT_NAMES[s.hintStart]}`);
  if (!s.breakReminder) out.push('關掉休息提醒');
  return out;
}

// ---------------------------------------------------------------- the letter

const clip = (s: string) => (s.length > LINE_MAX ? `${s.slice(0, LINE_MAX - 1)}…` : s);

/** The automatic lines, as the page lists them and the letter ends with them. */
export function factLines(f: FeedbackFacts): FactLine[] {
  const changed = changedPreferences(f.settings);
  const { width, height, viewWidth, viewHeight } = f.screen;
  const lines: FactLine[] = [
    { label: '頁面', value: describePage(f.page) },
    { label: '日期', value: f.date },
    { label: '網站版本', value: f.version },
    { label: '裝置', value: f.device },
    { label: '螢幕', value: `${width} × ${height}，網頁可用 ${viewWidth} × ${viewHeight}` },
    { label: '注音和朗讀', value: describeReading(f.settings) },
    { label: '改過的設定', value: changed.length ? changed.join('、') : '沒有，都是原來的設定' },
  ];
  if (f.voice) lines.push({ label: '朗讀聲音', value: f.voice === 'none' ? '這台裝置不能朗讀' : f.voice });
  return lines.map((l) => ({ label: l.label, value: clip(l.value) }));
}

/** Replace unpaired surrogates (from a broken paste): encodeURIComponent throws on them. */
export function wellFormed(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += text[i] + text[i + 1];
        i++;
      } else out += '\uFFFD';
    } else if (c >= 0xdc00 && c <= 0xdfff) out += '\uFFFD';
    else out += text[i];
  }
  return out;
}

const isPrompt = (line: string) => (FEEDBACK_PROMPTS as readonly string[]).includes(line.trim());

/**
 * The grown-up's own words for the letter. Untouched, the prompts stay (to
 * fill in inside the mail app). Once something is written, a prompt with
 * nothing written under it is left out, and runs of empty lines shrink.
 */
export function tidyNote(raw: string): string {
  const text = wellFormed(raw).replace(/\r\n?/g, '\n');
  if (text.trim() === PROMPT_TEMPLATE.trim()) return PROMPT_TEMPLATE.trimEnd();
  const lines = text.split('\n');
  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (isPrompt(lines[i])) {
      let answered = false;
      for (let j = i + 1; j < lines.length && !isPrompt(lines[j]); j++) {
        if (lines[j].trim()) {
          answered = true;
          break;
        }
      }
      if (!answered) continue;
    }
    kept.push(lines[i].replace(/\s+$/, ''));
  }
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** The whole letter body (lines joined with \n). */
export function letterBody(note: string, facts: FactLine[]): string {
  const auto = [AUTO_HEADER, ...facts.map((l) => `${l.label}：${l.value}`)].join('\n');
  return note ? `${note}\n\n${auto}` : auto;
}

/** RFC 6068: line breaks in a mailto: body are %0D%0A. */
const encodeBody = (body: string) => encodeURIComponent(body.replace(/\n/g, '\r\n'));

const mailtoOf = (to: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}&body=${encodeBody(body)}`;

export interface Mailto {
  href: string;
  /** the grown-up's words had to be cut to fit (the page then suggests 複製內容) */
  cut: boolean;
}

/** Shorten the longest automatic line until the letter without any words of the grown-up fits (only for very unusual values). */
function fitFacts(to: string, facts: FactLine[], max: number): FactLine[] {
  let out = facts;
  while (mailtoOf(to, letterBody(CUT_NOTE, out)).length > max) {
    let longest = 0;
    out.forEach((l, i) => {
      if (encodeURIComponent(l.value).length > encodeURIComponent(out[longest].value).length) longest = i;
    });
    const chars = Array.from(out[longest].value);
    if (chars.length <= 2) break; // nothing left to shorten: the labels alone never reach the limit
    const keep = Math.max(1, Math.floor(chars.length * 0.8) - 1);
    out = out.map((l, i) => (i === longest ? { ...l, value: `${chars.slice(0, keep).join('')}…` } : l));
  }
  return out;
}

/**
 * The mailto: link, at most `max` characters. When the letter is too long the
 * grown-up's words are cut (the automatic lines stay) and the letter says
 * where; the page says to use 複製內容 instead.
 */
export function buildMailto(to: string, note: string, facts: FactLine[], max = MAILTO_MAX): Mailto {
  const full = mailtoOf(to, letterBody(note, facts));
  if (full.length <= max) return { href: full, cut: false };
  const kept = fitFacts(to, facts, max);
  const chars = Array.from(note); // whole code points: never half an emoji
  const withNote = (n: number) => mailtoOf(to, letterBody(`${chars.slice(0, n).join('').trimEnd()}${CUT_NOTE}`, kept));
  // the longest start of the note that fits (none of it may fit)
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (withNote(mid).length <= max) lo = mid;
    else hi = mid - 1;
  }
  return { href: withNote(lo), cut: true };
}
