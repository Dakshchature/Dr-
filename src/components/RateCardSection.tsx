import { Calculator, Check, Info, Minus, Phone, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CORE_SERVICES,
  EXTRA_CHARGES_EXCLUDED,
  MATERIAL_COST_INCLUDES,
  MATERIAL_RATE_CARD,
  QUOTATION_NOTE,
  STUDIO_CONTACT,
} from '../data/studioData';

interface RateCardSectionProps {
  onBookWithEstimate: (estimateNote: string) => void;
}

export function RateCardSection({ onBookWithEstimate }: RateCardSectionProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const item of MATERIAL_RATE_CARD) {
      initial[item.id] = item.id === 'modular-kitchen' || item.id === 'wardrobe' ? item.defaultSqFt : 0;
    }
    return initial;
  });

  const estimateTotals = useMemo(() => {
    let minTotal = 0;
    let maxTotal = 0;
    let totalSqFt = 0;
    const activeLines: string[] = [];

    for (const item of MATERIAL_RATE_CARD) {
      const sqFt = quantities[item.id] || 0;
      if (sqFt > 0) {
        totalSqFt += sqFt;
        minTotal += sqFt * item.minRateInr;
        maxTotal += sqFt * item.maxRateInr;
        activeLines.push(`${item.workType} (${sqFt} sq.ft.)`);
      }
    }

    return { minTotal, maxTotal, totalSqFt, activeLines };
  }, [quantities]);

  const adjustQty = (id: string, nextValue: number) => {
    const clamped = Math.max(0, Math.min(5000, Math.round(nextValue)));
    setQuantities((prev) => ({ ...prev, [id]: clamped }));
  };

  const handleBookFromEstimate = () => {
    const summary =
      estimateTotals.activeLines.length > 0
        ? `Bengaluru Estimate Scope: ${estimateTotals.activeLines.join(', ')} — Approx. ₹${estimateTotals.minTotal.toLocaleString('en-IN')} to ₹${estimateTotals.maxTotal.toLocaleString('en-IN')}`
        : 'Bengaluru Home Interior Site Visit & Final Quotation';
    onBookWithEstimate(summary);
  };

  return (
    <section
      id="rate-card"
      className="border-t border-white/[0.08] bg-[#0D0D10]"
    >
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24 space-y-14">
        {/* Section Header + Official Crest */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-10 border-b border-white/[0.08]">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
              03. Bengaluru Material Rate Card · ₹ / Sq. Ft.
            </p>
            <h2 className="font-display text-3xl lg:text-5xl font-medium text-[#F4F2EE]">
              Transparent per-square-foot pricing &amp; turnkey services.
            </h2>
            <p className="text-sm lg:text-base text-[#A1A1AA]">
              Serving Bengaluru homes and commercial spaces with transparent material estimates,
              moisture-resistant BWP/BWR plywood craftsmanship, and flawless execution.
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] flex items-center gap-4 shrink-0">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#D4AF6A]/45 bg-[#F4F2EE] shrink-0">
              <img
                src={STUDIO_CONTACT.logoCrestImage}
                alt="DR Interior Works Official Emblem"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[50%_51%] scale-[1.52]"
              />
            </div>
            <div className="space-y-1">
              <p className="font-display text-xl text-[#F4F2EE]">{STUDIO_CONTACT.brandName}</p>
              <p className="text-xs text-[#A1A1AA]">
                {STUDIO_CONTACT.city} · {STUDIO_CONTACT.instagramHandle}
              </p>
              <a
                href={`tel:+91${STUDIO_CONTACT.phone}`}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-[#D4AF6A] hover:text-[#E2C185] tabular-nums"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>
                  {STUDIO_CONTACT.principal} · {STUDIO_CONTACT.phone}
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* 6 Core Services Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {CORE_SERVICES.map((service) => (
            <div
              key={service.id}
              className="p-4 rounded-xl bg-[#141418] border border-white/[0.08] space-y-1.5"
            >
              <h3 className="font-display text-lg text-[#F4F2EE]">{service.title}</h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">{service.detail}</p>
            </div>
          ))}
        </div>

        {/* Material Cost Table + Interactive Quick Estimator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Rate Table + Live Sq.Ft. Inputs */}
          <div className="lg:col-span-8 bg-[#141418] border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#D4AF6A]" />
                <h3 className="font-display text-2xl text-[#F4F2EE]">
                  Material Cost Breakdown &amp; Estimator
                </h3>
              </div>
              <span className="text-xs text-[#A1A1AA] font-mono">
                Enter area (sq.ft.) to calculate approximate cost
              </span>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {MATERIAL_RATE_CARD.map((item) => {
                const qty = quantities[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 items-center gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="sm:col-span-5 flex items-center gap-3.5">
                      <img
                        src={item.imageUrl}
                        alt={item.workType}
                        referrerPolicy="no-referrer"
                        className="w-12 h-10 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#F4F2EE]">{item.workType}</p>
                        <p className="font-mono text-xs text-[#D4AF6A] tabular-nums">
                          ₹{item.minRateInr.toLocaleString('en-IN')} – ₹
                          {item.maxRateInr.toLocaleString('en-IN')} / sq.ft.
                        </p>
                      </div>
                    </div>

                    <div className="sm:col-span-4 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.workType} sq ft`}
                        onClick={() => adjustQty(item.id, qty - 10)}
                        className="w-8 h-8 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-[#F4F2EE] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        value={qty}
                        onChange={(e) => adjustQty(item.id, Number(e.target.value) || 0)}
                        aria-label={`${item.workType} area in square feet`}
                        className="w-20 px-2.5 py-1.5 text-center text-xs font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${item.workType} sq ft`}
                        onClick={() => adjustQty(item.id, qty + 10)}
                        className="w-8 h-8 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-[#F4F2EE] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs text-[#A1A1AA]">sq.ft.</span>
                    </div>

                    <div className="sm:col-span-3 text-left sm:text-right">
                      {qty > 0 ? (
                        <p className="font-mono text-xs text-[#F4F2EE] tabular-nums">
                          ₹{(qty * item.minRateInr).toLocaleString('en-IN')} – ₹
                          {(qty * item.maxRateInr).toLocaleString('en-IN')}
                        </p>
                      ) : (
                        <p className="font-mono text-xs text-[#A1A1AA]/50 tabular-nums">—</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Estimate Summary + Inclusions & Exclusions */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 bg-[#141418] border border-[#D4AF6A]/40 rounded-2xl space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF6A]">
                Approximate Material Estimate
              </p>
              <div>
                <p className="font-mono text-2xl lg:text-3xl font-semibold text-[#F4F2EE] tabular-nums">
                  ₹{estimateTotals.minTotal.toLocaleString('en-IN')} – ₹
                  {estimateTotals.maxTotal.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-1 font-mono tabular-nums">
                  {estimateTotals.totalSqFt} total sq.ft. across {estimateTotals.activeLines.length}{' '}
                  {estimateTotals.activeLines.length === 1 ? 'scope' : 'scopes'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleBookFromEstimate}
                className="w-full py-3 px-5 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors cursor-pointer"
              >
                Book Site Visit for Final Quotation
              </button>
            </div>

            <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF6A]">
                  Material Cost Includes
                </p>
                <ul className="space-y-2">
                  {MATERIAL_COST_INCLUDES.map((inc) => (
                    <li key={inc} className="flex items-start gap-2 text-xs text-[#F4F2EE]/90">
                      <Check className="w-3.5 h-3.5 text-[#D4AF6A] mt-0.5 shrink-0" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A1A1AA]">
                  Extra Charges (Not Included)
                </p>
                <ul className="space-y-2">
                  {EXTRA_CHARGES_EXCLUDED.map((exc) => (
                    <li key={exc} className="flex items-start gap-2 text-xs text-[#A1A1AA]">
                      <Info className="w-3.5 h-3.5 text-[#A1A1AA]/70 mt-0.5 shrink-0" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Official Flyer Disclaimer */}
        <p className="text-xs text-[#A1A1AA] leading-relaxed border-t border-white/[0.06] pt-6">
          <span className="text-[#D4AF6A] font-medium">Studio Note: </span>
          {QUOTATION_NOTE}
        </p>
      </div>
    </section>
  );
}
