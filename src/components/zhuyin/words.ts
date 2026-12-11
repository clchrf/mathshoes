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
