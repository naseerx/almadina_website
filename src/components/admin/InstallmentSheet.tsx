import { Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import logo from "@/assets/logo-rm.png";
import { SERVICES } from "@/data/services";
import { BUSINESS, SITE } from "@/seo";
import { formatPkr, type Plan, type Quote } from "@/lib/installments";

export interface HouseDetails {
  name: string;
  location: string;
  size: string;
  buyer: string;
}

const URDU = "[font-family:'Noto_Nastaliq_Urdu','Jameel_Noori_Nastaleeq',serif] leading-[2.1]";
// English first, so numbers and Latin names keep the same font as the rest.
const MIXED = "[font-family:Inter,'Noto_Nastaliq_Urdu',sans-serif]";

// +923339221258 → 0333 9221258
const PHONE = BUSINESS.telephone.replace(/^\+92(\d{3})(\d+)$/, "0$1 $2");

const CONTACTS = [
  { icon: Phone, label: "Phone and WhatsApp", value: PHONE },
  { icon: Globe, label: "Website", value: SITE.url.replace("https://www.", "") },
  { icon: Mail, label: "Email", value: BUSINESS.email },
  { icon: MapPin, label: "Office", value: `${BUSINESS.streetAddress}, ${BUSINESS.addressLocality}` },
  { icon: Clock, label: "Open", value: "Saturday to Thursday, 9 AM to 6 PM" },
];

/** The line with a diamond at its end, taken from the logo. */
function LogoLine({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center ${className}`}>
      <span className="h-[1.5px] flex-1 bg-[--copper]" />
      <span className="h-[7px] w-[7px] rotate-45 bg-[--copper]" />
    </span>
  );
}

function SectionTitle({ en, ur }: { en: string; ur: string }) {
  return (
    <div className="flex items-center gap-4">
      <h2 className="text-[15px] font-bold text-[--blue]">{en}</h2>
      <LogoLine className="flex-1" />
      <span dir="rtl" lang="ur" className={`text-[15px] font-bold text-[--blue] ${URDU}`}>{ur}</span>
    </div>
  );
}

function Row({ en, ur, value }: { en: string; ur: string; value: string }) {
  // Nastaliq letters are tall and would touch the line above.
  const height = /[\u0600-\u06ff]/.test(value) ? "leading-[2.3]" : "";
  return (
    <tr className="border-b border-[--line]">
      <th scope="row" className="w-[28%] py-0.5 text-left font-medium text-[--soft]">{en}</th>
      <td dir="auto" className={`py-0.5 text-center text-[15px] font-semibold ${MIXED} ${height}`}>{value}</td>
      <td dir="rtl" lang="ur" className={`w-[28%] py-0.5 text-right text-xs text-[--soft] ${URDU}`}>{ur}</td>
    </tr>
  );
}

function PriceBox({ en, ur, value, dark }: { en: string; ur: string; value: string; dark?: boolean }) {
  return (
    <div className={`flex-1 rounded-lg border-2 border-[--blue] px-5 py-2.5 ${dark ? "bg-[--blue] text-white" : "text-[--blue]"}`}>
      <div className="flex items-center justify-between gap-3 text-xs font-medium">
        <span>{en}</span>
        <span dir="rtl" lang="ur" className={URDU}>{ur}</span>
      </div>
      <p className="text-[26px] font-bold leading-tight tabular-nums whitespace-nowrap">{value}</p>
    </div>
  );
}

function PlanRow({ en, ur, plans, show, main }: {
  en: string;
  ur: string;
  plans: Plan[];
  show: (plan: Plan) => string;
  /** The monthly payment: the number buyers look for first. */
  main?: boolean;
}) {
  return (
    <tr className={`border-b border-[--line] ${main ? "bg-[--tint]" : ""}`}>
      <th scope="row" className={`pl-3 text-left whitespace-nowrap ${main ? "py-2.5 font-bold" : "py-1 font-medium text-[--soft]"}`}>{en}</th>
      {plans.map((plan) => (
        <td
          key={plan.years}
          className={`px-1 text-center tabular-nums whitespace-nowrap ${main ? "text-[19px] font-bold text-[--blue]" : "font-semibold"}`}
        >
          {show(plan)}
        </td>
      ))}
      <td dir="rtl" lang="ur" className={`px-3 text-right text-xs ${main ? "font-bold" : "text-[--soft]"} ${URDU}`}>{ur}</td>
    </tr>
  );
}

/**
 * The buyer's one-page A4 plan sheet, in the colors of the logo. Only visible
 * when printing (or saving as PDF). It shows the cash price and each plan's
 * installment price, but must never show the profit % or amount.
 */
export default function InstallmentSheet({ house, quote }: { house: HouseDetails; quote: Quote }) {
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div
      lang="en"
      className="hidden print:block bg-white font-sans text-sm text-[#1f2937] [--blue:#0060a8] [--copper:#b56b2d] [--line:#d5dee8] [--soft:#4b5563] [--tint:#eaf3fa]"
    >
      {/* No page margin: it leaves browsers no room to print their own date and
          address lines. Exact colors: browsers drop backgrounds otherwise. */}
      <style>{`
        @page { size: A4; margin: 0; }
        @media print { * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      `}</style>

      <div className="h-[5mm] bg-[--blue]" />
      <div className="h-[1.2mm] bg-[--copper]" />

      <div className="px-[14mm] pt-[7mm]">
        <header className="flex items-center justify-between gap-6">
          {/* The file has empty space on the left; pull it back to the margin. */}
          <img src={logo} alt={SITE.name} className="-ml-[4mm] h-auto w-[82mm]" />
          <div className="text-right">
            <h1 className="text-[27px] font-bold leading-tight text-[--blue]">Installment Plan</h1>
            <p lang="ur" className={`text-xl font-bold text-[--copper] ${URDU}`}>قسط پلان</p>
            <p className="text-xs text-[--soft]">{date}</p>
          </div>
        </header>

        <section className="mt-[5mm]">
          <SectionTitle en="House details" ur="گھر کی تفصیلات" />
          <table className="w-full">
            <tbody>
              <Row en="House / plot" ur="گھر / پلاٹ" value={house.name} />
              {house.location && <Row en="Location" ur="مقام" value={house.location} />}
              {house.size && <Row en="Size (marla)" ur="رقبہ (مرلہ)" value={house.size} />}
              {house.buyer && <Row en="Buyer" ur="خریدار" value={house.buyer} />}
            </tbody>
          </table>
        </section>

        <div className="mt-[5mm] flex gap-[5mm]">
          <PriceBox en="Cash price" ur="نقد قیمت" value={formatPkr(quote.cashPrice)} />
          <PriceBox
            en={`Down payment (${quote.downPct}%)`}
            ur={`ڈاؤن پیمنٹ (${quote.downPct} فیصد)`}
            value={formatPkr(quote.downPayment)}
            dark
          />
        </div>

        <section className="mt-[5mm]">
          <SectionTitle en="Choose your plan" ur="اپنا پلان منتخب کریں" />
          <table className="mt-1 w-full table-fixed border-collapse">
            <colgroup>
              <col className="w-[19%]" /><col /><col /><col /><col className="w-[16%]" />
            </colgroup>
            <thead>
              <tr className="bg-[--blue] text-white">
                <td />
                {quote.plans.map((plan) => (
                  <th key={plan.years} scope="col" className="py-1.5 text-base font-bold">
                    {plan.years} {plan.years === 1 ? "year" : "years"}
                    <span dir="rtl" lang="ur" className={`block text-xs font-normal ${URDU}`}>{plan.years} سال</span>
                  </th>
                ))}
                <td />
              </tr>
            </thead>
            <tbody>
              <PlanRow main en="Monthly" ur="ماہانہ قسط" plans={quote.plans} show={(p) => formatPkr(p.monthly)} />
              <PlanRow en="Payments" ur="کل قسطیں" plans={quote.plans} show={(p) => String(p.months)} />
              <PlanRow en="Last payment" ur="آخری قسط" plans={quote.plans} show={(p) => formatPkr(p.lastPayment)} />
              <PlanRow en="Installment price" ur="قسطوں پر کل قیمت" plans={quote.plans} show={(p) => formatPkr(p.installmentPrice)} />
            </tbody>
          </table>
        </section>

        <div className="mt-[4mm] text-xs text-[--soft]">
          <p>The down payment is a percentage of the cash price. The installment price includes the down payment. Final terms are those in the signed agreement.</p>
          <p dir="rtl" lang="ur" className={`mt-0.5 ${URDU}`}>
            ڈاؤن پیمنٹ نقد قیمت کا فیصد ہے۔ قسطوں پر کل قیمت میں ڈاؤن پیمنٹ شامل ہے۔ حتمی شرائط وہی ہوں گی جو دستخط شدہ معاہدے میں درج ہوں گی۔
          </p>
        </div>

        <div className="mt-[14mm] ms-auto w-[72mm] border-t border-[--soft] pt-1 text-center">
          <p className="font-bold">Sultan Muhammad</p>
          <p className="text-xs text-[--soft]">Founder and CEO</p>
        </div>
      </div>

      {/* Fixed, so it sits at the bottom of the paper whatever the content height. */}
      <footer className="fixed inset-x-0 bottom-0">
        <div className="px-[14mm] pb-[3mm] text-center text-[11px] font-medium leading-relaxed text-[--soft]">
          {[SERVICES.slice(0, 3), SERVICES.slice(3)].map((line) => (
            <p key={line[0].slug}>{line.map((service) => service.name).join(" · ")}</p>
          ))}
        </div>
        <div className="h-[1.2mm] bg-[--copper]" />
        <div className="bg-[--blue] px-[14mm] pb-[6mm] pt-[4mm] text-white">
          <p className="mb-2 text-[13px] font-bold">
            {SITE.name}
            <span className="font-normal"> · Construction company in {BUSINESS.addressLocality} since {BUSINESS.foundingDate}</span>
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-[11px]">
            {CONTACTS.map(({ icon: Icon, label, value }) => (
              <li key={label} className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 flex-shrink-0" aria-label={label} />
                {value}
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
