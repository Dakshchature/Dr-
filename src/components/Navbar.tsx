import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type StudioView = 'home' | 'concept-studio' | 'bookings';

interface NavbarProps {
  activeView: StudioView;
  onNavigate: (view: StudioView, anchorId?: string) => void;
}

export function Navbar({ activeView, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: StudioView, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home', 'top')}
          className="font-display text-2xl font-semibold tracking-tight text-[#F4F2EE] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#D4AF6A] transition-colors"
        >
          DR Interior Works
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <button
            type="button"
            onClick={() => handleNav('home', 'portfolio')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
              activeView === 'home'
                ? 'text-[#F4F2EE] border-[#D4AF6A]'
                : 'text-[#A1A1AA] border-transparent hover:text-[#F4F2EE]'
            }`}
          >
            Portfolio
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'rate-card')}
            className="whitespace-nowrap shrink-0 text-[#A1A1AA] hover:text-[#F4F2EE] transition-colors cursor-pointer pb-0.5 border-b border-transparent"
          >
            Rate Card
          </button>
          <button
            type="button"
            onClick={() => handleNav('concept-studio')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
              activeView === 'concept-studio'
                ? 'text-[#F4F2EE] border-[#D4AF6A]'
                : 'text-[#A1A1AA] border-transparent hover:text-[#F4F2EE]'
            }`}
          >
            Concept Studio
          </button>
          <button
            type="button"
            onClick={() => handleNav('bookings')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
              activeView === 'bookings'
                ? 'text-[#F4F2EE] border-[#D4AF6A]'
                : 'text-[#A1A1AA] border-transparent hover:text-[#F4F2EE]'
            }`}
          >
            Bookings
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('bookings', 'book-slot')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold tracking-wide bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Consultation
          </button>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/10 text-[#F4F2EE] hover:border-white/25 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[#121216] border-b border-white/10 px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('home', 'portfolio')}
            className="block w-full text-left py-2.5 text-sm text-[#F4F2EE] hover:text-[#D4AF6A] cursor-pointer"
          >
            Portfolio
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'rate-card')}
            className="block w-full text-left py-2.5 text-sm text-[#F4F2EE] hover:text-[#D4AF6A] cursor-pointer"
          >
            Rate Card
          </button>
          <button
            type="button"
            onClick={() => handleNav('concept-studio')}
            className="block w-full text-left py-2.5 text-sm text-[#F4F2EE] hover:text-[#D4AF6A] cursor-pointer"
          >
            Concept Studio
          </button>
          <button
            type="button"
            onClick={() => handleNav('bookings')}
            className="block w-full text-left py-2.5 text-sm text-[#F4F2EE] hover:text-[#D4AF6A] cursor-pointer"
          >
            Bookings
          </button>
          <button
            type="button"
            onClick={() => handleNav('bookings', 'book-slot')}
            className="w-full mt-2 px-4 py-3 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] cursor-pointer"
          >
            Book Consultation
          </button>
        </div>
      )}
    </header>
  );
}
