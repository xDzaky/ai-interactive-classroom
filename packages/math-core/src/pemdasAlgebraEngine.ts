/**
 * pemdasAlgebraEngine.ts — V13 Clean Number (A) & Basic Algebra (B) Engines
 *
 * 1. PEMDAS / KABATAKU Step-by-Step Evaluator (safe recursive descent AST — zero eval/Function!)
 * 2. Fraction – Decimal – Percent – Proportion & Rounding Number Line Engine
 * 3. Algebra Expression Anatomy, Like-Term Simplifier, & Substitution Engine
 * 4. Linear Equation Balance Scale Solver (ax + b = c)
 * 5. Number Pattern Dot-Visualizer Engine (Aritmetika, Geometri, Persegi, Segitiga, Fibonacci)
 */
import { gcdInt } from "./exactRadical.js";

// ─── 1. PEMDAS Step-by-Step Evaluator ────────────────────────────────────────

export interface PemdasStep {
  expression: string;
  rule: string;
  evaluatedSubExpr: string;
  resultStr: string;
}

export interface PemdasResult {
  original: string;
  finalValue: number;
  steps: PemdasStep[];
  error?: string;
}

function fmtNum(n: number): string {
  const c = Math.round(n * 1e6) / 1e6;
  if (Math.abs(c - Math.round(c)) < 1e-6) return String(Math.round(c));
  return Number(c.toFixed(4)).toString();
}

function normalizeMathExpr(raw: string): string {
  return raw
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/\s+/g, "");
}

function tokenizeFlat(expr: string): Array<number | string> {
  const tokens: Array<number | string> = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    const prevIsOp = tokens.length === 0 || typeof tokens[tokens.length - 1] === "string";
    if ((ch >= "0" && ch <= "9") || ch === "." || (ch === "-" && prevIsOp)) {
      let start = i;
      if (ch === "-") i++;
      while (i < expr.length && ((expr[i] >= "0" && expr[i] <= "9") || expr[i] === ".")) i++;
      tokens.push(Number(expr.slice(start, i)));
    } else if ("+-*/^".includes(ch)) {
      tokens.push(ch);
      i++;
    } else {
      i++;
    }
  }
  return tokens;
}

function tokensToDisplay(tokens: Array<number | string>): string {
  return tokens
    .map((t) => (typeof t === "number" ? fmtNum(t) : t === "*" ? " × " : t === "/" ? " ÷ " : t === "^" ? "^" : ` ${t} `))
    .join("");
}

function evaluateFlatSegment(expr: string, steps: PemdasStep[], fullTemplate: (s: string) => string): number {
  const tokens = tokenizeFlat(expr);

  const reduceOps = (ops: string[], ruleName: string) => {
    let idx = 1;
    while (idx < tokens.length - 1) {
      const op = tokens[idx];
      if (typeof op === "string" && ops.includes(op)) {
        const a = Number(tokens[idx - 1]);
        const b = Number(tokens[idx + 1]);
        let val = 0;
        if (op === "^") val = Math.pow(a, b);
        else if (op === "*") val = a * b;
        else if (op === "/") val = b === 0 ? NaN : a / b;
        else if (op === "+") val = a + b;
        else if (op === "-") val = a - b;
        const opDisp = op === "*" ? "×" : op === "/" ? "÷" : op;
        const beforeStr = fullTemplate(tokensToDisplay(tokens));
        tokens.splice(idx - 1, 3, val);
        const afterStr = fullTemplate(tokensToDisplay(tokens));
        steps.push({
          expression: afterStr,
          rule: ruleName,
          evaluatedSubExpr: `${fmtNum(a)} ${opDisp} ${fmtNum(b)} = ${fmtNum(val)}`,
          resultStr: beforeStr,
        });
      } else {
        idx += 2;
      }
    }
  };

  reduceOps(["^"], "Pangkat (E)");
  reduceOps(["*", "/"], "Kali / Bagi (MD)");
  reduceOps(["+", "-"], "Tambah / Kurang (AS)");

  return typeof tokens[0] === "number" ? tokens[0] : NaN;
}

/** Evaluates arithmetic expression step-by-step following PEMDAS / KABATAKU */
export function solvePemdasSteps(rawExpr: string): PemdasResult {
  const cleaned = normalizeMathExpr(rawExpr);
  if (!cleaned || !/^[0-9+\-*/^().]+$/.test(cleaned)) {
    return {
      original: rawExpr,
      finalValue: NaN,
      steps: [],
      error: "Ekspresi hanya boleh berisi angka, kurung (), dan operator + − × ÷ ^",
    };
  }

  const steps: PemdasStep[] = [];
  let cur = cleaned;

  let guard = 0;
  while (cur.includes("(") && guard++ < 20) {
    const m = cur.match(/\(([^()]+)\)/);
    if (!m || m.index === undefined) break;
    const startIdx = m.index;
    const endIdx = startIdx + m[0].length;
    const prefix = cur.slice(0, startIdx);
    const suffix = cur.slice(endIdx);
    const innerVal = evaluateFlatSegment(m[1], steps, (sub) => `${prefix}(${sub})${suffix}`);
    const innerStr = fmtNum(innerVal);
    cur = `${prefix}${innerStr}${suffix}`;
    steps.push({
      expression: cur.replace(/\*/g, "×").replace(/\//g, "÷"),
      rule: "Selesaikan Kurung (P)",
      evaluatedSubExpr: `(${m[1].replace(/\*/g, "×").replace(/\//g, "÷")}) = ${innerStr}`,
      resultStr: cur.replace(/\*/g, "×").replace(/\//g, "÷"),
    });
  }

  const finalVal = evaluateFlatSegment(cur, steps, (s) => s.replace(/\*/g, "×").replace(/\//g, "÷"));
  return {
    original: rawExpr,
    finalValue: finalVal,
    steps,
  };
}

// ─── 2. Fraction – Decimal – Percent – Ratio & Rounding ──────────────────────

export interface FractionAnalysis {
  numerator: number;
  denominator: number;
  simplifiedNum: number;
  simplifiedDen: number;
  decimal: number;
  percent: number;
  latex: string;
  simplifiedLatex: string;
  mixedLatex?: string;
}

export function analyzeFraction(numerator: number, denominator: number): FractionAnalysis {
  const den = Math.max(1, Math.round(Math.abs(denominator)));
  const num = Math.round(numerator);
  const g = gcdInt(num, den);
  const sNum = num / g;
  const sDen = den / g;
  const decimal = num / den;
  const percent = decimal * 100;
  let mixedLatex: string | undefined;
  if (Math.abs(sNum) > sDen && sDen > 1) {
    const whole = Math.trunc(sNum / sDen);
    const rem = Math.abs(sNum % sDen);
    if (rem > 0) mixedLatex = `${whole}\\frac{${rem}}{${sDen}}`;
  }
  return {
    numerator: num,
    denominator: den,
    simplifiedNum: sNum,
    simplifiedDen: sDen,
    decimal,
    percent,
    latex: `\\frac{${num}}{${den}}`,
    simplifiedLatex: sDen === 1 ? String(sNum) : `\\frac{${sNum}}{${sDen}}`,
    mixedLatex,
  };
}

export interface RoundingAnalysis {
  value: number;
  place: 1 | 10 | 100 | 1000;
  lowerBound: number;
  upperBound: number;
  midpoint: number;
  rounded: number;
  direction: "up" | "down";
}

export function analyzeRounding(value: number, place: 1 | 10 | 100 | 1000 = 10): RoundingAnalysis {
  const lowerBound = Math.floor(value / place) * place;
  const upperBound = lowerBound + place;
  const midpoint = lowerBound + place / 2;
  const rounded = Math.round(value / place) * place;
  return {
    value,
    place,
    lowerBound,
    upperBound,
    midpoint,
    rounded,
    direction: rounded >= upperBound ? "up" : "down",
  };
}

// ─── 3. Algebra Expression Anatomy, Like-Term Simplifier & Substitution ──────

export interface AlgebraTerm {
  raw: string;
  coefficient: number;
  variable: string; // "" for constant
  isConstant: boolean;
}

export interface AlgebraAnalysis {
  original: string;
  terms: AlgebraTerm[];
  groupedLatex: string;
  simplifiedLatex: string;
  substitutionValue?: number;
  substitutionLatex?: string;
}

export function analyzeAlgebraExpression(
  expr: string,
  substScope?: Record<string, number>,
): AlgebraAnalysis {
  const cleaned = expr.replace(/−/g, "-").replace(/\s+/g, "");
  const matches = cleaned.match(/[+-]?[^+-]+/g) ?? [];
  const terms: AlgebraTerm[] = [];

  for (const raw of matches) {
    const m = raw.match(/^([+-]?\d*(?:\.\d+)?)([a-zA-Z](?:\^\d+)?)?$/);
    if (!m) continue;
    const coeffStr = m[1];
    const variable = m[2] ?? "";
    let coeff = 1;
    if (coeffStr === "" || coeffStr === "+") coeff = variable ? 1 : 0;
    else if (coeffStr === "-") coeff = variable ? -1 : 0;
    else coeff = Number(coeffStr);
    terms.push({
      raw,
      coefficient: coeff,
      variable,
      isConstant: variable === "",
    });
  }

  // Group like terms by variable key
  const groups = new Map<string, number[]>();
  for (const t of terms) {
    const arr = groups.get(t.variable) ?? [];
    arr.push(t.coefficient);
    groups.set(t.variable, arr);
  }

  const varKeys = Array.from(groups.keys()).sort((a, b) => {
    if (a === "") return 1;
    if (b === "") return -1;
    return a.localeCompare(b);
  });

  const groupedParts: string[] = [];
  const simpParts: string[] = [];

  for (const vk of varKeys) {
    const coeffs = groups.get(vk)!;
    const sum = coeffs.reduce((a, b) => a + b, 0);
    if (coeffs.length > 1) {
      const inner = coeffs
        .map((c, idx) => (idx === 0 ? fmtNum(c) : c >= 0 ? `+ ${fmtNum(c)}` : `- ${fmtNum(Math.abs(c))}`))
        .join(" ");
      groupedParts.push(`(${inner})${vk}`);
    } else {
      const c = coeffs[0];
      groupedParts.push(vk ? `${c === 1 ? "" : c === -1 ? "-" : fmtNum(c)}${vk}` : fmtNum(c));
    }

    if (Math.abs(sum) < 1e-9) continue;
    const isFirst = simpParts.length === 0;
    const sign = sum < 0 ? (isFirst ? "-" : " - ") : isFirst ? "" : " + ";
    const absSum = Math.abs(sum);
    const numStr = vk && Math.abs(absSum - 1) < 1e-9 ? "" : fmtNum(absSum);
    simpParts.push(`${sign}${numStr}${vk}`);
  }

  const simplifiedLatex = simpParts.length > 0 ? simpParts.join("") : "0";
  const groupedLatex = groupedParts.join(" + ").replace(/\+\s*-/g, "- ");

  let substitutionValue: number | undefined;
  let substitutionLatex: string | undefined;
  if (substScope && Object.keys(substScope).length > 0) {
    let total = 0;
    const subParts: string[] = [];
    for (const vk of varKeys) {
      const sum = groups.get(vk)!.reduce((a, b) => a + b, 0);
      if (Math.abs(sum) < 1e-9) continue;
      if (vk === "") {
        total += sum;
        subParts.push(fmtNum(sum));
      } else {
        const baseVar = vk.split("^")[0];
        const pow = vk.includes("^") ? Number(vk.split("^")[1]) : 1;
        const val = substScope[baseVar] ?? 0;
        total += sum * Math.pow(val, pow);
        subParts.push(`${fmtNum(sum)}(${fmtNum(val)})${pow > 1 ? `^${pow}` : ""}`);
      }
    }
    substitutionValue = total;
    substitutionLatex = `${subParts.join(" + ").replace(/\+\s*-/g, "- ")} = ${fmtNum(total)}`;
  }

  return {
    original: expr,
    terms,
    groupedLatex,
    simplifiedLatex,
    substitutionValue,
    substitutionLatex,
  };
}

// ─── 4. Linear Equation Balance Scale (ax + b = c) ───────────────────────────

export interface LinearBalanceState {
  a: number;
  b: number;
  c: number;
  solutionX: number;
  equationLatex: string;
  stepsLatex: string[];
}

export function solveLinearBalance(a: number, b: number, c: number): LinearBalanceState {
  const safeA = Math.abs(a) < 1e-9 ? 1 : a;
  const x = (c - b) / safeA;
  const bStr = b === 0 ? "" : b > 0 ? ` + ${fmtNum(b)}` : ` - ${fmtNum(Math.abs(b))}`;
  const aStr = safeA === 1 ? "x" : safeA === -1 ? "-x" : `${fmtNum(safeA)}x`;
  const eq = `${aStr}${bStr} = ${fmtNum(c)}`;

  const steps: string[] = [eq];
  if (b !== 0) {
    const op = b > 0 ? `- ${fmtNum(b)}` : `+ ${fmtNum(Math.abs(b))}`;
    steps.push(`${aStr} = ${fmtNum(c)} ${op} = ${fmtNum(c - b)}`);
  }
  if (safeA !== 1) {
    steps.push(`x = \\frac{${fmtNum(c - b)}}{${fmtNum(safeA)}} = ${fmtNum(x)}`);
  }
  return { a: safeA, b, c, solutionX: x, equationLatex: eq, stepsLatex: steps };
}

// ─── 5. Number Pattern Dot-Visualizer ────────────────────────────────────────

export type NumberPatternKind = "arithmetic" | "geometric" | "square" | "triangular" | "fibonacci";

export interface NumberPatternResult {
  kind: NumberPatternKind;
  name: string;
  formulaLatex: string;
  terms: number[];
}

export function generateNumberPattern(
  kind: NumberPatternKind,
  count = 6,
  a1 = 2,
  diffOrRatio = 3,
): NumberPatternResult {
  const nMax = Math.max(1, Math.min(10, count));
  const terms: number[] = [];

  if (kind === "arithmetic") {
    for (let i = 0; i < nMax; i++) terms.push(a1 + i * diffOrRatio);
    return {
      kind,
      name: "Pola Aritmetika",
      formulaLatex: `U_n = ${fmtNum(a1)} + (n - 1)\\cdot ${fmtNum(diffOrRatio)}`,
      terms,
    };
  }
  if (kind === "geometric") {
    for (let i = 0; i < nMax; i++) terms.push(a1 * Math.pow(diffOrRatio, i));
    return {
      kind,
      name: "Pola Geometri",
      formulaLatex: `U_n = ${fmtNum(a1)} \\cdot ${fmtNum(diffOrRatio)}^{n-1}`,
      terms,
    };
  }
  if (kind === "square") {
    for (let n = 1; n <= nMax; n++) terms.push(n * n);
    return { kind, name: "Pola Bilangan Persegi", formulaLatex: "U_n = n^2", terms };
  }
  if (kind === "triangular") {
    for (let n = 1; n <= nMax; n++) terms.push((n * (n + 1)) / 2);
    return {
      kind,
      name: "Pola Bilangan Segitiga",
      formulaLatex: "U_n = \\frac{n(n + 1)}{2}",
      terms,
    };
  }
  // Fibonacci
  for (let i = 0; i < nMax; i++) {
    terms.push(i < 2 ? 1 : terms[i - 1] + terms[i - 2]);
  }
  return {
    kind: "fibonacci",
    name: "Pola Fibonacci",
    formulaLatex: "U_n = U_{n-1} + U_{n-2}",
    terms,
  };
}
