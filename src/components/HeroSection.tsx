import { ArrowRight, Layers, Phone } from 'lucide-react';
import { useState } from 'react';
import { HERO_IMAGE_PATH, STUDIO_CONTACT, STUDIO_METRICS } from '../data/studioData';
import type { StudioView } from './Navbar';

interface HeroSectionProps {
  onNavigate: (view: StudioView, anchorId?: string) => void;
}

export function HeroSection({ onNavigate }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-white/[0.08]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-12 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 lg:items-stretch">
          {/* Left column: Typographic hierarchy */}
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div className="space-y-6">
              <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#D4AF6A]">
                {STUDIO_CONTACT.city} · {STUDIO_CONTACT.tagline}
              </p>
              <h1 className="font-display text-[clamp(2.5rem,4.4vw,4rem)] font-medium leading-[1.06] tracking-tight text-[#F4F2EE] max-w-xl">
                Designing spaces, defining lifestyles across Bengaluru.
              </h1>
              <p className="text-[15px] lg:text-base text-[#A1A1AA] leading-relaxed max-w-lg">
                {STUDIO_CONTACT.brandName} delivers modular kitchens, custom wardrobes, TV units,
                false ceilings, and complete turnkey residential &amp; commercial interiors led by{' '}
                {STUDIO_CONTACT.principal}.
              </p>
            </div>

            <div className="pt-8 lg:pt-10 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('bookings', 'book-slot')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Book Site Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('concept-studio')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#F4F2EE] border border-white/15 rounded-lg hover:border-[#D4AF6A]/60 hover:text-[#D4AF6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-[#D4AF6A]" />
                  <span>Open Concept Studio</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#A1A1AA]">
                <a
                  href={`tel:+91${STUDIO_CONTACT.phone}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#D4AF6A] transition-colors font-mono tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>{STUDIO_CONTACT.phoneDisplay}</span>
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'rate-card')}
                  className="hover:text-[#F4F2EE] underline underline-offset-4 cursor-pointer"
                >
                  View ₹/Sq.Ft. Rate Card
                </button>
              </div>
            </div>
          </div>

          {/* Right column: Dominant 16:9 Architectural Hero Visual */}
          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[320px] lg:min-h-[480px] rounded-2xl overflow-hidden bg-[#141418] border border-white/[0.08]">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Indiranagar Sky Penthouse living room designed by DR Interior Works Bengaluru"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full min-h-[360px] flex flex-col items-center justify-center bg-gradient-to-br from-[#18181D] via-[#121216] to-[#0A0A0C] p-8 text-center">
                  <span className="font-display text-3xl text-[#F4F2EE]">
                    Indiranagar Sky Penthouse
                  </span>
                  <span className="mt-2 text-xs text-[#A1A1AA]">
                    Indiranagar, Bengaluru · 4,200 sq ft
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/85 via-[#0A0A0C]/20 to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-display text-2xl text-[#F4F2EE]">
                    Indiranagar Sky Penthouse
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Living Spaces · Indiranagar, Bengaluru · 4,200 sq ft · 2026
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'portfolio')}
                  className="text-xs font-medium text-[#D4AF6A] hover:text-[#E2C185] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Explore Selected Works
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column proof strip directly below the hero split */}
        <div className="mt-10 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-8">
          {STUDIO_METRICS.map((metric) => (
            <div key={metric.label} className="space-y-1">
              <p className="font-mono text-2xl lg:text-3xl font-medium text-[#F4F2EE] tabular-nums">
                {metric.value}
              </p>
              <p className="text-xs text-[#A1A1AA]">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
