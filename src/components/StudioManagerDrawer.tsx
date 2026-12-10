import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { Check, ImagePlus, LogIn, LogOut, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { PORTFOLIO_IMAGE_PRESETS } from '../data/studioData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isStudioAdminEmail,
  OperationType,
} from '../firebase';
import type { PortfolioProject, ProjectCategory } from '../types';

const CATEGORIES: ProjectCategory[] = [
  'Living Spaces',
  'Kitchens & Dining',
  'Master Suites',
  'Commercial',
];

interface StudioManagerDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  cloudProjects: PortfolioProject[];
  editingProject: PortfolioProject | null;
  onSelectEdit: (project: PortfolioProject | null) => void;
  onProjectsChanged: () => void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 380000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function StudioManagerDrawer({
  open,
  onClose,
  user,
  isAdmin,
  cloudProjects,
  editingProject,
  onSelectEdit,
  onProjectsChanged,
}: StudioManagerDrawerProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Living Spaces');
  const [location, setLocation] = useState('');
  const [areaSqFt, setAreaSqFt] = useState('2400');
  const [year, setYear] = useState('2026');
  const [summary, setSummary] = useState('');
  const [materialsInput, setMaterialsInput] = useState(
    'Smoked Walnut, Honed Travertine, Brushed Champagne Brass',
  );
  const [imageUrl, setImageUrl] = useState(PORTFOLIO_IMAGE_PRESETS[0].url);
  const [featured, setFeatured] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (editingProject) {
      setTitle(editingProject.title);
      setCategory(editingProject.category);
      setLocation(editingProject.location);
      setAreaSqFt(String(editingProject.areaSqFt));
      setYear(String(editingProject.year));
      setSummary(editingProject.summary);
      setMaterialsInput(editingProject.materials.join(', '));
      setImageUrl(editingProject.imageUrl || PORTFOLIO_IMAGE_PRESETS[0].url);
      setFeatured(editingProject.featured);
      setErrorMessage('');
      setStatusMessage('');
    } else {
      setTitle('');
      setCategory('Living Spaces');
      setLocation('');
      setAreaSqFt('2400');
      setYear('2026');
      setSummary('');
      setMaterialsInput('Smoked Walnut, Honed Travertine, Brushed Champagne Brass');
      setImageUrl(PORTFOLIO_IMAGE_PRESETS[0].url);
      setFeatured(false);
    }
  }, [editingProject, open]);

  if (!open) return null;

  const handleSignIn = async () => {
    setErrorMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.',
      );
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    try {
      const compressed = await compressImageToDataUrl(file);
      if (compressed.length > 395000) {
        setErrorMessage('Image is too large even after compression. Please select a smaller file.');
        return;
      }
      setImageUrl(compressed);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!user || !isAdmin) {
      setErrorMessage('Please sign in with the studio administrator Google account to publish.');
      return;
    }

    const cleanTitle = title.trim();
    const cleanLocation = location.trim();
    const cleanSummary = summary.trim();
    const parsedArea = Number(areaSqFt);
    const parsedYear = Number.parseInt(year, 10);
    const materials = materialsInput
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 6);

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      setErrorMessage('Project title must be between 2 and 120 characters.');
      return;
    }
    if (cleanLocation.length < 2 || cleanLocation.length > 100) {
      setErrorMessage('Location must be between 2 and 100 characters.');
      return;
    }
    if (!Number.isFinite(parsedArea) || parsedArea <= 0 || parsedArea > 500000) {
      setErrorMessage('Area (sq ft) must be a positive number up to 500,000.');
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 1990 || parsedYear > 2035) {
      setErrorMessage('Completion year must be between 1990 and 2035.');
      return;
    }
    if (cleanSummary.length < 10 || cleanSummary.length > 1200) {
      setErrorMessage('Architectural summary must be between 10 and 1200 characters.');
      return;
    }
    if (materials.length === 0) {
      setErrorMessage('Add at least one material (comma-separated).');
      return;
    }

    setSubmitting(true);
    try {
      if (editingProject && editingProject.isCloud) {
        const ref = doc(db, 'projects', editingProject.id);
        try {
          await updateDoc(ref, {
            title: cleanTitle,
            category,
            location: cleanLocation,
            areaSqFt: parsedArea,
            year: parsedYear,
            summary: cleanSummary,
            materials,
            imageUrl,
            featured,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `projects/${editingProject.id}`);
        }
        setStatusMessage('Portfolio commission updated.');
      } else {
        try {
          await addDoc(collection(db, 'projects'), {
            title: cleanTitle,
            category,
            location: cleanLocation,
            areaSqFt: parsedArea,
            year: parsedYear,
            summary: cleanSummary,
            materials,
            imageUrl,
            featured,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'projects');
        }
        setStatusMessage('New project published to Dr Interiors portfolio.');
      }
      onSelectEdit(null);
      onProjectsChanged();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save portfolio project.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project: PortfolioProject) => {
    if (!user || !isAdmin || !project.isCloud) return;
    setErrorMessage('');
    try {
      await deleteDoc(doc(db, 'projects', project.id));
      if (editingProject?.id === project.id) {
        onSelectEdit(null);
      }
      onProjectsChanged();
      setStatusMessage(`Removed "${project.title}" from live portfolio.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${project.id}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Manager"
      className="fixed inset-0 z-50 bg-[#0A0A0C]/80 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#121216] border-l border-white/10 h-full overflow-y-auto p-6 lg:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
              Studio Manager
            </p>
            <h2 className="font-display text-3xl text-[#F4F2EE] mt-1">
              {editingProject ? 'Edit Commission' : 'Add Portfolio Work'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Studio Manager"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border border-white/10 text-[#F4F2EE] flex items-center justify-center hover:border-[#D4AF6A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Studio Authentication Gate */}
        <div className="p-4 rounded-xl bg-[#18181D] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          {user ? (
            <>
              <div className="min-w-0">
                <p className="text-xs text-[#A1A1AA]">
                  Signed in as{' '}
                  <span className="text-[#F4F2EE] font-medium truncate">{user.email}</span>
                </p>
                <p className="text-xs mt-0.5 text-[#D4AF6A]">
                  {isAdmin || isStudioAdminEmail(user.email)
                    ? 'Studio Administrator Access Active'
                    : 'Standard client session — studio admin email required to publish'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] border border-white/10 rounded-lg hover:text-[#F4F2EE] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-sm font-medium text-[#F4F2EE]">Studio Publishing Access</p>
                <p className="text-xs text-[#A1A1AA]">
                  Sign in with Google to add, edit, or remove live portfolio works.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in with Google</span>
              </button>
            </>
          )}
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Project Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Malabar Hill Terracotta & Slate Loft"
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF6A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1.5">Space Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1.5">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Indiranagar, Bengaluru"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF6A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1.5">Area (sq ft)</label>
              <input
                type="number"
                min={50}
                max={500000}
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1.5">Year</label>
              <input
                type="number"
                min={1990}
                max={2035}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Architectural Summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe spatial strategy, lighting, and custom millwork execution..."
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] placeholder:text-[#A1A1AA]/50 focus:outline-none focus:border-[#D4AF6A]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">
              Materials (comma-separated, up to 6)
            </label>
            <input
              type="text"
              value={materialsInput}
              onChange={(e) => setMaterialsInput(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#A1A1AA]">Project Cover Visual</label>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#D4AF6A] hover:text-[#E2C185] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <select
              value={
                PORTFOLIO_IMAGE_PRESETS.some((p) => p.url === imageUrl) ? imageUrl : 'custom'
              }
              onChange={(e) => {
                if (e.target.value !== 'custom') setImageUrl(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
            >
              {PORTFOLIO_IMAGE_PRESETS.map((preset) => (
                <option key={preset.url} value={preset.url}>
                  Studio Archive: {preset.label}
                </option>
              ))}
              {!PORTFOLIO_IMAGE_PRESETS.some((p) => p.url === imageUrl) && (
                <option value="custom">Uploaded Custom Image</option>
              )}
            </select>
            {imageUrl && (
              <div className="h-32 rounded-lg overflow-hidden border border-white/10 bg-[#0A0A0C]">
                <img
                  src={imageUrl}
                  alt="Cover preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#F4F2EE] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[#D4AF6A]"
            />
            <span>Feature as wide 2-column showcase card in Portfolio</span>
          </label>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting || !isAdmin}
              className="flex-1 py-3 px-5 text-sm font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting
                ? 'Saving Commission...'
                : editingProject
                  ? 'Update Project'
                  : 'Publish to Portfolio'}
            </button>
            {editingProject && (
              <button
                type="button"
                onClick={() => onSelectEdit(null)}
                className="py-3 px-4 text-sm text-[#A1A1AA] border border-white/10 rounded-lg hover:text-[#F4F2EE] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Published Cloud Works Management */}
        <div className="pt-6 border-t border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-[#F4F2EE]">Published Studio Works</h3>
            <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              {cloudProjects.length} Cloud
            </span>
          </div>

          {cloudProjects.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">
              No custom commissions added to Firestore yet. Publish a project above to see it
              persist across sessions.
            </p>
          ) : (
            <div className="space-y-2.5">
              {cloudProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-3.5 rounded-xl bg-[#18181D] border border-white/[0.08] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F2EE] truncate">{proj.title}</p>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {proj.category} · {proj.location} · {proj.year}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${proj.title}`}
                      onClick={() => onSelectEdit(proj)}
                      className="p-2 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-[#D4AF6A] hover:border-[#D4AF6A]/40 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${proj.title}`}
                      disabled={!isAdmin}
                      onClick={() => handleDelete(proj)}
                      className="p-2 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-red-300 hover:border-red-400/40 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
