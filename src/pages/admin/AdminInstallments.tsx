import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, EyeOff, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import AdminSidebar from "@/components/admin/AdminSidebar";
import InstallmentSheet, { type HouseDetails } from "@/components/admin/InstallmentSheet";
import { useAdminLang } from "@/hooks/useAdminLang";
import {
  calculateQuote, findInvalid, formatPkr, formatWords, parseNumber,
} from "@/lib/installments";
import "@/styles/urdu-font.css";

const DOWN_OPTIONS = [25, 50];

// One profit % per plan length: what the box starts with, plus quick buttons.
const PROFITS = [
  { field: "profitPct1", years: 1, start: "12", options: [] },
  { field: "profitPct2", years: 2, start: "20", options: [] },
  { field: "profitPct3", years: 3, start: "35", options: [30, 35] },
] as const;
type ProfitField = (typeof PROFITS)[number]["field"];

const UR = {
  back: "ڈیش بورڈ پر واپس",
  dashboard: "ڈیش بورڈ",
  title: "قسط پلان",
  intro: "گھر کی نقد قیمت درج کریں اور 1، 2 اور 3 سال کے پلان دیکھیں۔",
  houseHeading: "گھر کی تفصیلات",
  name: "نام یا پلاٹ نمبر",
  nameExample: "مثلاً: پلاٹ G147",
  nameMissing: "پرنٹ کرنے کے لیے نام یا پلاٹ نمبر درج کریں۔",
  location: "مقام",
  locationExample: "مثلاً: ڈی ایچ اے، پشاور",
  size: "رقبہ (مرلہ)",
  sizeExample: "مثلاً: 5",
  buyer: "خریدار کا نام (اختیاری)",
  buyerExample: "مثلاً: جناب احمد خلیل",
  termsHeading: "قیمت اور شرائط",
  cashPrice: "نقد قیمت (روپے)",
  cashPriceError: "نقد قیمت ہندسوں میں لکھیں، کم از کم 1 لاکھ روپے۔",
  downPayment: "ڈاؤن پیمنٹ (نقد قیمت کا فیصد)",
  downPaymentError: "ڈاؤن پیمنٹ 1 سے 90 فیصد کے درمیان ہونی چاہیے۔",
  planProfit: "ہر پلان کا منافع (نقد قیمت کا فیصد)",
  profitError: "منافع 0 سے 100 فیصد کے درمیان ہونا چاہیے۔",
  years: (n: number) => `${n} سال`,
  payments: (n: number) => `${n} قسطیں`,
  monthly: "ماہانہ قسط",
  lastPayment: "آخری قسط",
  leftToPay: "باقی رقم",
  installmentPrice: "قسطوں پر کل قیمت",
  profit: "منافع",
  fixErrors: "پلان دیکھنے کے لیے اوپر دی گئی غلطی درست کریں۔",
  enterPrice: "پلان دیکھنے کے لیے نقد قیمت درج کریں۔",
  profitPrivate: "منافع صرف یہاں نظر آتا ہے، خریدار کی شیٹ پر نہیں۔",
  print: "پرنٹ / PDF محفوظ کریں",
};

const EN: typeof UR = {
  back: "Back to dashboard",
  dashboard: "Dashboard",
  title: "Installment plan",
  intro: "Enter the cash price of the house to see the 1, 2 and 3 year plans.",
  houseHeading: "House details",
  name: "Name or plot number",
  nameExample: "Example: Plot G147",
  nameMissing: "Enter a name or plot number before printing.",
  location: "Location",
  locationExample: "Example: DHA, Peshawar",
  size: "Size (marla)",
  sizeExample: "Example: 5",
  buyer: "Buyer name (optional)",
  buyerExample: "Example: Ahmad Khalil",
  termsHeading: "Price and terms",
  cashPrice: "Cash price (rupees)",
  cashPriceError: "Enter the cash price as a number, at least 1 lakh rupees.",
  downPayment: "Down payment (% of cash price)",
  downPaymentError: "Down payment must be between 1% and 90%.",
  planProfit: "Profit on each plan (% of cash price)",
  profitError: "Profit must be between 0% and 100%.",
  years: (n) => (n === 1 ? "1 year" : `${n} years`),
  payments: (n) => `${n} payments`,
  monthly: "Monthly payment",
  lastPayment: "Last payment",
  leftToPay: "Left to pay",
  installmentPrice: "Installment price",
  profit: "Profit",
  fixErrors: "Fix the error above to see the plans.",
  enterPrice: "Enter the cash price to see the plans.",
  profitPrivate: "Profit is shown only here, not on the buyer's sheet.",
  print: "Print / save PDF",
};

const TEXT = { ur: UR, en: EN };

const inputClass =
  "bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary";

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-white/70 text-sm">{label}</Label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

/** Quick buttons (if any) plus a box for any other percentage. */
function PercentField({ id, label, options, value, onChange, error }: {
  id: string;
  label: string;
  options: readonly number[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="flex items-center gap-2">
        {options.map((option) => {
          const selected = parseNumber(value) === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(String(option))}
              className={`min-h-10 px-4 rounded-md border text-sm font-sans transition-colors ${
                selected
                  ? "bg-primary border-primary text-white font-semibold"
                  : "bg-white/5 border-white/20 text-white/70 hover:bg-white/10"
              }`}
            >
              {option}%
            </button>
          );
        })}
        <div className="relative flex-1 min-w-[6rem]">
          <Input
            id={id}
            dir="ltr"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`${inputClass} pr-9 font-sans`}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 font-sans pointer-events-none">%</span>
        </div>
      </div>
    </Field>
  );
}

function Amount({ value, className = "" }: { value: number; className?: string }) {
  return <span dir="ltr" className={`font-sans tabular-nums whitespace-nowrap ${className}`}>{formatPkr(value)}</span>;
}

export default function AdminInstallments() {
  const navigate = useNavigate();
  const { lang, setLang } = useAdminLang();
  const t = TEXT[lang];
  const isUrdu = lang === "ur";
  const BackIcon = isUrdu ? ArrowRight : ArrowLeft;
  const nameRef = useRef<HTMLInputElement>(null);

  const [house, setHouse] = useState<HouseDetails>({ name: "", location: "", size: "", buyer: "" });
  const [cashPrice, setCashPrice] = useState("");
  const [downPct, setDownPct] = useState(String(DOWN_OPTIONS[0]));
  const [profits, setProfits] = useState(
    () => Object.fromEntries(PROFITS.map((p) => [p.field, p.start])) as Record<ProfitField, string>,
  );
  const [nameMissing, setNameMissing] = useState(false);

  const input = {
    cashPrice: parseNumber(cashPrice),
    downPct: parseNumber(downPct),
    profitPct1: parseNumber(profits.profitPct1),
    profitPct2: parseNumber(profits.profitPct2),
    profitPct3: parseNumber(profits.profitPct3),
  };
  const invalid = findInvalid(input);
  const quote = invalid.length ? null : calculateQuote(input);

  const errorFor = (field: keyof typeof input, message: string) => (invalid.includes(field) ? message : undefined);
  // An untouched price box is not a mistake yet.
  const priceError = cashPrice.trim() ? errorFor("cashPrice", t.cashPriceError) : undefined;

  const setDetail = (field: keyof HouseDetails, value: string) => {
    setHouse((h) => ({ ...h, [field]: value }));
    if (field === "name") setNameMissing(false);
  };

  const handlePrint = () => {
    if (!house.name.trim()) {
      setNameMissing(true);
      nameRef.current?.focus();
      return;
    }
    // Browsers use the page title as the PDF file name.
    const title = document.title;
    document.title = `Installment plan - ${house.name.trim()}`;
    window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
    window.print();
  };

  return (
    <>
      <div lang={lang} className={`${isUrdu ? "urdu" : "font-sans"} min-h-screen bg-gray-950 text-white print:hidden`}>
        <AdminSidebar
          lang={lang}
          onLangChange={setLang}
          nav={
            <button
              onClick={() => navigate("/admin/dashboard")}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
            >
              <BackIcon className="w-4 h-4" />
              {t.back}
            </button>
          }
        />

        <main className="md:ms-60 p-4 sm:p-8 pt-20 md:pt-8 max-w-5xl">
          <button
            onClick={() => navigate("/admin/dashboard")}
            className={`flex items-center gap-2 text-white/40 hover:text-white text-sm mb-4 transition-colors ${isUrdu ? "" : "flex-row-reverse"}`}
          >
            {t.dashboard} <BackIcon className="w-4 h-4" />
          </button>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white">{t.title}</h1>
            <p className="text-white/40 text-sm mt-0.5">
              {t.intro}
            </p>
          </div>

          <div className="space-y-6">
            {/* ── House details ── */}
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6 space-y-5">
                <h2 className="text-sm font-semibold text-white/50">{t.houseHeading}</h2>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field id="house-name" label={t.name} error={nameMissing ? t.nameMissing : undefined}>
                    <Input
                      id="house-name"
                      ref={nameRef}
                      placeholder={t.nameExample}
                      value={house.name}
                      onChange={(e) => setDetail("name", e.target.value)}
                      aria-invalid={nameMissing}
                      aria-describedby={nameMissing ? "house-name-error" : undefined}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-location" label={t.location}>
                    <Input
                      id="house-location"
                      placeholder={t.locationExample}
                      value={house.location}
                      onChange={(e) => setDetail("location", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-size" label={t.size}>
                    <Input
                      id="house-size"
                      inputMode="decimal"
                      placeholder={t.sizeExample}
                      value={house.size}
                      onChange={(e) => setDetail("size", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-buyer" label={t.buyer}>
                    <Input
                      id="house-buyer"
                      placeholder={t.buyerExample}
                      value={house.buyer}
                      onChange={(e) => setDetail("buyer", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </CardContent>
            </Card>

            {/* ── Price and terms ── */}
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6 space-y-5">
                <h2 className="text-sm font-semibold text-white/50">{t.termsHeading}</h2>
                <Field id="cash-price" label={t.cashPrice} error={priceError}>
                  <Input
                    id="cash-price"
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="30000000"
                    value={cashPrice}
                    onChange={(e) => setCashPrice(e.target.value)}
                    aria-invalid={!!priceError}
                    aria-describedby={priceError ? "cash-price-error" : undefined}
                    className={`${inputClass} font-sans`}
                  />
                  {cashPrice.trim() && !priceError && (
                    <p className="text-sm text-primary">
                      <Amount value={input.cashPrice} /> ({formatWords(input.cashPrice, lang)})
                    </p>
                  )}
                </Field>
                <PercentField
                  id="down-pct"
                  label={t.downPayment}
                  options={DOWN_OPTIONS}
                  value={downPct}
                  onChange={setDownPct}
                  error={errorFor("downPct", t.downPaymentError)}
                />
                {quote && (
                  <p className="text-sm text-primary">
                    <Amount value={quote.downPayment} /> ({formatWords(quote.downPayment, lang)})
                  </p>
                )}
                <fieldset>
                  <legend className={`flex items-center gap-2 text-white/70 text-sm ${isUrdu ? "" : "mb-3"}`}>
                    {t.planProfit}
                    <EyeOff className="w-3.5 h-3.5 text-white/40" aria-hidden="true" />
                  </legend>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr] gap-5">
                    {PROFITS.map(({ field, years, options }) => (
                      <PercentField
                        key={field}
                        id={field}
                        label={t.years(years)}
                        options={options}
                        value={profits[field]}
                        onChange={(value) => setProfits((p) => ({ ...p, [field]: value }))}
                        error={errorFor(field, t.profitError)}
                      />
                    ))}
                  </div>
                </fieldset>
              </CardContent>
            </Card>

            {/* ── Result ── */}
            {quote ? (
              <div className="grid md:grid-cols-3 gap-4">
                {quote.plans.map((plan) => (
                  <Card key={plan.years} className="bg-white/5 border-white/10">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white">{t.years(plan.years)}</h3>
                        <span className="text-xs text-white/40">{t.payments(plan.months)}</span>
                      </div>
                      <p className={`text-xs text-white/50 ${isUrdu ? "" : "mt-3 mb-1"}`}>{t.monthly}</p>
                      <p className="text-2xl font-bold text-primary">{formatWords(plan.monthly, lang)}</p>
                      <Amount value={plan.monthly} className="text-sm text-white/60" />
                      <dl className={`mt-3 border-t border-white/10 text-xs ${isUrdu ? "pt-2" : "pt-3 space-y-2"}`}>
                        {[
                          { label: t.lastPayment, value: plan.lastPayment },
                          { label: t.leftToPay, value: plan.leftToPay },
                          { label: t.installmentPrice, value: plan.installmentPrice },
                          { label: t.profit, value: plan.profit, staffOnly: true },
                        ].map(({ label, value, staffOnly }) => (
                          <div key={label} className="flex items-center justify-between gap-2">
                            <dt className="flex items-center gap-2 text-white/50">
                              {label}
                              {staffOnly && <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
                            </dt>
                            <dd><Amount value={value} className="text-white" /></dd>
                          </div>
                        ))}
                      </dl>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-white/40 text-sm py-8">
                {cashPrice.trim() ? t.fixErrors : t.enterPrice}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
              <p className="flex items-center gap-2 text-xs text-white/40">
                <EyeOff className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                {t.profitPrivate}
              </p>
              <Button
                onClick={handlePrint}
                disabled={!quote}
                className={`bg-primary hover:bg-primary/90 text-white font-semibold gap-2 px-6 ${isUrdu ? "h-auto py-0" : ""}`}
              >
                <Printer className="w-4 h-4" />
                {t.print}
              </Button>
            </div>
          </div>
        </main>
      </div>

      {quote && <InstallmentSheet house={house} quote={quote} />}
    </>
  );
}
