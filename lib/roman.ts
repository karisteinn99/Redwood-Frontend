// Roman numerals (I, II, III…) for the temple look: seat numbers, rounds,
// scores. Plain digits for anything people must read precisely (guesses,
// times).
export function roman(n: number): string {
  if (n <= 0) return '0';
  const marks: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, m] of marks)
    while (n >= v) {
      out += m;
      n -= v;
    }
  return out;
}
