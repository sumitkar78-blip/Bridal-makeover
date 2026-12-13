export type ServiceCategory =
  | 'Bridal Makeup'
  | 'Party & Occasion Makeup'
  | 'Hair Services'
  | 'Facial & Skincare'
  | 'Manicure & Pedicure'
  | 'Nail Art & Nail Extensions'
  | 'Threading & Waxing'
  | 'Additional Beauty Services';

export interface BeautyService {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  priceLabel: string;
  priceAmount: number;
  durationMinutes: number;
  imageUrl?: string;
  isActive: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
}

export interface BridalPackage {
  id: string;
  name: string;
  tagline?: string;
  description: string;
  includedServices: string[];
  sessionsCount: number;
  consultationDetails?: string;
  priceLabel: string;
  priceAmount: number;
  isActive: boolean;
  sortOrder?: number;
}

export interface StudioSettings {
  studioName: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  mapsEmbedUrl: string;
  openingTime: string; // HH:mm
  closingTime: string; // HH:mm
  workingDays: number[]; // 0 = Sun ... 6 = Sat
  slotIntervalMinutes: number;
  dailyCapacity: number;
  depositPercent: number;
  holidays: string[]; // YYYY-MM-DD
  blockedDates: string[]; // YYYY-MM-DD
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid' | 'failed';
export type PaymentMode = 'pay_later' | 'deposit' | 'full';

export interface AppointmentRecord {
  id: string;
  bookingRef: string;
  customerName: string;
  mobile: string;
  whatsapp: string;
  email?: string;
  serviceIds?: string[];
  serviceNames?: string[];
  packageId?: string;
  packageName?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
  totalPrice: number;
  priceLabel?: string;
  notes?: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentAmount?: number;
  paymentMode?: PaymentMode;
  paymentRef?: string;
  slotLockId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicSlotRecord {
  id: string;
  date: string;
  time: string;
  startMinutes: number;
  endMinutes: number;
  bookingRef: string;
  status: AppointmentStatus;
}

export interface ContactInquiryRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt?: unknown;
}

export interface GalleryItem {
  id: string;
  title: string;
  category:
    | 'Bridal'
    | 'HD Makeup'
    | 'Airbrush'
    | 'Engagement'
    | 'Party Makeup'
    | 'Hairstyling'
    | 'Nail Art'
    | 'Skincare';
  imageUrl: string;
  caption: string;
}
