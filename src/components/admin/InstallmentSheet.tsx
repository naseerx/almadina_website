import logo from "@/assets/logo-sm.png";
import { BUSINESS, SITE } from "@/seo";
import { formatPkr, type Quote } from "@/lib/installments";

export interface HouseDetails {
  name: string;
  location: string;
  size: string;
  buyer: string;
}

const URDU = "[font-family:'Noto_Nastaliq_Urdu','Jameel_Noori_Nastaleeq',serif] leading-[2.1]";

// +923339221258 → 0333 9221258
const PHONE = BUSINESS.telephone.replace(/^\+92(\d{3})(\d+)$/, "0$1 $2");

function Row({ en, ur, value, strong }: { en: string; ur: string; value: string; strong?: boolean }) {
  return (
    <tr className="border-b border-gray-300">
      <th scope="row" className="py-0.5 text-left font-medium text-gray-700 w-[37%]">{en}</th>
      <td dir="auto" className={`py-0.5 text-center text-black [font-family:Inter,'Noto_Nastaliq_Urdu',sans-serif] ${strong ? "font-bold text-base" : "font-semibold"}`}>
        {value}
      </td>
      <td dir="rtl" lang="ur" className={`py-0.5 text-right text-gray-700 w-[37%] text-xs ${URDU}`}>{ur}</td>
    </tr>
  );
}

function Head({ en, ur }: { en: string; ur: string }) {
  return (
    <th scope="col" className="border border-gray-400 px-2 py-1 font-semibold">
      {en}
      <span dir="rtl" lang="ur" className={`block text-[11px] font-normal ${URDU}`}>{ur}</span>
    </th>
  );
}

/**
 * The buyer's one-page A4 plan sheet. Only visible when printing (or saving as
 * PDF). It shows both prices but must never show the profit % or amount.
 */
export default function InstallmentSheet({ house, quote }: { house: HouseDetails; quote: Quote }) {
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div lang="en" className="hidden print:block bg-white text-black font-sans text-sm">
      <style>{`@page { size: A4; margin: 14mm; }`}</style>

      <header className="flex items-center justify-between gap-6 border-b-2 border-black pb-4">
        <img src={logo} alt={SITE.name} className="h-16 w-auto" />
        <div className="text-right text-xs leading-relaxed text-gray-700">
          <p className="text-base font-bold text-black">{SITE.name}</p>
          <p>{BUSINESS.streetAddress}, {BUSINESS.addressLocality}</p>
          <p>{PHONE} · {SITE.url.replace("https://www.", "")}</p>
        </div>
      </header>

      <div className="flex items-end justify-between mt-5 mb-3">
        <div>
          <h1 className="text-2xl font-bold">Installment Plan</h1>
          <p className="text-xs text-gray-700">{date}</p>
        </div>
        <p dir="rtl" lang="ur" className={`text-2xl font-bold ${URDU}`}>قسط پلان</p>
      </div>

      <table className="w-full border-t border-gray-300">
        <tbody>
          <Row en="House / plot" ur="گھر / پلاٹ" value={house.name} />
          {house.location && <Row en="Location" ur="مقام" value={house.location} />}
          {house.size && <Row en="Size (marla)" ur="رقبہ (مرلہ)" value={house.size} />}
          {house.buyer && <Row en="Buyer" ur="خریدار" value={house.buyer} />}
          <Row en="Cash price" ur="نقد قیمت" value={formatPkr(quote.cashPrice)} />
          <Row en="Installment price" ur="قسطوں پر کل قیمت" value={formatPkr(quote.installmentPrice)} strong />
          <Row
            en={`Down payment (${quote.downPct}% of cash price)`}
            ur={`ڈاؤن پیمنٹ (نقد قیمت کا ${quote.downPct} فیصد)`}
            value={formatPkr(quote.downPayment)}
          />
          <Row en="Left to pay in installments" ur="قسطوں میں باقی رقم" value={formatPkr(quote.leftToPay)} />
        </tbody>
      </table>

      <table className="w-full mt-6 border-collapse text-center">
        <thead>
          <tr className="bg-gray-100">
            <Head en="Plan" ur="مدت" />
            <Head en="Payments" ur="کل قسطیں" />
            <Head en="Monthly" ur="ماہانہ قسط" />
            <Head en="Last payment" ur="آخری قسط" />
            <Head en="Total price" ur="کل قیمت" />
          </tr>
        </thead>
        <tbody>
          {quote.plans.map((plan) => (
            <tr key={plan.years}>
              <td className="border border-gray-400 px-2 py-1.5 font-semibold whitespace-nowrap">
                {plan.years} {plan.years === 1 ? "year" : "years"}
                <span dir="rtl" lang="ur" className={`block text-[11px] font-normal ${URDU}`}>{plan.years} سال</span>
              </td>
              <td className="border border-gray-400 px-2 py-1.5">{plan.months}</td>
              <td className="border border-gray-400 px-2 py-1.5 text-base font-bold whitespace-nowrap">{formatPkr(plan.monthly)}</td>
              <td className="border border-gray-400 px-2 py-1.5 whitespace-nowrap">{formatPkr(plan.lastPayment)}</td>
              <td className="border border-gray-400 px-2 py-1.5 whitespace-nowrap">{formatPkr(quote.installmentPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="mt-6 text-xs text-gray-700">
        <p>The total price includes the down payment. Final terms are those in the signed agreement.</p>
        <p dir="rtl" lang="ur" className={`mt-1 ${URDU}`}>
          کل قیمت میں ڈاؤن پیمنٹ شامل ہے۔ حتمی شرائط وہی ہوں گی جو دستخط شدہ معاہدے میں درج ہوں گی۔
        </p>
      </footer>
    </div>
  );
}
