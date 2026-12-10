import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookingSection } from './components/BookingSection';
import { ConceptStudio } from './components/ConceptStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { Navbar, type StudioView } from './components/Navbar';
import { PortfolioSection } from './components/PortfolioSection';
import { RateCardSection } from './components/RateCardSection';
import { StudioManagerDrawer } from './components/StudioManagerDrawer';
import { INITIAL_PORTFOLIO_PROJECTS, STUDIO_CONTACT } from './data/studioData';
import {
  auth,
  db,
  handleFirestoreError,
  isStudioAdminEmail,
  OperationType,
} from './firebase';
import type { PortfolioProject } from './types';

function StudioApp() {
  const [activeView, setActiveView] = useState<StudioView>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [cloudProjects, setCloudProjects] = useState<PortfolioProject[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [bookingReferenceNote, setBookingReferenceNote] = useState<string | undefined>(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        return;
      }

      if (isStudioAdminEmail(nextUser.email)) {
        setIsAdmin(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      }
    });
    return unsub;
  }, []);

  const fetchCloudProjects = useCallback(async () => {
    try {
      const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(40));
      const snap = await getDocs(q);
      const loaded = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PortfolioProject, 'id'>),
        isCloud: true,
      }));
      setCloudProjects(loaded);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'projects');
    }
  }, []);

  useEffect(() => {
    fetchCloudProjects();
  }, [fetchCloudProjects]);

  const combinedProjects = useMemo(() => {
    const seen = new Set(cloudProjects.map((p) => p.title.toLowerCase()));
    const curatedRemainder = INITIAL_PORTFOLIO_PROJECTS.filter(
      (p) => !seen.has(p.title.toLowerCase()),
    );
    return [...cloudProjects, ...curatedRemainder];
  }, [cloudProjects]);

  const handleNavigate = (view: StudioView, anchorId?: string) => {
    setActiveView(view);
    requestAnimationFrame(() => {
      if (anchorId) {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F2EE] flex flex-col">
      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activeView === 'home' && (
          <>
            <HeroSection onNavigate={handleNavigate} />
            <PortfolioSection
              projects={combinedProjects}
              onOpenStudioManager={(editProj) => {
                setEditingProject(editProj ?? null);
                setDrawerOpen(true);
              }}
              onBookWithProject={(projectTitle) => {
                setBookingReferenceNote(projectTitle);
                handleNavigate('bookings', 'book-slot');
              }}
            />
            <RateCardSection
              onBookWithEstimate={(estimateNote) => {
                setBookingReferenceNote(estimateNote);
                handleNavigate('bookings', 'book-slot');
              }}
            />
          </>
        )}

        {activeView === 'concept-studio' && <ConceptStudio />}

        {activeView === 'bookings' && (
          <BookingSection
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            initialNote={bookingReferenceNote}
          />
        )}
      </main>

      <StudioManagerDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingProject(null);
        }}
        user={user}
        isAdmin={isAdmin}
        cloudProjects={cloudProjects}
        editingProject={editingProject}
        onSelectEdit={(proj) => setEditingProject(proj)}
        onProjectsChanged={fetchCloudProjects}
      />

      <footer className="border-t border-white/[0.08] bg-[#0A0A0C]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl text-[#F4F2EE]">{STUDIO_CONTACT.brandName}</p>
            <p className="text-xs text-[#A1A1AA] mt-1">
              {STUDIO_CONTACT.city} · {STUDIO_CONTACT.principal} ·{' '}
              <a
                href={`tel:+91${STUDIO_CONTACT.phone}`}
                className="text-[#D4AF6A] hover:underline font-mono tabular-nums"
              >
                {STUDIO_CONTACT.phoneDisplay}
              </a>{' '}
              · {STUDIO_CONTACT.instagramHandle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
            <button
              type="button"
              onClick={() => handleNavigate('home', 'portfolio')}
              className="hover:text-[#F4F2EE] cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('home', 'rate-card')}
              className="hover:text-[#F4F2EE] cursor-pointer"
            >
              Rate Card
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('concept-studio')}
              className="hover:text-[#F4F2EE] cursor-pointer"
            >
              Concept Studio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('bookings', 'book-slot')}
              className="hover:text-[#F4F2EE] cursor-pointer"
            >
              Consultation Booking
            </button>
            <span>© {new Date().getFullYear()} {STUDIO_CONTACT.brandName}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
