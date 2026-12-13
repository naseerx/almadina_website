import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateQuote, findInvalid, formatPkr, formatWords, parseNumber,
} from "./installments.ts";

const CRORE = 10_000_000;
const LAKH = 100_000;

// What the page starts with: a longer plan carries more profit.
const PROFITS = { profitPct1: 12, profitPct2: 20, profitPct3: 35 };

test("worked example: 3 crore, 25% down", () => {
  const q = calculateQuote({ cashPrice: 3 * CRORE, downPct: 25, ...PROFITS });
  assert.equal(q.downPayment, 75 * LAKH);
  assert.deepEqual(q.plans, [
    { years: 1, months: 12, profit: 36 * LAKH, installmentPrice: 336 * LAKH, leftToPay: 261 * LAKH, monthly: 2_175_000, lastPayment: 2_175_000 },
    { years: 2, months: 24, profit: 60 * LAKH, installmentPrice: 360 * LAKH, leftToPay: 285 * LAKH, monthly: 1_188_000, lastPayment: 1_176_000 },
    { years: 3, months: 36, profit: 105 * LAKH, installmentPrice: 405 * LAKH, leftToPay: 330 * LAKH, monthly: 917_000, lastPayment: 905_000 },
  ]);
});

test("worked example: 3 crore, 50% down", () => {
  const q = calculateQuote({ cashPrice: 3 * CRORE, downPct: 50, ...PROFITS });
  assert.equal(q.downPayment, 150 * LAKH);
  assert.deepEqual(q.plans, [
    { years: 1, months: 12, profit: 36 * LAKH, installmentPrice: 336 * LAKH, leftToPay: 186 * LAKH, monthly: 1_550_000, lastPayment: 1_550_000 },
    { years: 2, months: 24, profit: 60 * LAKH, installmentPrice: 360 * LAKH, leftToPay: 210 * LAKH, monthly: 875_000, lastPayment: 875_000 },
    { years: 3, months: 36, profit: 105 * LAKH, installmentPrice: 405 * LAKH, leftToPay: 255 * LAKH, monthly: 709_000, lastPayment: 685_000 },
  ]);
});

test("each profit changes only its own plan", () => {
  const base = { cashPrice: 3 * CRORE, downPct: 25, ...PROFITS };
  const before = calculateQuote(base).plans;
  const after = calculateQuote({ ...base, profitPct2: 25 }).plans;
  assert.deepEqual(after[0], before[0]);
  assert.equal(after[1].profit, 75 * LAKH);
  assert.deepEqual(after[2], before[2]);
});

test("payments always add up to each plan's installment price exactly", () => {
  const prices = [LAKH, 123_457, 999_999, 47_50_000, 1_83_33_333, 3 * CRORE, 25 * CRORE];
  const downs = [1, 10, 25, 33.3, 50, 90];
  const profits = [0, 12.5, 30, 32.5, 35, 100];
  for (const cashPrice of prices) for (const downPct of downs) for (const pct of profits) {
    const q = calculateQuote({ cashPrice, downPct, profitPct1: pct, profitPct2: pct, profitPct3: pct });
    for (const p of q.plans) {
      const label = JSON.stringify({ cashPrice, downPct, pct, p });
      assert.equal(p.installmentPrice, q.cashPrice + p.profit, label);
      assert.equal(q.downPayment + p.monthly * (p.months - 1) + p.lastPayment, p.installmentPrice, label);
      assert.ok(p.lastPayment > 0, label);
      assert.ok(p.lastPayment <= p.monthly, label);
      assert.ok(Number.isInteger(p.monthly) && Number.isInteger(p.lastPayment), label);
    }
  }
});

test("small balances round to the rupee so the last payment stays positive", () => {
  const q = calculateQuote({ cashPrice: LAKH, downPct: 90, profitPct1: 0, profitPct2: 0, profitPct3: 0 });
  assert.equal(q.plans[2].monthly, 278);
  assert.equal(q.plans[2].lastPayment, 270);
});

test("findInvalid reports only the fields outside the limits", () => {
  const ok = { cashPrice: 3 * CRORE, downPct: 25, ...PROFITS };
  assert.deepEqual(findInvalid(ok), []);
  assert.deepEqual(findInvalid({ ...ok, cashPrice: LAKH, downPct: 1, profitPct1: 0 }), []);
  assert.deepEqual(findInvalid({ ...ok, cashPrice: LAKH, downPct: 90, profitPct3: 100 }), []);
  assert.deepEqual(findInvalid({ ...ok, cashPrice: LAKH - 1 }), ["cashPrice"]);
  assert.deepEqual(findInvalid({ ...ok, downPct: 0 }), ["downPct"]);
  assert.deepEqual(findInvalid({ ...ok, downPct: 100 }), ["downPct"]);
  assert.deepEqual(findInvalid({ ...ok, profitPct2: 101 }), ["profitPct2"]);
  assert.deepEqual(
    findInvalid({ cashPrice: null, downPct: null, profitPct1: null, profitPct2: null, profitPct3: null }),
    ["cashPrice", "downPct", "profitPct1", "profitPct2", "profitPct3"],
  );
});

test("parseNumber accepts commas, spaces, decimals and Urdu digits", () => {
  assert.equal(parseNumber("30000000"), 3 * CRORE);
  assert.equal(parseNumber("3,00,00,000"), 3 * CRORE);
  assert.equal(parseNumber(" 30,000,000 "), 3 * CRORE);
  assert.equal(parseNumber("۳۰۰۰۰۰۰۰"), 3 * CRORE);
  assert.equal(parseNumber("٣٠٠٠٠٠٠٠"), 3 * CRORE);
  assert.equal(parseNumber("۳۲٫۵"), 32.5);
  assert.equal(parseNumber("32.5"), 32.5);
});

test("parseNumber rejects anything that is not a plain number", () => {
  for (const bad of ["", "  ", "abc", "3 crore", "-5", "1.2.3", "1e9", "."]) {
    assert.equal(parseNumber(bad), null, JSON.stringify(bad));
  }
});

test("formatPkr groups digits in lakh and crore", () => {
  assert.equal(formatPkr(3_30_00_000), "Rs 3,30,00,000");
  assert.equal(formatPkr(9_17_000), "Rs 9,17,000");
  assert.equal(formatPkr(278), "Rs 278");
});

test("formatWords gives a short lakh/crore amount", () => {
  assert.equal(formatWords(3 * CRORE), "3 کروڑ");
  assert.equal(formatWords(3_30_00_000), "3.3 کروڑ");
  assert.equal(formatWords(9_17_000), "9.17 لاکھ");
  assert.equal(formatWords(99_99_999), "1 کروڑ");
  assert.equal(formatWords(50_000), "50,000");
});

test("formatWords can answer in English", () => {
  assert.equal(formatWords(3_30_00_000, "en"), "3.3 crore");
  assert.equal(formatWords(9_17_000, "en"), "9.17 lakh");
  assert.equal(formatWords(50_000, "en"), "50,000");
});
