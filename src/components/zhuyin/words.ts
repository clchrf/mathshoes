/** '2個十 和 8個一' → '2個十和8個一': the spaces that only mark word groups for <Zh words> go away;
 *  a space stays where it separates two non-Chinese words. */
export function joinWords(groups: string[]): string {
  const han = /\p{Script=Han}/u;
  return groups.reduce((acc, g) => {
    if (!acc) return g;
    const keepSpace = !han.test(acc.slice(-1)) && !han.test(g.charAt(0));
    return keepSpace ? `${acc} ${g}` : acc + g;
  }, '');
}

/** A piece of an equation: digits, operators, brackets (and the sentence mark after it). */
const MATH_PART = /^[\d０-９.+＋\-−－×÷=＝<>＜＞()（）]+[，。、；：！？,]?$/;
const ENDS_SENTENCE_PART = /[，。、；：！？,]$/;

/**
 * Split plain text at spaces, then keep each equation together: "2 × 5 = 10，10 + 1 = 11。"
 * gives [["2","×","5","=","10，"], ["10","+","1","=","11。"]]. A line may still break after
 * a comma, and around words that are not math.
 */
export function mathChunks(text: string): string[][] {
  const parts = text
    .split(/\s+/)
    .flatMap((p) => p.split(/(?<=[，。、；：！？])(?=.)/))
    .filter((p) => p.length > 0);
  const chunks: string[][] = [];
  let open = false;
  for (const p of parts) {
    const math = MATH_PART.test(p);
    if (math && open) chunks[chunks.length - 1].push(p);
    else chunks.push([p]);
    open = math && !ENDS_SENTENCE_PART.test(p);
  }
  return chunks;
}
