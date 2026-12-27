import { useMemo, useState } from "react";

const money = (n: number) => new Intl.NumberFormat("bn-BD", {
  maximumFractionDigits: 2
}).format(Number.isFinite(n) ? n : 0);

export default function Calculator() {
  const [area, setArea] = useState("33");
  const [yieldKg, setYieldKg] = useState("1200");
  const [price, setPrice] = useState("35");
  const [costs, setCosts] = useState({
    seed: "800", fertilizer: "2500", pesticide: "700",
    labour: "3000", irrigation: "800", other: "500"
  });

  const result = useMemo(() => {
    const totalCost = Object.values(costs).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const safeArea = Math.max(0, Number(area) || 0);
    const safeYield = Math.max(0, Number(yieldKg) || 0);
    const safePrice = Math.max(0, Number(price) || 0);
    const revenue = safeYield * safePrice;
    return {
      totalCost,
      revenue,
      profit: revenue - totalCost,
      perDecimal: safeArea > 0 ? totalCost / safeArea : 0,
      perAcreCost: safeArea > 0 ? totalCost * 100 / safeArea : 0,
      perAcreRevenue: safeArea > 0 ? revenue * 100 / safeArea : 0,
      perAcre: safeArea > 0 ? (revenue - totalCost) * 100 / safeArea : 0,
      breakEven: safeYield > 0 ? totalCost / safeYield : 0
    };
  }, [area, yieldKg, price, costs]);

  const updateCost = (key: keyof typeof costs, value: string) =>
    setCosts(previous => ({ ...previous, [key]: value }));

  const fields: [keyof typeof costs, string][] = [
    ["seed", "বীজের খরচ"], ["fertilizer", "সার ও মাটির উপকরণ"],
    ["pesticide", "বালাই দমন"], ["labour", "শ্রমিক ও জমি প্রস্তুত"],
    ["irrigation", "সেচ ও জ্বালানি"], ["other", "পরিবহন ও অন্যান্য"]
  ];

  return <div className="calculator-layout">
    <div className="card calculator-card">
      <h2>জমি ও উৎপাদনের তথ্য</h2>
      <p className="calculator-help">সব অর্থের পরিমাণ বাংলাদেশি টাকা (৳) হিসেবে লিখুন।</p>
      <label className="calculator-field">জমির পরিমাণ (শতাংশ / ডেসিমেল)
        <input type="number" min="0" step="0.01" value={area} onChange={e => setArea(e.target.value)} />
      </label>
      <label className="calculator-field">মোট উৎপাদন (কেজি)
        <input type="number" min="0" step="0.1" value={yieldKg} onChange={e => setYieldKg(e.target.value)} />
      </label>
      <label className="calculator-field">প্রতি কেজি বিক্রয়মূল্য (৳)
        <input type="number" min="0" step="0.1" value={price} onChange={e => setPrice(e.target.value)} />
      </label>
      <h2 className="calculator-subheading">উৎপাদন খরচ</h2>
      <div className="calculator-cost-grid">
        {fields.map(([key, label]) => <label className="calculator-field" key={key}>{label} (৳)
          <input type="number" min="0" step="1" value={costs[key]} onChange={e => updateCost(key, e.target.value)} />
        </label>)}
      </div>
    </div>
    <aside className="card calculator-result" aria-live="polite">
      <span className="eyebrow">আপনার হিসাব</span>
      <h2>সম্ভাব্য লাভ-ক্ষতি</h2>
      <div className="calculator-total"><small>মোট উৎপাদন খরচ</small><strong>৳ {money(result.totalCost)}</strong></div>
      <div className="calculator-total"><small>সম্ভাব্য বিক্রয় আয়</small><strong>৳ {money(result.revenue)}</strong></div>
      <div className="calculator-profit">
        <small>{result.profit >= 0 ? "সম্ভাব্য নিট লাভ" : "সম্ভাব্য নিট ক্ষতি"}</small>
        <strong>৳ {money(Math.abs(result.profit))}</strong>
      </div>
      <p className="calculator-note">প্রতি শতাংশে খরচ: ৳ {money(result.perDecimal)}</p>
      <p className="calculator-note">প্রতি একরে আনুমানিক খরচ: ৳ {money(result.perAcreCost)}</p>
      <p className="calculator-note">প্রতি একরে আনুমানিক বিক্রয় আয়: ৳ {money(result.perAcreRevenue)}</p>
      <p className="calculator-note">প্রতি একরে সম্ভাব্য লাভ/ক্ষতি: ৳ {money(result.perAcre)}</p>
      <p className="calculator-note">খরচ তুলতে ন্যূনতম বিক্রয়মূল্য: ৳ {money(result.breakEven)} / কেজি</p>
      <button type="button" className="calculator-reset" onClick={() => {
        setArea("33"); setYieldKg("1200"); setPrice("35");
        setCosts({seed:"800",fertilizer:"2500",pesticide:"700",labour:"3000",irrigation:"800",other:"500"});
      }}>প্রাথমিক মানে ফিরিয়ে নিন</button>
    </aside>
  </div>;
}
