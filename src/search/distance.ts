/**
 * Optimal String Alignment (restricted Damerau-Levenshtein) edit distance.
 *
 * Counts the minimum number of single-character edits needed to transform `a` into `b`:
 * - Insertion   ("manthan" -> "manthann")
 * - Deletion    ("vasundhra" -> "vasundra")
 * - Substitution("bluepeak" -> "bluepeek")
 * - Adjacent transposition ("manthan" -> "manhtan")
 *
 * Returns `Infinity` early if the distance must exceed `maxDistance`.
 */
export function damerauLevenshtein(a: string, b: string, maxDistance = 3): number {
  if (a === b) return 0;

  const la = a.length;
  const lb = b.length;

  if (Math.abs(la - lb) > maxDistance) return Infinity;
  if (la === 0) return lb <= maxDistance ? lb : Infinity;
  if (lb === 0) return la <= maxDistance ? la : Infinity;

  // 3 rolling rows for O(min(la, lb)) memory footprint? Keep simple 2D array for clarity;
  // company tokens are short (<= 15 chars), so allocation is tiny and easy to read.
  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array<number>(lb + 1).fill(0));

  for (let i = 0; i <= la; i += 1) dp[i][0] = i;
  for (let j = 0; j <= lb; j += 1) dp[0][j] = j;

  for (let i = 1; i <= la; i += 1) {
    let rowMin = Infinity;
    const chA = a.charCodeAt(i - 1);

    for (let j = 1; j <= lb; j += 1) {
      const chB = b.charCodeAt(j - 1);
      const cost = chA === chB ? 0 : 1;

      let best = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost, // substitution / match
      );

      if (i > 1 && j > 1 && chA === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === chB) {
        best = Math.min(best, dp[i - 2][j - 2] + 1); // adjacent transposition
      }

      dp[i][j] = best;
      if (best < rowMin) rowMin = best;
    }

    if (rowMin > maxDistance) {
      return Infinity;
    }
  }

  return dp[la][lb] <= maxDistance ? dp[la][lb] : Infinity;
}

/**
 * Calibrated edit-distance threshold based on real dataset analysis:
 * - Distinct brand words (6-10 chars) are always distance >= 3 apart.
 * - Distinct sector words (4-11 chars) are always distance >= 4 apart.
 * Keeping maxDistance <= 2 prevents unrelated brands from polluting fuzzy results.
 */
export function maxAllowedDistance(tokenLength: number): number {
  if (tokenLength <= 3) return 0;
  if (tokenLength <= 5) return 1;
  return 2;
}
