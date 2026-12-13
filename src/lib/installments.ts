// Installment pricing for house sales. Pure functions, no React, so the rules
// can be tested on their own (npm test).
//
// Profit and down payment are both a % of the cash price; profit does not
// change with the down payment or the plan length. All amounts are whole rupees.

export interface PlanInput {
  cashPrice: number | null;
  downPct: number | null;
  profitPct: number | null;
}

export interface Plan {
  years: number;
  /** Number of payments, the last one included. */
  months: number;
  monthly: number;
  lastPayment: number;
}

export interface Quote {
  cashPrice: number;
  downPct: number;
  profit: number;
  installmentPrice: number;
  downPayment: number;
  leftToPay: number;
  plans: Plan[];
}

const PLAN_YEARS = [1, 2, 3];
const ROUND_TO = 1000;

const LIMITS = {
  cashPrice: { min: 100_000, max: Number.MAX_SAFE_INTEGER / 1000 },
  downPct: { min: 1, max: 90 },
  profitPct: { min: 0, max: 100 },
};

/** Fields that are missing or outside the allowed range. */
export function findInvalid(input: PlanInput): (keyof PlanInput)[] {
  return (Object.keys(LIMITS) as (keyof PlanInput)[]).filter((key) => {
    const value = input[key];
    return value === null || value < LIMITS[key].min || value > LIMITS[key].max;
  });
}

function buildPlan(years: number, leftToPay: number): Plan {
  const months = years * 12;
  const payment = (roundTo: number) => Math.ceil(leftToPay / months / roundTo) * roundTo;

  // Rounding each payment up leaves a smaller last one. On a tiny balance that
  // could reach zero or below, so round to the rupee instead.
  let monthly = payment(ROUND_TO);
  if (leftToPay - monthly * (months - 1) <= 0) monthly = payment(1);

  return { years, months, monthly, lastPayment: leftToPay - monthly * (months - 1) };
}

/** Expects input that findInvalid() has passed. */
export function calculateQuote({ cashPrice, downPct, profitPct }: PlanInput): Quote {
  const price = Math.round(cashPrice);
  const profit = Math.round((price * profitPct) / 100);
  const downPayment = Math.round((price * downPct) / 100);
  const installmentPrice = price + profit;
  const leftToPay = installmentPrice - downPayment;

  return {
    cashPrice: price,
    downPct,
    profit,
    installmentPrice,
    downPayment,
    leftToPay,
    plans: PLAN_YEARS.map((years) => buildPlan(years, leftToPay)),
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

/** Short amount in Urdu, to 2 decimals: 3.3 کروڑ, 9.17 لاکھ */
export function formatWords(amount: number): string {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const lakh = round2(amount / 100_000);
  if (lakh >= 100) return `${round2(amount / 10_000_000)} کروڑ`;
  if (lakh >= 1) return `${lakh} لاکھ`;
  return pkr.format(amount);
}
