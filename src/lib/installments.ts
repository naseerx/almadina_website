// Installment pricing for house sales. Pure functions, no React, so the rules
// can be tested on their own (npm test).
//
// Profit and down payment are both a % of the cash price. Each plan length has
// its own profit %; none of them changes with the down payment. All amounts are
// whole rupees.

export type Lang = "ur" | "en";

export interface PlanInput {
  cashPrice: number | null;
  downPct: number | null;
  /** Profit on the 1, 2 and 3 year plans. */
  profitPct1: number | null;
  profitPct2: number | null;
  profitPct3: number | null;
}

export interface Plan {
  years: number;
  /** Number of payments, the last one included. */
  months: number;
  profit: number;
  installmentPrice: number;
  leftToPay: number;
  monthly: number;
  lastPayment: number;
}

export interface Quote {
  cashPrice: number;
  downPct: number;
  downPayment: number;
  plans: Plan[];
}

const ROUND_TO = 1000;

const PROFIT_LIMITS = { min: 0, max: 100 };
const LIMITS = {
  cashPrice: { min: 100_000, max: Number.MAX_SAFE_INTEGER / 1000 },
  downPct: { min: 1, max: 90 },
  profitPct1: PROFIT_LIMITS,
  profitPct2: PROFIT_LIMITS,
  profitPct3: PROFIT_LIMITS,
};

/** Fields that are missing or outside the allowed range. */
export function findInvalid(input: PlanInput): (keyof PlanInput)[] {
  return (Object.keys(LIMITS) as (keyof PlanInput)[]).filter((key) => {
    const value = input[key];
    return value === null || value < LIMITS[key].min || value > LIMITS[key].max;
  });
}

function buildPlan(years: number, profitPct: number, cashPrice: number, downPayment: number): Plan {
  const months = years * 12;
  const profit = Math.round((cashPrice * profitPct) / 100);
  const installmentPrice = cashPrice + profit;
  const leftToPay = installmentPrice - downPayment;
  const payment = (roundTo: number) => Math.ceil(leftToPay / months / roundTo) * roundTo;

  // Rounding each payment up leaves a smaller last one. On a tiny balance that
  // could reach zero or below, so round to the rupee instead.
  let monthly = payment(ROUND_TO);
  if (leftToPay - monthly * (months - 1) <= 0) monthly = payment(1);

  const lastPayment = leftToPay - monthly * (months - 1);
  return { years, months, profit, installmentPrice, leftToPay, monthly, lastPayment };
}

/** Expects input that findInvalid() has passed. */
export function calculateQuote(input: PlanInput): Quote {
  const cashPrice = Math.round(input.cashPrice);
  const downPayment = Math.round((cashPrice * input.downPct) / 100);

  return {
    cashPrice,
    downPct: input.downPct,
    downPayment,
    plans: [input.profitPct1, input.profitPct2, input.profitPct3].map((profitPct, i) =>
      buildPlan(i + 1, profitPct, cashPrice, downPayment),
    ),
  };
}

/** Reads a typed number: commas, spaces and Urdu/Arabic digits are fine. */
export function parseNumber(text: string): number | null {
  const plain = text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".")
    .replace(/[\s,،٬]/g, "");
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : null;
}

const pkr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Full amount with lakh/crore grouping: Rs 3,30,00,000 */
export function formatPkr(amount: number): string {
  return `Rs ${pkr.format(amount)}`;
}

const UNITS = {
  ur: { crore: "کروڑ", lakh: "لاکھ" },
  en: { crore: "crore", lakh: "lakh" },
};

/** Short amount, to 2 decimals: 3.3 کروڑ, 9.17 لاکھ, or 3.3 crore, 9.17 lakh */
export function formatWords(amount: number, lang: Lang = "ur"): string {
  const unit = UNITS[lang];
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const lakh = round2(amount / 100_000);
  if (lakh >= 100) return `${round2(amount / 10_000_000)} ${unit.crore}`;
  if (lakh >= 1) return `${lakh} ${unit.lakh}`;
  return pkr.format(amount);
}
