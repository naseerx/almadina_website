# Installment plan calculator: design

Date: 2026-12-13 · Status: approved, built 2026-12-13

## Purpose

Al-Madina plans to sell DHA houses on installments. Staff need to enter a house
and its cash price, see 1, 2 and 3 year plans straight away, and hand the buyer
a clear one-page sheet.

It works when staff can go from a cash price to a printed or PDF plan sheet
without doing any sums, and the numbers always add up to the total exactly.

## Decisions

| Topic | Decision |
|---|---|
| Where | New page in the admin dashboard, behind the existing login |
| Profit | % of the full cash price. Buttons for 30% and 35%, or any typed %. Default 35% |
| Down payment | % of the cash price. Buttons for 25% and 50%, or any typed %. Default 25% |
| Plan length | 1, 2 and 3 years, always shown together |
| Payments | Monthly only: 12, 24 or 36 |
| Output | On screen, plus a one-page A4 sheet in English and Urdu, printed or saved as PDF by the browser |
| Prices on the sheet | Cash price and installment price are both shown. Profit % and profit amount are not |
| Storage | None. Nothing is saved, no database changes |

Profit depends only on the cash price and the chosen %. It does not change with
the down payment or plan length. To reward a 50% down payment, staff choose a
lower profit %.

## Calculation

All amounts are whole rupees.

    profit           = round(cash price x profit %)
    down payment     = round(cash price x down payment %)
    installment price = cash price + profit
    left to pay      = installment price - down payment
    monthly          = left to pay / months, rounded UP to the nearest Rs 1,000
    last payment     = left to pay - monthly x (months - 1)

Down payment + all monthly payments + last payment always equals the
installment price.

If the amount left is so small that rounding to Rs 1,000 would make the last
payment zero or negative, round up to the nearest Rs 1 instead.

### Limits

| Input | Allowed |
|---|---|
| Cash price | Rs 1,00,000 or more |
| Down payment | 1% to 90% |
| Profit | 0% to 100% |

Decimals such as 32.5% are allowed. Outside these limits no plans are shown, the
field shows a message in Urdu, and printing is disabled.

### Worked example (also the main test)

Cash price 3 crore, profit 35%, installment price 4.05 crore.

| Down payment | Left to pay | 12 months | 24 months | 36 months |
|---|---|---|---|---|
| 25% = 75,00,000 | 3,30,00,000 | 27,50,000 | 13,75,000 | 9,17,000 (last 9,05,000) |
| 50% = 1,50,00,000 | 2,55,00,000 | 21,25,000 | 10,63,000 (last 10,51,000) | 7,09,000 (last 6,85,000) |

## Staff screen

Route `/admin/installments`, opened from a "قسط پلان" button next to
"نیا پروجیکٹ" on the dashboard. Urdu, same style as the other admin pages, and
usable on a phone.

- House details: name or plot number (required to print), location, size in
  marla, buyer name (optional).
- Cash price: accepts commas and Urdu digits. Shows the amount in lakh/crore
  underneath while typing.
- Down payment and profit: two quick buttons each, plus a box for another %.
- Results update while typing: profit, installment price, down payment, amount
  left, and three plan cards with the monthly amount, number of payments and the
  last payment when it differs.
- "Print / Save PDF" button.

## Buyer sheet

One A4 page, English and Urdu labels together:

- Al-Madina logo, name, phone, address, and today's date
- House name or plot, location, size, and buyer name if entered (empty fields
  are left out)
- Cash price, installment price, down payment (amount and %), amount left
- Table of the three plans: length, number of payments, monthly amount, last
  payment, total
- A short line in both languages: the final terms are those in the signed
  agreement

Amounts use full digits with lakh grouping (Rs 3,30,00,000). The sheet never
contains the profit % or profit amount. Printing hides the rest of the page.

## Code

| File | Job |
|---|---|
| `src/lib/installments.ts` | Calculation, limits, number parsing and formatting. No React |
| `src/lib/installments.test.ts` | Tests, run by Node's built-in test runner (`npm test`), no new packages |
| `src/pages/admin/AdminInstallments.tsx` | Form, results, print button |
| `src/components/admin/InstallmentSheet.tsx` | The printable sheet |
| `src/App.tsx` | Lazy-loaded route inside the existing `AdminGate` |
| `src/pages/admin/AdminDashboard.tsx` | The new button |

Company phone and address come from `BUSINESS` and `SITE` in `src/seo.ts`.

## Testing

- Automatic: the worked example above, totals always adding up over many
  prices and percentages, the small-balance rule, limits, Urdu digits, commas,
  lakh/crore text.
- By hand: desktop and phone width, real Urdu rendering, a saved PDF that fits
  one page in black and white, no profit figure anywhere on it.
- `npm run build` and lint pass, and public pages are unchanged.

## Not included

Saving plans, buyer records, payment tracking, quarterly or balloon payments,
late fees, contracts. Late-payment terms should be agreed with a lawyer and, if
wanted, a scholar before any of that is built.
