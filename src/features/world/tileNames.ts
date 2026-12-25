/** Where a card's name may break, so a narrow card shows two even lines
 *  (蘋果／裝箱, 聽數字／裝箱) and never leaves one character alone on a line.
 *  The spaces are only break points; they are not shown or read. */
const NAME_BREAKS: Record<string, string> = {
  聽數字裝箱: '聽數字 裝箱',
  恐龍化石挖掘: '恐龍 化石 挖掘',
  排開還一樣多: '排開還 一樣多',
};
export function tileNameWords(name: string): string {
  if (NAME_BREAKS[name]) return NAME_BREAKS[name];
  const parts = name.split(/(?<=[、，])/);
  if (parts.length > 1) return parts.join(' ');
  const chars = [...name];
  if (chars.length < 4) return name;
  const cut = Math.floor(chars.length / 2);
  return `${chars.slice(0, cut).join('')} ${chars.slice(cut).join('')}`;
}
