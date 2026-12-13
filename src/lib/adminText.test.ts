import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STAGES, PROJECT_TYPES, COMMON, formatDate, savedTerm, showTerm } from "./adminText.ts";

test("every built-in type and stage has an English name that saves back as the Urdu one", () => {
  const english = new Set<string>();
  for (const urdu of [...PROJECT_TYPES, ...DEFAULT_STAGES]) {
    const shown = showTerm(urdu, "en");
    assert.match(shown, /^[A-Za-z ,]+$/, urdu);
    assert.equal(savedTerm(shown), urdu);
    assert.equal(showTerm(urdu, "ur"), urdu);
    english.add(shown);
  }
  assert.equal(english.size, PROJECT_TYPES.length + DEFAULT_STAGES.length);
});

test("names staff typed themselves are left alone", () => {
  for (const name of ["My own stage", "Farm house", "پہلی منزل", ""]) {
    assert.equal(showTerm(name, "en"), name);
    assert.equal(savedTerm(name), name);
  }
});

test("savedTerm ignores capitals and outer spaces", () => {
  assert.equal(savedTerm("  foundation "), "بنیاد");
  assert.equal(savedTerm("  My own stage "), "My own stage");
});

test("both languages have the same shared text", () => {
  assert.deepEqual(Object.keys(COMMON.en), Object.keys(COMMON.ur));
});

test("formatDate follows the language", () => {
  assert.equal(formatDate("2026-10-24", "en"), "24 Oct 2026");
  assert.match(formatDate("2026-10-24", "ur"), /اکتوبر/);
});
