import { numberToChinese } from './numbers';

const OPERATOR_WORDS: Record<string, string> = {
  '+': '加',
  '＋': '加',
  '-': '減',
  '−': '減',
  '－': '減',
  '=': '等於',
  '＝': '等於',
  '×': '乘以',
  '÷': '除以',
  '<': '小於',
  '＜': '小於',
  '>': '大於',
  '＞': '大於',
};

/**
 * Turn mixed Chinese + math text into text a TTS engine reads correctly in
 * Taiwan Mandarin: "3＋4＝7" → "三加四等於七", "有 23 顆" → "有二十三顆".
 * A minus sign is read as 減 only between numbers/spaces (math context).
 */
export function toSpeechText(text: string): string {
  // grade-3+ notation first (decimals, fractions, 負, 餘), so the rules below never split them
  text = readNotation(text);
  // A lone 2 counting things is 兩 in Taiwan Mandarin: "2 根" → 兩根, "2 個十" → 兩個十, "2 倍" → 兩倍
  // ("2 的 3 倍" keeps 二: the 2 is before 的), "2 朵" → 兩朵, "2 袋" → 兩袋.
  // Ordinals keep 二: "第 2 個" → 第二個. A clock time too: "2 點" → 兩點, "2 點半" → 兩點半
  // (but not before 點點, the leopard cat's name). Also 2 對、圈、組、天、歲、公分、公尺、小時
  // ("2 天" → 兩天; "第 2 天" stays 第二天), and the grade-3 units 公斤、公克、公升、公里、毫升、
  // 毫米、平方公分、立方公分、秒、分鐘 ("2 公升" → 兩公升; a lone "2 分" stays 二分).
  let out = text.replace(/(^|[^\d第\s]|[^\d第]\s|^\s)2(?!\d)(\s*)(?=[個顆根隻張箱片下排次雙枝條塊格步盒層位件元杯盤碗份種本朵倍段袋對圈組天歲]|點(?!點)|公分|公尺|小時|公斤|公克|公升|公里|毫升|毫米|平方公分|立方公分|秒|分鐘)/g, (_m, before: string) => `${before}兩`);
  // The textbook's clock time reads the same way: "2 時 15 分" → 兩時十五分, like 兩點 (owner
  // decision 2026-12-23). Not the words 時候、時間、時鐘、時刻, and not after an operator
  // ("3＋2 時" is "when adding 2"); ordinals and 12 時 keep their numerals.
  out = out.replace(/(^|[^\d第\s＋+－−×÷＝=-]|[^\d第＋+－−×÷＝=-]\s|^\s)2(?!\d)(\s*)(?=時(?![候間鐘刻]))/g, (_m, before: string) => `${before}兩`);
  // One-digit minutes on a clock read with 零: "2 點 2 分" → 兩點零二分, "12 時 5 分" → 十二時零五分
  // (owner decision 2026-12-23). Only right after a clock 點 or 時, so 點點, 小時 and a lone "5 分" stay.
  out = out.replace(/((?<!點)點|(?<!小)時)(\s*)([1-9])(?!\d)(?=\s*分)/g, (_m, word: string, gap: string, d: string) => `${word}${gap}零${d}`);
  // 200 元 → 兩百元, 2000 → 兩千, 20000 → 兩萬 (how Taiwan says a leading 2 before 百、千、萬、億); 第 200 keeps 二.
  out = out.replace(/(第\s*)?(\d+)/g, (_m, ord: string | undefined, d: string) => {
    const zh = numberToChinese(parseInt(d, 10));
    return ord ? `${ord}${zh}` : zh.replace(/^二(?=[百千萬億])/, '兩');
  });
  out = out.replace(/[+＋=＝×÷＜＞<>]/g, (op) => OPERATOR_WORDS[op] ?? op);
  out = out.replace(/([零一二三四五六七八九十百千\s])[-−－](?=[\s零一二三四五六七八九十百千])/g, (_m, before: string) => `${before}減`);
  // Math brackets are read through, without a pause: 5 − (−3) → 五減負三.
  out = out.replace(/[（(]\s*([負點又分之加減乘以除等於\s零一二三四五六七八九十百千萬億]*[零一二三四五六七八九十百千萬億][負點又分之加減乘以除等於\s零一二三四五六七八九十百千萬億]*?)\s*[）)]/g, ' $1 ');
  // A note in parentheses is its own short phrase, with a pause before and after it
  // (「盒子（一盒 10 顆）」 → 「盒子，一盒十顆」), not run into the words around it.
  out = out.replace(/\s*[（(]\s*/g, '，').replace(/\s*[）)]\s*/g, '，');
  // one pause, not two (「，。」 → 「。」), and none at the very start or end
  out = out.replace(/，+(?=[，。！？、；：])/g, '').replace(/([，。！？、；：])，+/g, '$1').replace(/^，+|，+$/g, '');
  return out.replace(/\s+/g, ' ').trim();
}

/** Read an expression with explicit digit-by-digit option for column math. */
export function digitsToSpeech(n: number): string {
  return String(n)
    .split('')
    .map((d) => numberToChinese(Number(d)))
    .join('');
}

// ---------------------------------------------------------------- grade 3+ notation
// Read before the integer rules of toSpeechText, so "0.5" is not split into
// 零 . 五 and "1/2 個" does not become 1/兩個. Each piece is turned straight into
// Chinese, so nothing below touches it again.

const ZH_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** A whole number as Taiwan says it on its own: a leading 2 before 百、千、萬、億 is 兩. */
function wholeReading(digits: string): string {
  return numberToChinese(parseInt(digits, 10)).replace(/^二(?=[百千萬億])/, '兩');
}

/** 2/3 → 三分之二 (the denominator first); 1/2 → 二分之一, never 兩. */
export function fractionToSpeech(numerator: number, denominator: number): string {
  return `${numberToChinese(denominator)}分之${numberToChinese(numerator)}`;
}

/** "3.25" → 三點二五, "0.5" → 零點五, "12.05" → 十二點零五: digits after the point one by one. */
export function decimalToSpeech(text: string): string {
  const [whole, frac = ''] = text.split('.');
  const after = frac
    .split('')
    .map((d) => ZH_DIGITS[Number(d)])
    .join('');
  return after ? `${wholeReading(whole)}點${after}` : wholeReading(whole);
}

/**
 * The notation pre-pass of toSpeechText (plan §5.1):
 *   10,000 → 10000 (then 一萬)              17 ÷ 5 = 3 … 2 → 17 ÷ 5 = 三餘二
 *   −3, 5 − (−3) → 負3, 5 − (負3)            1 2/3, 2 又 3/4 → 一又三分之二, 二又四分之三
 *   2/3 → 三分之二                          0.5, 12.05 → 零點五, 十二點零五
 * A minus is 負 only right before a digit and after the start, an opening
 * bracket, an operator, an equals sign or a Chinese word ("溫度是 −3 度");
 * between two numbers it stays 減. A remainder is read only in a division
 * (÷ … = q … r); other ellipses are left alone. Dates written 2026/12/25 and
 * version-like 1.2.3 are not fractions or decimals.
 */
export function readNotation(text: string): string {
  // thousands separators: 10,000 → 10000
  let out = text.replace(/(?<![\d,.])\d{1,3}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, ''));
  // division with a remainder: 17 ÷ 5 = 3 … 2 → 17 ÷ 5 = 三餘二
  out = out.replace(/(÷\s*\d+\s*[=＝]\s*)(\d+)\s*(?:…|⋯|\.{3})+\s*(\d+)(?![\d.])/g, (_m, head: string, q: string, r: string) => `${head}${numberToChinese(parseInt(q, 10))}餘${numberToChinese(parseInt(r, 10))}`);
  // a lone minus before a number: −3 → 負3
  out = out.replace(/(^|[(（+＋\-−－×÷=＝<＜>＞≤≥，、：；。！？「『]|\p{Script=Han})(\s*)[-−－](?=\d)/gu, (_m, before: string, gap: string) => `${before}${gap}負`);
  // mixed numbers: 1 2/3, 1又2/3 → 一又三分之二
  out = out.replace(/(?<![\d/.])(\d+)(?:\s*又\s*|[ \u00a0])(\d+)\/(\d+)(?![\d/])/g, (_m, w: string, a: string, b: string) => `${numberToChinese(parseInt(w, 10))}又${fractionToSpeech(parseInt(a, 10), parseInt(b, 10))}`);
  // fractions: 2/3 → 三分之二
  out = out.replace(/(?<![\d/.])(\d+)\/(\d+)(?![\d/])/g, (_m, a: string, b: string) => fractionToSpeech(parseInt(a, 10), parseInt(b, 10)));
  // decimals: 3.25 → 三點二五
  out = out.replace(/(?<![\d.])\d+\.\d+(?![\d.])/g, (m) => decimalToSpeech(m));
  return out;
}
