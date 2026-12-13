import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, EyeOff, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import AdminSidebar from "@/components/admin/AdminSidebar";
import InstallmentSheet, { type HouseDetails } from "@/components/admin/InstallmentSheet";
import {
  calculateQuote, findInvalid, formatPkr, formatWords, parseNumber,
} from "@/lib/installments";
import "@/styles/urdu-font.css";

const DOWN_OPTIONS = [25, 50];

// One profit % per plan length: what the box starts with, plus quick buttons.
const PROFITS = [
  { field: "profitPct1", label: "1 سال", start: "12", options: [] },
  { field: "profitPct2", label: "2 سال", start: "20", options: [] },
  { field: "profitPct3", label: "3 سال", start: "35", options: [30, 35] },
] as const;
type ProfitField = (typeof PROFITS)[number]["field"];

const PROFIT_ERROR = "منافع 0 سے 100 فیصد کے درمیان ہونا چاہیے۔";
const ERRORS = {
  cashPrice:  "نقد قیمت ہندسوں میں لکھیں، کم از کم 1 لاکھ روپے۔",
  downPct:    "ڈاؤن پیمنٹ 1 سے 90 فیصد کے درمیان ہونی چاہیے۔",
  profitPct1: PROFIT_ERROR,
  profitPct2: PROFIT_ERROR,
  profitPct3: PROFIT_ERROR,
  name:       "پرنٹ کرنے کے لیے نام یا پلاٹ نمبر درج کریں۔",
};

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
              className={`px-4 rounded-md border text-sm font-sans transition-colors ${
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

  const errorFor = (field: keyof typeof input) => (invalid.includes(field) ? ERRORS[field] : undefined);
  // An untouched price box is not a mistake yet.
  const priceError = cashPrice.trim() ? errorFor("cashPrice") : undefined;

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
      <div className="urdu min-h-screen bg-gray-950 text-white print:hidden">
        <AdminSidebar
          nav={
            <button
              onClick={() => navigate("/admin/dashboard")}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
            >
              <ArrowRight className="w-4 h-4" />
              ڈیش بورڈ پر واپس
            </button>
          }
        />

        <main className="md:mr-60 p-4 sm:p-8 pt-20 md:pt-8 max-w-5xl">
          <button
            onClick={() => navigate("/admin/dashboard")}
            className="flex items-center gap-2 text-white/40 hover:text-white text-sm mb-4 transition-colors"
          >
            ڈیش بورڈ <ArrowRight className="w-4 h-4" />
          </button>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white">قسط پلان</h1>
            <p className="text-white/40 text-sm mt-0.5">
              گھر کی نقد قیمت درج کریں اور 1، 2 اور 3 سال کے پلان دیکھیں۔
            </p>
          </div>

          <div className="space-y-6">
            {/* ── House details ── */}
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6 space-y-5">
                <h2 className="text-sm font-semibold text-white/50">گھر کی تفصیلات</h2>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field id="house-name" label="نام یا پلاٹ نمبر" error={nameMissing ? ERRORS.name : undefined}>
                    <Input
                      id="house-name"
                      ref={nameRef}
                      placeholder="مثلاً: پلاٹ G147"
                      value={house.name}
                      onChange={(e) => setDetail("name", e.target.value)}
                      aria-invalid={nameMissing}
                      aria-describedby={nameMissing ? "house-name-error" : undefined}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-location" label="مقام">
                    <Input
                      id="house-location"
                      placeholder="مثلاً: ڈی ایچ اے، پشاور"
                      value={house.location}
                      onChange={(e) => setDetail("location", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-size" label="رقبہ (مرلہ)">
                    <Input
                      id="house-size"
                      inputMode="decimal"
                      placeholder="مثلاً: 5"
                      value={house.size}
                      onChange={(e) => setDetail("size", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="house-buyer" label="خریدار کا نام (اختیاری)">
                    <Input
                      id="house-buyer"
                      placeholder="مثلاً: جناب احمد خلیل"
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
                <h2 className="text-sm font-semibold text-white/50">قیمت اور شرائط</h2>
                <Field id="cash-price" label="نقد قیمت (روپے)" error={priceError}>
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
                      <Amount value={input.cashPrice} /> ({formatWords(input.cashPrice)})
                    </p>
                  )}
                </Field>
                <PercentField
                  id="down-pct"
                  label="ڈاؤن پیمنٹ (نقد قیمت کا فیصد)"
                  options={DOWN_OPTIONS}
                  value={downPct}
                  onChange={setDownPct}
                  error={errorFor("downPct")}
                />
                {quote && (
                  <p className="text-sm text-primary">
                    <Amount value={quote.downPayment} /> ({formatWords(quote.downPayment)})
                  </p>
                )}
                <fieldset>
                  <legend className="flex items-center gap-2 text-white/70 text-sm">
                    ہر پلان کا منافع (نقد قیمت کا فیصد)
                    <EyeOff className="w-3.5 h-3.5 text-white/40" aria-hidden="true" />
                  </legend>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr] gap-5">
                    {PROFITS.map(({ field, label, options }) => (
                      <PercentField
                        key={field}
                        id={field}
                        label={label}
                        options={options}
                        value={profits[field]}
                        onChange={(value) => setProfits((p) => ({ ...p, [field]: value }))}
                        error={errorFor(field)}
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
                        <h3 className="font-bold text-white">{plan.years} سال</h3>
                        <span className="text-xs text-white/40">{plan.months} قسطیں</span>
                      </div>
                      <p className="text-xs text-white/50">ماہانہ قسط</p>
                      <p className="text-2xl font-bold text-primary">{formatWords(plan.monthly)}</p>
                      <Amount value={plan.monthly} className="text-sm text-white/60" />
                      <dl className="mt-3 pt-2 border-t border-white/10 text-xs">
                        {[
                          { label: "آخری قسط", value: plan.lastPayment },
                          { label: "باقی رقم", value: plan.leftToPay },
                          { label: "قسطوں پر کل قیمت", value: plan.installmentPrice },
                          { label: "منافع", value: plan.profit, staffOnly: true },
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
                {cashPrice.trim() ? "پلان دیکھنے کے لیے اوپر دی گئی غلطی درست کریں۔" : "پلان دیکھنے کے لیے نقد قیمت درج کریں۔"}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
              <p className="flex items-center gap-2 text-xs text-white/40">
                <EyeOff className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                منافع صرف یہاں نظر آتا ہے، خریدار کی شیٹ پر نہیں۔
              </p>
              <Button
                onClick={handlePrint}
                disabled={!quote}
                className="bg-primary hover:bg-primary/90 text-white font-semibold gap-2 px-6 h-auto py-0"
              >
                <Printer className="w-4 h-4" />
                پرنٹ / PDF محفوظ کریں
              </Button>
            </div>
          </div>
        </main>
      </div>

      {quote && <InstallmentSheet house={house} quote={quote} />}
    </>
  );
}
