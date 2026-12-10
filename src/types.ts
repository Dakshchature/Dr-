export type ProjectCategory =
  | 'Living Spaces'
  | 'Kitchens & Dining'
  | 'Master Suites'
  | 'Commercial';

export interface PortfolioProject {
  id: string;
  title: string;
  category: ProjectCategory;
  location: string;
  areaSqFt: number;
  year: number;
  summary: string;
  materials: string[];
  imageUrl: string;
  featured: boolean;
  isCloud?: boolean;
  createdBy?: string;
}

export type ConsultationTierId = 'discovery' | 'space-audit' | 'turnkey-blueprint';

export interface ConsultationTier {
  id: ConsultationTierId;
  name: string;
  duration: string;
  priceUsd: number;
  deliverable: string;
  summary: string;
}

export interface BookedSlot {
  id: string;
  date: string;
  timeSlot: string;
  tierId: ConsultationTierId;
  bookingId: string;
  status: 'reserved' | 'cancelled';
}

export interface BookingRecord {
  id: string;
  ownerId: string;
  slotKey: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  projectAddress: string;
  projectNotes: string;
  tierId: ConsultationTierId;
  tierName: string;
  amountUsd: number;
  date: string;
  timeSlot: string;
  paymentMethod: 'card' | 'upi';
  paymentMask: string;
  receiptNumber: string;
  status: 'confirmed' | 'completed' | 'cancelled';
}

export interface SvgLayerItem {
  index: number;
  id: string;
  label: string;
  visible: boolean;
  fillOverride: string;
  strokeOverride: string;
}

export interface SvgTextNode {
  index: number;
  id: string;
  content: string;
}

export interface ConceptTemplate {
  id: string;
  title: string;
  roomType: string;
  drawingMode: string;
  svg: string;
}
