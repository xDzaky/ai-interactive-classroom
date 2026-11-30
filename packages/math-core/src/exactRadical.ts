/**
 * exactRadical.ts — V12 Exact Rationalized Radical Algebra Engine
 *
 * Represents exact mathematical quantities of the form:
 *   (num / den) * sqrt(radicand) * symbol
 * where:
 *   - gcd(|num|, den) === 1
 *   - den > 0 (denominator is ALWAYS rationalized)
 *   - radicand >= 1 is square-free (no p^2 divides radicand)
 *
 * Examples:
 *   sqrtRational(1, 2, "a") -> { num: 1, den: 2, radicand: 2, symbol: "a" } -> "\\frac{a\\sqrt{2}}{2}"
 *   sqrtRational(2, 3, "a") -> { num: 1, den: 3, radicand: 6, symbol: "a" } -> "\\frac{a\\sqrt{6}}{3}"
 *   sqrtRational(9, 4, "a") -> { num: 3, den: 2, radicand: 1, symbol: "a" } -> "\\frac{3a}{2}"
 *   sqrtRational(1, 3, "a") -> { num: 1, den: 3, radicand: 3, symbol: "a" } -> "\\frac{a\\sqrt{3}}{3}"
 *   sqrtRational(4, 3, "a") -> { num: 2, den: 3, radicand: 3, symbol: "a" } -> "\\frac{2a\\sqrt{3}}{3}"
 */

export interface ExactRadical {
  num: number;
  den: number;
  radicand: number;
  symbol?: string;
}

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

/**
 * Extracts the largest square factor k^2 from positive integer n:
 * n = k^2 * squareFree
 */
export function extractSquareFactor(n: number): { outside: number; inside: number } {
  const safe = Math.max(0, Math.round(n));
  if (safe === 0) return { outside: 0, inside: 1 };
  let outside = 1;
  let inside = safe;
  let d = 2;
  while (d * d <= inside) {
    while (inside % (d * d) === 0) {
      outside *= d;
      inside /= d * d;
    }
    d += d === 2 ? 1 : 2;
  }
  return { outside, inside };
}

/**
 * Computes exact rationalized sqrt(p / q) * symbol:
 *   sqrt(p / q) = sqrt(p * q) / q -> factor squares out of (p * q) -> reduce gcd!
 */
export function sqrtRational(p: number, q = 1, symbol?: string): ExactRadical {
  const safeQ = Math.max(1, Math.round(Math.abs(q)));
  const safeP = Math.round(p);
  if (safeP <= 0) {
    return { num: 0, den: 1, radicand: 1, symbol };
  }

  // Reduce p/q first to prevent overflow on p*q
  const g0 = gcdInt(safeP, safeQ);
  const rp = safeP / g0;
  const rq = safeQ / g0;

  const prod = rp * rq;
  const { outside, inside } = extractSquareFactor(prod);
  const g1 = gcdInt(outside, rq);

  return {
    num: outside / g1,
    den: rq / g1,
    radicand: inside,
    symbol,
  };
}

/**
 * Approximates a non-negative floating-point number x as an exact small rational p / q
 * (e.g., 0.5 -> 1/2, 2.25 -> 9/4, 0.333333 -> 1/3, 1.333333 -> 4/3, 0.666667 -> 2/3).
 * Returns null if x is not within `tol` of any rational with denominator <= maxDen.
 */
export function approximateRational(
  x: number,
  maxDen = 144,
  tol = 1e-5,
): { p: number; q: number } | null {
  if (!Number.isFinite(x) || x < -tol) return null;
  if (Math.abs(x) < tol) return { p: 0, q: 1 };

  // Prefer textbook denominators first for deterministic speed
  const preferredDens = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 18, 24, 25, 36, 48, 64, 72, 100, 144];
  for (const q of preferredDens) {
    if (q > maxDen) continue;
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) <= tol) {
      const g = gcdInt(p, q);
      return { p: p / g, q: q / g };
    }
  }

  // General scan up to maxDen
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) <= tol) {
      const g = gcdInt(p, q);
      return { p: p / g, q: q / g };
    }
  }
  return null;
}

/**
 * Multiplies an ExactRadical by an integer/rational scalar `factor` (e.g. edgeLength = 6).
 */
export function scaleExactRadical(r: ExactRadical, factorNum: number, factorDen = 1): ExactRadical {
  const num = r.num * Math.round(factorNum);
  const den = r.den * Math.max(1, Math.round(Math.abs(factorDen)));
  if (num === 0) return { num: 0, den: 1, radicand: 1, symbol: r.symbol };
  const g = gcdInt(num, den);
  return {
    num: num / g,
    den: den / g,
    radicand: r.radicand,
    symbol: r.symbol,
  };
}

/**
 * Formats an ExactRadical in clean Indonesian textbook LaTeX:
 * - { 0, 1, 1, "a" }   -> "0"
 * - { 1, 1, 1, "a" }   -> "a"
 * - { 1, 1, 2, "a" }   -> "a\\sqrt{2}"
 * - { 1, 2, 2, "a" }   -> "\\frac{a\\sqrt{2}}{2}"
 * - { 1, 3, 6, "a" }   -> "\\frac{a\\sqrt{6}}{3}"
 * - { 3, 2, 1, "a" }   -> "\\frac{3a}{2}"
 * - { 2, 3, 3, "a" }   -> "\\frac{2a\\sqrt{3}}{3}"
 * - { 3, 1, 2 }        -> "3\\sqrt{2}"
 * - { 1, 2, 3 }        -> "\\frac{\\sqrt{3}}{2}"
 */
export function formatExactRadicalLatex(r: ExactRadical): string {
  if (r.num === 0) return "0";
  const sign = r.num < 0 ? "-" : "";
  const absNum = Math.abs(r.num);
  const sym = r.symbol ?? "";
  const hasRoot = r.radicand > 1;
  const rootPart = hasRoot ? `\\sqrt{${r.radicand}}` : "";

  let numerator = "";
  if (sym) {
    numerator = absNum === 1 ? `${sym}${rootPart}` : `${absNum}${sym}${rootPart}`;
  } else {
    if (hasRoot) {
      numerator = absNum === 1 ? rootPart : `${absNum}${rootPart}`;
    } else {
      numerator = String(absNum);
    }
  }

  if (r.den === 1) {
    return `${sign}${numerator}`;
  }
  return `${sign}\\frac{${numerator}}{${r.den}}`;
}

/**
 * Formats a squared value (e.g. dSq = 5/4) cleanly as a rational/integer LaTeX string:
 *   2   -> "2"
 *   5/4 -> "\\frac{5}{4}"
 */
export function formatRationalLatex(x: number): string {
  const rat = approximateRational(x, 144, 1e-5);
  if (rat) {
    if (rat.q === 1) return String(rat.p);
    return `\\frac{${rat.p}}{${rat.q}}`;
  }
  const rounded = Math.round(x);
  if (Math.abs(x - rounded) < 1e-4) return String(rounded);
  return Number(x.toFixed(2)).toString();
}
