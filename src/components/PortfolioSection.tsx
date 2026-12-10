import { ArrowUpRight, FolderPlus, Layers, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PortfolioProject, ProjectCategory } from '../types';

const CATEGORIES: ('All' | ProjectCategory)[] = [
  'All',
  'Living Spaces',
  'Kitchens & Dining',
  'Master Suites',
  'Commercial',
];

interface PortfolioSectionProps {
  projects: PortfolioProject[];
  onOpenStudioManager: (editProject?: PortfolioProject) => void;
  onBookWithProject: (projectTitle: string) => void;
}

export function PortfolioSection({
  projects,
  onOpenStudioManager,
  onBookWithProject,
}: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const filteredProjects =
    activeCategory === 'All'
      ? projects
      : projects.filter((project) => project.category === activeCategory);

  return (
    <section id="portfolio" className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/[0.08]">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
            01. Selected Works
          </p>
          <h2 className="font-display text-3xl lg:text-5xl font-medium tracking-tight text-[#F4F2EE]">
            Modern residences and hospitality interiors built with enduring material depth.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenStudioManager()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#18181D] text-[#F4F2EE] border border-[#D4AF6A]/40 rounded-lg hover:border-[#D4AF6A] hover:text-[#D4AF6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-[#D4AF6A]" />
            <span>Studio Manager · Add Work</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141418] border border-white/[0.08] rounded-xl">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === category
                  ? 'bg-[#D4AF6A] text-[#0A0A0C]'
                  : 'text-[#A1A1AA] hover:text-[#F4F2EE]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
          {filteredProjects.length} {filteredProjects.length === 1 ? 'Commission' : 'Commissions'}
        </p>
      </div>

      {/* Bento Masonry Grid */}
      {filteredProjects.length === 0 ? (
        <div className="mt-12 py-16 text-center bg-[#141418] border border-white/[0.08] rounded-2xl">
          <p className="font-display text-2xl text-[#F4F2EE]">No works in this category yet</p>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Use the Studio Manager drawer to publish a new interior project.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, idx) => {
            const isHeroSpan = project.featured && activeCategory === 'All' && idx % 3 === 0;
            const imgBroken = !project.imageUrl || failedImages[project.id];

            return (
              <article
                key={project.id}
                className={`group bg-[#141418] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-white/20 ${
                  isHeroSpan ? 'md:col-span-2' : 'col-span-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="relative w-full aspect-[16/10] overflow-hidden bg-[#18181D] text-left cursor-pointer block"
                >
                  {!imgBroken ? (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1C22] to-[#0E0E12] p-6 text-center">
                      <Layers className="w-6 h-6 text-[#D4AF6A] mb-2" />
                      <span className="font-display text-xl text-[#F4F2EE]">{project.title}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/70 via-transparent to-transparent pointer-events-none" />
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {project.areaSqFt.toLocaleString()} sq ft
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{project.year}</span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-[#F4F2EE]">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#A1A1AA] leading-relaxed line-clamp-2">
                      {project.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-4">
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {project.materials.slice(0, 3).join(' · ')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#D4AF6A] hover:text-[#E2C185] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Studio Craft & Capabilities Strip */}
      <div
        id="studio-craft"
        className="mt-20 pt-14 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
            02. Studio Methodology
          </p>
          <h3 className="font-display text-3xl text-[#F4F2EE]">
            From spatial vector geometry to bespoke site execution.
          </h3>
        </div>
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-2">
            <p className="font-mono text-xs text-[#D4AF6A]">01</p>
            <h4 className="font-display text-xl text-[#F4F2EE]">Architectural Zoning</h4>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Circulation proportions, natural daylight angles, and acoustic partitioning mapped
              before finishes are selected.
            </p>
          </div>
          <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-2">
            <p className="font-mono text-xs text-[#D4AF6A]">02</p>
            <h4 className="font-display text-xl text-[#F4F2EE]">Custom Millwork &amp; Stone</h4>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Full-height fluted walnut joinery, mitered marble islands, and patinated bronze
              hardware fabricated to millimeter tolerances.
            </p>
          </div>
          <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-2">
            <p className="font-mono text-xs text-[#D4AF6A]">03</p>
            <h4 className="font-display text-xl text-[#F4F2EE]">Turnkey Site Supervision</h4>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Weekly site engineering milestones, lighting commissioning, and curated art &amp;
              furniture installation.
            </p>
          </div>
        </div>
      </div>

      {/* Project Detail Lightbox Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.title}
          className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-md flex items-center justify-center p-4 lg:p-8"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#141418] border border-white/10 rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#0F0F13] shrink-0">
              {selectedProject.imageUrl && !failedImages[selectedProject.id] ? (
                <img
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]">
                  {selectedProject.title}
                </div>
              )}
              <button
                type="button"
                aria-label="Close project view"
                onClick={() => setSelectedProject(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#0A0A0C]/80 border border-white/15 text-[#F4F2EE] flex items-center justify-center hover:border-[#D4AF6A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 lg:p-8 overflow-y-auto space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#D4AF6A]">
                    {selectedProject.category} · {selectedProject.location} ·{' '}
                    <span className="font-mono tabular-nums">
                      {selectedProject.areaSqFt.toLocaleString()} sq ft
                    </span>{' '}
                    · <span className="font-mono tabular-nums">{selectedProject.year}</span>
                  </p>
                  <h3 className="font-display text-3xl text-[#F4F2EE] mt-1">
                    {selectedProject.title}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  {selectedProject.isCloud && (
                    <button
                      type="button"
                      onClick={() => {
                        const proj = selectedProject;
                        setSelectedProject(null);
                        onOpenStudioManager(proj);
                      }}
                      className="px-4 py-2 text-xs font-medium text-[#F4F2EE] border border-white/15 rounded-lg hover:border-[#D4AF6A] cursor-pointer"
                    >
                      Edit in Studio
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedProject.title;
                      setSelectedProject(null);
                      onBookWithProject(title);
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] cursor-pointer"
                  >
                    Book Similar Direction
                  </button>
                </div>
              </div>

              <p className="text-sm lg:text-[15px] text-[#A1A1AA] leading-relaxed">
                {selectedProject.summary}
              </p>

              <div className="pt-4 border-t border-white/[0.08]">
                <p className="text-xs text-[#A1A1AA] mb-2">Primary Material Specification</p>
                <p className="text-sm text-[#F4F2EE]">
                  {selectedProject.materials.join('  ·  ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
