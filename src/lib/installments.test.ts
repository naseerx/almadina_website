import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateQuote, findInvalid, formatPkr, formatWords, parseNumber,
} from "./installments.ts";

const CRORE = 10_000_000;
const LAKH = 100_000;

test("worked example: 3 crore, 35% profit, 25% down", () => {
  const q = calculateQuote({ cashPrice: 3 * CRORE, downPct: 25, profitPct: 35 });
  assert.equal(q.profit, 105 * LAKH);
  assert.equal(q.installmentPrice, 405 * LAKH);
  assert.equal(q.downPayment, 75 * LAKH);
  assert.equal(q.leftToPay, 330 * LAKH);
  assert.deepEqual(q.plans, [
    { years: 1, months: 12, monthly: 2_750_000, lastPayment: 2_750_000 },
    { years: 2, months: 24, monthly: 1_375_000, lastPayment: 1_375_000 },
    { years: 3, months: 36, monthly: 917_000, lastPayment: 905_000 },
  ]);
});

test("worked example: 3 crore, 35% profit, 50% down", () => {
  const q = calculateQuote({ cashPrice: 3 * CRORE, downPct: 50, profitPct: 35 });
  assert.equal(q.installmentPrice, 405 * LAKH);
  assert.equal(q.downPayment, 150 * LAKH);
  assert.equal(q.leftToPay, 255 * LAKH);
  assert.deepEqual(q.plans, [
    { years: 1, months: 12, monthly: 2_125_000, lastPayment: 2_125_000 },
    { years: 2, months: 24, monthly: 1_063_000, lastPayment: 1_051_000 },
    { years: 3, months: 36, monthly: 709_000, lastPayment: 685_000 },
  ]);
});

test("payments always add up to the installment price exactly", () => {
  const prices = [LAKH, 123_457, 999_999, 47_50_000, 1_83_33_333, 3 * CRORE, 25 * CRORE];
  const downs = [1, 10, 25, 33.3, 50, 90];
  const profits = [0, 12.5, 30, 32.5, 35, 100];
  for (const cashPrice of prices) for (const downPct of downs) for (const profitPct of profits) {
    const q = calculateQuote({ cashPrice, downPct, profitPct });
    for (const p of q.plans) {
      const label = JSON.stringify({ cashPrice, downPct, profitPct, p });
      assert.equal(q.downPayment + p.monthly * (p.months - 1) + p.lastPayment, q.installmentPrice, label);
      assert.ok(p.lastPayment > 0, label);
      assert.ok(p.lastPayment <= p.monthly, label);
      assert.ok(Number.isInteger(p.monthly) && Number.isInteger(p.lastPayment), label);
    }
  }
});

test("small balances round to the rupee so the last payment stays positive", () => {
  const q = calculateQuote({ cashPrice: LAKH, downPct: 90, profitPct: 0 });
  assert.deepEqual(q.plans[2], { years: 3, months: 36, monthly: 278, lastPayment: 270 });
});

test("findInvalid reports only the fields outside the limits", () => {
  const ok = { cashPrice: 3 * CRORE, downPct: 25, profitPct: 35 };
  assert.deepEqual(findInvalid(ok), []);
  assert.deepEqual(findInvalid({ cashPrice: LAKH, downPct: 1, profitPct: 0 }), []);
  assert.deepEqual(findInvalid({ cashPrice: LAKH, downPct: 90, profitPct: 100 }), []);
  assert.deepEqual(findInvalid({ ...ok, cashPrice: LAKH - 1 }), ["cashPrice"]);
  assert.deepEqual(findInvalid({ ...ok, downPct: 0 }), ["downPct"]);
  assert.deepEqual(findInvalid({ ...ok, downPct: 100 }), ["downPct"]);
  assert.deepEqual(findInvalid({ ...ok, profitPct: 101 }), ["profitPct"]);
  assert.deepEqual(findInvalid({ cashPrice: null, downPct: null, profitPct: null }), ["cashPrice", "downPct", "profitPct"]);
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
