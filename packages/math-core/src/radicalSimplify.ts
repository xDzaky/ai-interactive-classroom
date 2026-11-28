/**
 * radicalSimplify.ts — V11 Exact Radical & Prime Factorization Engine
 * Pure deterministic arithmetic — zero eval, zero floating-point drift.
 */

export interface SimplifiedSqrt {
  coeff: number;
  radicand: number;
  latex: string;
  text: string;
  value: number;
}

export interface PrimeFactorEntry {
  prime: number;
  exponent: number;
}

export interface CubeRootFactorResult {
  n: number;
  isPerfectCube: boolean;
  exactRoot: number;
  factors: PrimeFactorEntry[];
  factorizationLatex: string;
  groupedLatex: string;
  resultLatex: string;
  unitDigitTrickNote: string;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/**
 * Simplifies sqrt(n) for non-negative integer n into coeff * sqrt(radicand).
 * E.g. 12 -> 2\sqrt{3}, 18 -> 3\sqrt{2}, 36 -> 6, 2 -> \sqrt{2}.
 */
export function simplifySqrt(n: number): SimplifiedSqrt {
  if (n <= 0 || !Number.isFinite(n)) {
    return { coeff: 0, radicand: 1, latex: "0", text: "0", value: 0 };
  }
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) > 1e-6) {
    const v = Math.sqrt(n);
    const s = Number(v.toFixed(2)).toString();
    return { coeff: v, radicand: 1, latex: s, text: s, value: v };
  }

  let coeff = 1;
  let rem = rounded;
  for (let p = 2; p * p <= rem; p++) {
    while (rem % (p * p) === 0) {
      coeff *= p;
      rem /= p * p;
    }
  }

  let latex: string;
  let text: string;
  if (rem === 1) {
    latex = String(coeff);
    text = String(coeff);
  } else if (coeff === 1) {
    latex = `\\sqrt{${rem}}`;
    text = `√${rem}`;
  } else {
    latex = `${coeff}\\sqrt{${rem}}`;
    text = `${coeff}√${rem}`;
  }

  return { coeff, radicand: rem, latex, text, value: Math.sqrt(rounded) };
}

/**
 * Formats an exact rational multiple of sqrt(radicand) with optional symbolic factor (e.g. "a"):
 * e.g. (1, 1, 2, "a") -> "a\\sqrt{2}"
 *      (1, 2, 2, "a") -> "\\frac{1}{2}a\\sqrt{2}"
 *      (1, 3, 3, "a") -> "\\frac{1}{3}a\\sqrt{3}"
 */
export function formatSymbolicRadical(
  num: number,
  den: number,
  radicand: number,
  symbol = "a",
): string {
  if (num === 0) return "0";
  const simp = simplifySqrt(radicand);
  let n = Math.round(num * simp.coeff);
  let d = Math.round(den);
  const g = gcd(n, d);
  n /= g;
  d /= g;

  const radPart = simp.radicand === 1 ? "" : `\\sqrt{${simp.radicand}}`;
  if (d === 1) {
    if (n === 1) return symbol ? `${symbol}${radPart}` : radPart || "1";
    return `${n}${symbol}${radPart}`;
  }
  return `\\frac{${n}}{${d}}${symbol}${radPart}`;
}

export function primeFactorize(n: number): PrimeFactorEntry[] {
  let rem = Math.abs(Math.round(n));
  if (rem <= 1) return [];
  const out: PrimeFactorEntry[] = [];
  for (let p = 2; p * p <= rem; p++) {
    if (rem % p === 0) {
      let exp = 0;
      while (rem % p === 0) {
        rem /= p;
        exp++;
      }
      out.push({ prime: p, exponent: exp });
    }
  }
  if (rem > 1) out.push({ prime: rem, exponent: 1 });
  return out;
}

/**
 * Computes cube root of V via prime factorization (Topic #5 & #6 of All About Cube)
 * plus the Indonesian textbook unit-digit trick table (1³..10³).
 */
export function cubeRootByPrimeFactorization(v: number): CubeRootFactorResult {
  const n = Math.max(1, Math.round(v));
  const exactRoot = Math.cbrt(n);
  const roundedRoot = Math.round(exactRoot);
  const isPerfectCube = roundedRoot * roundedRoot * roundedRoot === n;
  const factors = primeFactorize(n);

  const factorizationLatex =
    factors.length > 0
      ? factors.map((f) => (f.exponent === 1 ? `${f.prime}` : `${f.prime}^{${f.exponent}}`)).join(" \\times ")
      : String(n);

  let groupedLatex = factorizationLatex;
  let resultLatex = isPerfectCube ? String(roundedRoot) : Number(exactRoot.toFixed(2)).toString();

  if (isPerfectCube && factors.length > 0) {
    const inner = factors
      .map((f) => {
        const q = Math.round(f.exponent / 3);
        return q === 1 ? `${f.prime}` : `${f.prime}^{${q}}`;
      })
      .join(" \\times ");
    groupedLatex = `(${inner})^3`;
    resultLatex = `${inner} = ${roundedRoot}`;
  }

  const lastDigit = n % 10;
  const unitPairMap: Record<number, number> = {
    0: 0, 1: 1, 2: 8, 3: 7, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 9,
  };
  const tensGroup = Math.floor(n / 1000);
  const unitDigitTrickNote =
    n >= 1000 && isPerfectCube
      ? `Pisah 3 angka belakang (${String(n % 1000).padStart(3, "0")}): satuan ${lastDigit} ↔ ${unitPairMap[lastDigit]}; depan ${tensGroup} → pangkat tiga ≤ ${tensGroup} adalah ${Math.floor(roundedRoot / 10)}³ = ${Math.floor(roundedRoot / 10) ** 3} → hasil = ${roundedRoot}.`
      : `Akar pangkat tiga dari ${n}: ${roundedRoot}³ = ${roundedRoot ** 3}.`;

  return {
    n,
    isPerfectCube,
    exactRoot: isPerfectCube ? roundedRoot : Number(exactRoot.toFixed(4)),
    factors,
    factorizationLatex,
    groupedLatex,
    resultLatex,
    unitDigitTrickNote,
  };
}
