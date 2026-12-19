export type OrderStage = 'PAID' | 'WHATSAPP_SENT' | 'VENDOR_READY' | 'DISPATCHED';

export const ORDER_STAGES: OrderStage[] = [
  'PAID',
  'WHATSAPP_SENT',
  'VENDOR_READY',
  'DISPATCHED',
];

export const STAGE_LABELS: Record<OrderStage, string> = {
  PAID: 'QR Reorder Paid (Apple Pay, simulated)',
  WHATSAPP_SENT: 'Arabic WhatsApp Ping Sent',
  VENDOR_READY: 'Vendor Tapped [جاهز / Ready]',
  DISPATCHED: 'Youth Runner Picked Up & Dispatched',
};

export const STAGE_SHORT_LABELS: Record<OrderStage, string> = {
  PAID: 'Paid',
  WHATSAPP_SENT: 'WhatsApp Ping',
  VENDOR_READY: 'جاهز / Ready',
  DISPATCHED: 'Dispatched',
};

export interface AuthUser {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: 'admin' | 'vendor' | 'runner';
  vendorId: string | null;
}

export interface Order {
  id: string;
  vendorId: string;
  touristCity: string;
  items: string;
  totalAed: number;
  familyShareAed: number;
  runnerShareAed: number;
  platformShareAed: number;
  runnerName: string;
  runnerArea: string;
  stage: OrderStage;
  createdAt: string;
  updatedAt: string;
  paymentMethod: 'Apple Pay';
  isDemoOrder?: boolean;
  qcPhotoLabel?: string;
}

export interface WhatsAppMessage {
  id: string;
  vendorId: string;
  direction: 'inbound' | 'outbound';
  senderName: string;
  senderRole: 'Tourist' | 'Artisan' | 'Youth Runner' | 'System';
  bodyEn: string;
  bodyAr?: string;
  timestamp: string;
  orderId?: string;
  webhookStatus?: '200 OK' | 'SIMULATED';
  attachmentLabel?: string;
}

export interface WeeklyRevenuePoint {
  week: string;
  familyAed: number;
  runnerAed: number;
  platformAed: number;
}

export interface FeaturedProduct {
  name: string;
  arabicName: string;
  weight: string;
  priceAed: number;
  sku: string;
}

export interface VendorProfile {
  id: string;
  name: string;
  arabicName: string;
  location: string;
  specialty: string;
  displayLabel: string;
  boothCode: string;
  phone: string;
  featuredProduct: FeaturedProduct;
  baseSettledRevenueAed: number;
  baseSettledRunnerAed: number;
  walletPassesSaved: number;
  passId: string;
  inStock?: boolean;
  weeklyTrend: WeeklyRevenuePoint[];
}

export type WebhookEventType =
  | 'TOURIST_REORDER'
  | 'VENDOR_READY'
  | 'RUNNER_PICKUP_QC'
  | 'OTHER';

export interface WebhookEventRecord {
  id: string;
  receivedAt: string;
  eventType: WebhookEventType;
  from: string;
  summary: string;
  orderId?: string;
  rawText?: string;
  mediaId?: string;
}
