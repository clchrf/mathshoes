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
  // A lone 2 counting things is 兩 in Taiwan Mandarin: "2 根" → 兩根, "2 個十" → 兩個十, "2 倍" → 兩倍
  // ("2 的 3 倍" keeps 二: the 2 is before 的), "2 朵" → 兩朵, "2 袋" → 兩袋.
  // Ordinals keep 二: "第 2 個" → 第二個. A clock time too: "2 點" → 兩點, "2 點半" → 兩點半
  // (but not before 點點, the leopard cat's name). Also 2 對、圈、組、天、歲、公分、公尺、小時
  // ("2 天" → 兩天; "第 2 天" stays 第二天).
  let out = text.replace(/(^|[^\d第\s]|[^\d第]\s|^\s)2(?!\d)(\s*)(?=[個顆根隻張箱片下排次雙枝條塊格步盒層位件元杯盤碗份種本朵倍段袋對圈組天歲]|點(?!點)|公分|公尺|小時)/g, (_m, before: string) => `${before}兩`);
  // The textbook's clock time reads the same way: "2 時 15 分" → 兩時十五分, like 兩點 (owner
  // decision 2026-12-23). Not the words 時候、時間、時鐘、時刻, and not after an operator
  // ("3＋2 時" is "when adding 2"); ordinals and 12 時 keep their numerals.
  out = out.replace(/(^|[^\d第\s＋+－−×÷＝=-]|[^\d第＋+－−×÷＝=-]\s|^\s)2(?!\d)(\s*)(?=時(?![候間鐘刻]))/g, (_m, before: string) => `${before}兩`);
  // One-digit minutes on a clock read with 零: "2 點 2 分" → 兩點零二分, "12 時 5 分" → 十二時零五分
  // (owner decision 2026-12-23). Only right after a clock 點 or 時, so 點點, 小時 and a lone "5 分" stay.
  out = out.replace(/((?<!點)點|(?<!小)時)(\s*)([1-9])(?!\d)(?=\s*分)/g, (_m, word: string, gap: string, d: string) => `${word}${gap}零${d}`);
  // 200 元 → 兩百元, 2000 → 兩千 (how Taiwan says a leading 2 before 百 and 千); 第 200 keeps 二.
  out = out.replace(/(第\s*)?(\d+)/g, (_m, ord: string | undefined, d: string) => {
    const zh = numberToChinese(parseInt(d, 10));
    return ord ? `${ord}${zh}` : zh.replace(/^二(?=[百千])/, '兩');
  });
  out = out.replace(/[+＋=＝×÷＜＞<>]/g, (op) => OPERATOR_WORDS[op] ?? op);
  out = out.replace(/([零一二三四五六七八九十百千\s])[-−－](?=[\s零一二三四五六七八九十百千])/g, (_m, before: string) => `${before}減`);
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
