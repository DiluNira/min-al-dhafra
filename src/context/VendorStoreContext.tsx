'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_MESSAGES,
  INITIAL_ORDERS,
  VENDORS,
  calculateSplit,
} from '@/lib/mock-data';
import {
  AuthUser,
  Order,
  OrderStage,
  VendorProfile,
  WebhookEventRecord,
  WeeklyRevenuePoint,
  WhatsAppMessage,
} from '@/lib/types';
import {
  DEFAULT_ADMIN_WHATSAPP_NUMBER,
  normalizeWhatsAppNumber,
} from '@/lib/whatsapp-client';

export type DemoStep = 0 | 1 | 2 | 3;
export type PipelineFilter = OrderStage | 'ALL' | 'ACTIVE';
export type ThemeMode = 'light' | 'dark';
export type ApiMode = 'live' | 'sandbox' | 'local';
export type DatabaseMode = 'neon_live' | 'demo_fallback' | 'local';

const STORAGE_KEY = 'min-al-dhafra-ops-v3';
const THEME_STORAGE_KEY = 'min-al-dhafra-theme';
const WHATSAPP_NUMBER_STORAGE_KEY = 'min-al-dhafra-whatsapp-number';
const MAX_LOCAL_WEBHOOK_EVENTS = 50;

const INITIAL_DISPATCHED_IDS = new Set(
  INITIAL_ORDERS.filter((o) => o.stage === 'DISPATCHED').map((o) => o.id)
);

interface PersistedState {
  selectedVendorId: string;
  orders: Order[];
  messages: WhatsAppMessage[];
  webhookEvents: WebhookEventRecord[];
  activeDemoOrderId: string | null;
  demoStep: DemoStep;
  nextOrderCounter: number;
  activeWhatsAppNumber?: string;
}

interface ApiVendorRecord {
  id: string;
  name: string;
  arabic_name?: string;
  category?: string;
  location?: string;
  whatsapp_number?: string;
  jar_sku?: string;
  pass_prefix?: string;
  data_source?: string;
  in_stock?: boolean;
}

interface ApiOrderRecord {
  id: string;
  vendorId?: string;
  vendor_id?: string;
  touristCity?: string;
  customer_city?: string;
  items?: string;
  item_name?: string;
  totalAed?: number;
  total_aed?: number;
  familyShareAed?: number;
  family_share_aed?: number;
  runnerShareAed?: number;
  runner_share_aed?: number;
  platformShareAed?: number;
  platform_share_aed?: number;
  runnerName?: string;
  runner_name?: string;
  stage?: OrderStage;
  status?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  dataSource?: string;
  data_source?: string;
}

interface VendorStoreValue {
  vendors: VendorProfile[];
  selectedVendorId: string;
  activeVendor: VendorProfile;
  currentUser: AuthUser | null;
  databaseMode: DatabaseMode;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  activeWhatsAppNumber: string;
  activeWhatsAppDigits: string;
  setActiveWhatsAppNumber: (phone: string) => void;
  resetWhatsAppNumber: () => void;
  orders: Order[];
  vendorOrders: Order[];
  messages: WhatsAppMessage[];
  vendorMessages: WhatsAppMessage[];
  webhookEvents: WebhookEventRecord[];
  apiMode: ApiMode;
  activeDemoOrderId: string | null;
  demoStep: DemoStep;
  isSending: boolean;
  isSwitchingVendor: boolean;
  pipelineFilter: PipelineFilter;
  setPipelineFilter: (filter: PipelineFilter) => void;
  inspectedOrderId: string | null;
  setInspectedOrderId: (orderId: string | null) => void;
  inspectedOrder: Order | null;
  totalRevenueAed: number;
  familyPayoutAed: number;
  runnerPayoutsAed: number;
  platformPayoutAed: number;
  activeOrdersCount: number;
  readyCount: number;
  chartData: WeeklyRevenuePoint[];
  theme: ThemeMode;
  toggleTheme: () => void;
  showTestData: boolean;
  toggleShowTestData: () => void;
  selectVendor: (vendorId: string) => void;
  toggleVendorStock: (vendorId: string) => Promise<void>;
  createVendor: (input: {
    name: string;
    arabicName?: string;
    category: string;
    location: string;
    whatsappNumber?: string;
    productName?: string;
    productPriceAed?: number;
  }) => Promise<{ ok: boolean; error?: string; localOnly?: boolean }>;
  resetDemo: () => void;
  simulateReorder: () => Promise<void>;
  simulateVendorReady: () => Promise<void>;
  simulateRunnerPickup: () => Promise<void>;
  advanceOrder: (orderId: string, nextStage: OrderStage) => void;
  refreshWebhookEvents: () => Promise<void>;
}

const VendorStoreContext = createContext<VendorStoreValue | null>(null);

function formatGstTime(isoOrText?: string): string {
  if (!isoOrText) return getCurrentGstTime();
  if (isoOrText.includes('GST')) return isoOrText;
  const parsed = Date.parse(isoOrText);
  if (Number.isNaN(parsed)) return isoOrText;
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Dubai',
    }).format(new Date(parsed));
    return `${formatted} GST`;
  } catch {
    return '15:15 GST';
  }
}

function getCurrentGstTime(): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Dubai',
    }).format(new Date());
    return `${formatted} GST`;
  } catch {
    return '15:15 GST';
  }
}

function mapStatusToStage(stage?: OrderStage, status?: string): OrderStage {
  if (
    stage === 'PAID' ||
    stage === 'WHATSAPP_SENT' ||
    stage === 'VENDOR_READY' ||
    stage === 'DISPATCHED'
  ) {
    return stage;
  }
  switch (status) {
    case 'new':
      return 'PAID';
    case 'preparing':
      return 'WHATSAPP_SENT';
    case 'runner_assigned':
      return 'VENDOR_READY';
    case 'delivered':
      return 'DISPATCHED';
    default:
      return 'PAID';
  }
}

function mapApiOrderToUi(row: ApiOrderRecord): Order {
  const totalAed = Number(row.totalAed ?? row.total_aed ?? 150);
  const fallbackSplit = calculateSplit(totalAed);
  const runnerName = row.runnerName ?? row.runner_name ?? 'Khaled Al Mazrouei';
  const stage = mapStatusToStage(row.stage, row.status);
  const existingLocal = INITIAL_ORDERS.find((o) => o.id === row.id);

  return {
    id: row.id,
    vendorId: row.vendorId ?? row.vendor_id ?? 'umm-saeed',
    touristCity: row.touristCity ?? row.customer_city ?? 'Abu Dhabi',
    items: row.items ?? row.item_name ?? 'Al Dhafra Heritage Order',
    totalAed,
    familyShareAed: Number(
      row.familyShareAed ?? row.family_share_aed ?? fallbackSplit.familyShareAed
    ),
    runnerShareAed: Number(
      row.runnerShareAed ?? row.runner_share_aed ?? fallbackSplit.runnerShareAed
    ),
    platformShareAed: Number(
      row.platformShareAed ??
        row.platform_share_aed ??
        fallbackSplit.platformShareAed
    ),
    runnerName,
    runnerArea:
      existingLocal?.runnerArea ??
      (runnerName.includes('Rashid') || runnerName.includes('Saif')
        ? 'Madinat Zayed'
        : runnerName.includes('Hamdan')
        ? "Mezaira'a"
        : 'Liwa'),
    stage,
    createdAt: formatGstTime(row.createdAt ?? row.created_at),
    updatedAt: formatGstTime(row.updatedAt ?? row.updated_at),
    paymentMethod: 'Apple Pay',
    qcPhotoLabel:
      existingLocal?.qcPhotoLabel ??
      (stage === 'DISPATCHED' ? `QC_${row.id}_liwa_hub.jpg` : undefined),
  };
}

function mergeApiVendors(apiVendors: ApiVendorRecord[]): VendorProfile[] {
  const byId = new Map<string, VendorProfile>();
  for (const base of VENDORS) {
    byId.set(base.id, base);
  }
  for (const row of apiVendors) {
    if (!row?.id || !row?.name) continue;
    const existing = byId.get(row.id);
    if (existing) {
      byId.set(row.id, {
        ...existing,
        name: row.name,
        arabicName: row.arabic_name || existing.arabicName,
        specialty: row.category || existing.specialty,
        location: row.location || existing.location,
        phone: row.whatsapp_number || existing.phone,
        passId: row.pass_prefix || existing.passId,
        inStock: typeof row.in_stock === "boolean" ? row.in_stock : (existing.inStock ?? true),
      });
    } else {
      byId.set(row.id, {
        id: row.id,
        name: row.name,
        arabicName: row.arabic_name || row.name,
        location: row.location || 'Al Dhafra',
        specialty: row.category || 'Heritage Goods',
        displayLabel: `${row.name} · ${row.location || 'Al Dhafra'} · ${
          row.category || 'Heritage Goods'
        }`,
        boothCode: row.jar_sku?.slice(0, 7) || 'LIF-NEW',
        phone: row.whatsapp_number || DEFAULT_ADMIN_WHATSAPP_NUMBER,
        featuredProduct: {
          name: `${row.name} Signature Box`,
          arabicName: row.arabic_name || row.name,
          weight: '250g',
          priceAed: 150,
          sku: row.jar_sku || 'LIF-NEW-01',
        },
        baseSettledRevenueAed: 0,
        baseSettledRunnerAed: 0,
        walletPassesSaved: 1,
        passId: row.pass_prefix || 'MAD-2026-NEW',
        weeklyTrend: [
          { week: 'Wk 1', familyAed: 0, runnerAed: 0, platformAed: 0 },
          { week: 'Wk 2', familyAed: 0, runnerAed: 0, platformAed: 0 },
          { week: 'Wk 3', familyAed: 0, runnerAed: 0, platformAed: 0 },
          { week: 'Post-Fest Wk 4', familyAed: 0, runnerAed: 0, platformAed: 0 },
        ],
      });
    }
  }
  return Array.from(byId.values());
}

async function postToWebhook(payload: Record<string, unknown>): Promise<{
  ok: boolean;
  events: WebhookEventRecord[];
}> {
  try {
    const response = await fetch('/api/whatsapp/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return { ok: false, events: [] };
    }
    const data = (await response.json().catch(() => ({}))) as {
      events?: WebhookEventRecord[];
    };
    return {
      ok: true,
      events: Array.isArray(data.events) ? data.events : [],
    };
  } catch {
    return { ok: false, events: [] };
  }
}

async function persistNewOrder(order: Order, dataSource: 'real' | 'simulated') {
  try {
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: order.id,
        vendorId: order.vendorId,
        customerName: `Tourist (${order.touristCity})`,
        customerCity: order.touristCity,
        itemName: order.items,
        totalAed: order.totalAed,
        stage: order.stage,
        runnerName: order.runnerName,
        dataSource,
      }),
    });
  } catch {
    // Graceful offline / demo fallback
  }
}

async function persistOrderPatch(
  orderId: string,
  stage: OrderStage,
  runnerName?: string
) {
  try {
    await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: orderId,
        stage,
        runnerName,
      }),
    });
  } catch {
    // Graceful offline / demo fallback
  }
}

export function VendorStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [vendors, setVendors] = useState<VendorProfile[]>(VENDORS);
  const [selectedVendorId, setSelectedVendorId] = useState<string>(VENDORS[0].id);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [databaseMode, setDatabaseMode] = useState<DatabaseMode>('demo_fallback');
  const [activeWhatsAppNumber, setActiveWhatsAppNumberState] = useState<string>(
    DEFAULT_ADMIN_WHATSAPP_NUMBER
  );
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [messages, setMessages] = useState<WhatsAppMessage[]>(INITIAL_MESSAGES);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEventRecord[]>([]);
  const [apiMode, setApiMode] = useState<ApiMode>('sandbox');
  const [activeDemoOrderId, setActiveDemoOrderId] = useState<string | null>(null);
  const [demoStep, setDemoStep] = useState<DemoStep>(0);
  const [nextOrderCounter, setNextOrderCounter] = useState<number>(8850);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isSwitchingVendor, setIsSwitchingVendor] = useState<boolean>(false);
  const [pipelineFilter, setPipelineFilter] = useState<PipelineFilter>('ALL');
  const [inspectedOrderId, setInspectedOrderId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [showTestData, setShowTestData] = useState<boolean>(false);

  const hydratedRef = useRef<boolean>(false);

  // Sync initial theme from DOM (set pre-hydration by inline script in layout.tsx)
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');
  }, []);

  const toggleShowTestData = useCallback(() => {
    setShowTestData((prev) => !prev);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const setActiveWhatsAppNumber = useCallback((phone: string) => {
    setActiveWhatsAppNumberState(phone);
    try {
      window.localStorage.setItem(WHATSAPP_NUMBER_STORAGE_KEY, phone);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetWhatsAppNumber = useCallback(() => {
    setActiveWhatsAppNumberState(DEFAULT_ADMIN_WHATSAPP_NUMBER);
    try {
      window.localStorage.setItem(
        WHATSAPP_NUMBER_STORAGE_KEY,
        DEFAULT_ADMIN_WHATSAPP_NUMBER
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Hydrate ops store from localStorage first for instant zero-flash load
  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(WHATSAPP_NUMBER_STORAGE_KEY);
      if (savedPhone && savedPhone.trim().length > 0) {
        setActiveWhatsAppNumberState(savedPhone);
      }

      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (
          typeof parsed.selectedVendorId === 'string' &&
          VENDORS.some((v) => v.id === parsed.selectedVendorId)
        ) {
          setSelectedVendorId(parsed.selectedVendorId);
        }
        if (Array.isArray(parsed.orders) && parsed.orders.length > 0) {
          setOrders(parsed.orders);
        }
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
        if (Array.isArray(parsed.webhookEvents)) {
          setWebhookEvents(parsed.webhookEvents.slice(0, MAX_LOCAL_WEBHOOK_EVENTS));
        }
        if (
          parsed.activeDemoOrderId === null ||
          typeof parsed.activeDemoOrderId === 'string'
        ) {
          setActiveDemoOrderId(parsed.activeDemoOrderId);
        }
        if (
          parsed.demoStep === 0 ||
          parsed.demoStep === 1 ||
          parsed.demoStep === 2 ||
          parsed.demoStep === 3
        ) {
          setDemoStep(parsed.demoStep);
        }
        if (typeof parsed.nextOrderCounter === 'number') {
          setNextOrderCounter(parsed.nextOrderCounter);
        }
        if (
          !savedPhone &&
          typeof parsed.activeWhatsAppNumber === 'string' &&
          parsed.activeWhatsAppNumber.trim().length > 0
        ) {
          setActiveWhatsAppNumberState(parsed.activeWhatsAppNumber);
        }
      }
    } catch {
      // Ignore corrupt localStorage
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Hydrate auth session, vendors, and orders from backend APIs on mount
  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: AuthUser | null;
        database?: DatabaseMode;
      };
      if (data.database === 'neon_live' || data.database === 'demo_fallback') {
        setDatabaseMode(data.database);
      }
      setCurrentUser(data.authenticated && data.user ? data.user : null);
    } catch {
      // Offline / static local preview
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors
    }
    setCurrentUser(null);
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    const hydrateBackendData = async () => {
      try {
        const suffix = showTestData ? '?includeTest=1' : '';
        const [vendorsRes, ordersRes] = await Promise.all([
          fetch(`/api/vendors${suffix}`, { cache: 'no-store' }),
          fetch(`/api/orders${suffix}`, { cache: 'no-store' }),
        ]);

        if (vendorsRes.ok) {
          const vData = (await vendorsRes.json()) as {
            database?: DatabaseMode;
            vendors?: ApiVendorRecord[];
          };
          if (vData.database) setDatabaseMode(vData.database);
          if (Array.isArray(vData.vendors) && vData.vendors.length > 0) {
            const visibleVendors = showTestData
              ? vData.vendors
              : vData.vendors.filter((v) => v.data_source !== 'test');
            const merged = mergeApiVendors(visibleVendors);
            setVendors(merged);
            setSelectedVendorId((prev) =>
              merged.some((v) => v.id === prev) ? prev : merged[0]?.id ?? VENDORS[0].id
            );
          }
        }

        if (ordersRes.ok) {
          const oData = (await ordersRes.json()) as {
            database?: DatabaseMode;
            orders?: ApiOrderRecord[];
          };
          if (oData.database) setDatabaseMode(oData.database);
          // Authoritatively sync from Postgres when neon_live is active
          if (
            oData.database === 'neon_live' &&
            Array.isArray(oData.orders) &&
            oData.orders.length > 0
          ) {
            const visibleOrders = showTestData
              ? oData.orders
              : oData.orders.filter(
                  (o) => (o.dataSource ?? o.data_source) !== 'test'
                );
            setOrders(visibleOrders.map(mapApiOrderToUi));
          }
        }
      } catch {
        setDatabaseMode('local');
      }
    };

    void hydrateBackendData();
  }, [showTestData]);

  // Persist ops store to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const stateToSave: PersistedState = {
        selectedVendorId,
        orders,
        messages,
        webhookEvents: webhookEvents.slice(0, MAX_LOCAL_WEBHOOK_EVENTS),
        activeDemoOrderId,
        demoStep,
        nextOrderCounter,
        activeWhatsAppNumber,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore quota errors
    }
  }, [
    selectedVendorId,
    orders,
    messages,
    webhookEvents,
    activeDemoOrderId,
    demoStep,
    nextOrderCounter,
    activeWhatsAppNumber,
  ]);

  const activeWhatsAppDigits = useMemo(
    () => normalizeWhatsAppNumber(activeWhatsAppNumber),
    [activeWhatsAppNumber]
  );

  const mergeWebhookEvents = useCallback((incoming: WebhookEventRecord[]) => {
    if (incoming.length === 0) return;
    setWebhookEvents((prev) => {
      const seen = new Set<string>();
      const merged: WebhookEventRecord[] = [];
      for (const item of [...incoming, ...prev]) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        merged.push(item);
        if (merged.length >= MAX_LOCAL_WEBHOOK_EVENTS) break;
      }
      return merged;
    });
  }, []);

  const refreshWebhookEvents = useCallback(async () => {
    try {
      const res = await fetch('/api/whatsapp/events', { cache: 'no-store' });
      if (!res.ok) {
        setApiMode('local');
        return;
      }
      const data = (await res.json()) as {
        mode?: 'live' | 'sandbox';
        events?: WebhookEventRecord[];
      };
      setApiMode(data.mode === 'live' ? 'live' : 'sandbox');
      if (Array.isArray(data.events) && data.events.length > 0) {
        mergeWebhookEvents(data.events);
      }
    } catch {
      setApiMode('local');
    }
  }, [mergeWebhookEvents]);

  useEffect(() => {
    void refreshWebhookEvents();
  }, [refreshWebhookEvents]);

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === selectedVendorId) ?? vendors[0] ?? VENDORS[0],
    [vendors, selectedVendorId]
  );

  const vendorOrders = useMemo(
    () => orders.filter((o) => o.vendorId === activeVendor.id),
    [orders, activeVendor.id]
  );

  const vendorMessages = useMemo(
    () => messages.filter((m) => m.vendorId === activeVendor.id),
    [messages, activeVendor.id]
  );

  const inspectedOrder = useMemo(
    () => orders.find((o) => o.id === inspectedOrderId) ?? null,
    [orders, inspectedOrderId]
  );

  const dispatchedVendorOrders = useMemo(
    () => vendorOrders.filter((o) => o.stage === 'DISPATCHED'),
    [vendorOrders]
  );

  const activeOrdersCount = useMemo(
    () => vendorOrders.filter((o) => o.stage !== 'DISPATCHED').length,
    [vendorOrders]
  );

  const readyCount = useMemo(
    () => vendorOrders.filter((o) => o.stage === 'VENDOR_READY').length,
    [vendorOrders]
  );

  const totalRevenueAed =
    activeVendor.baseSettledRevenueAed +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.totalAed, 0);

  const familyPayoutAed =
    Math.round(activeVendor.baseSettledRevenueAed * 0.8) +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.familyShareAed, 0);

  const runnerPayoutsAed =
    activeVendor.baseSettledRunnerAed +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.runnerShareAed, 0);

  const platformPayoutAed = Math.max(
    0,
    totalRevenueAed - familyPayoutAed - runnerPayoutsAed
  );

  const chartData = useMemo(() => {
    const newlyDispatchedOrders = dispatchedVendorOrders.filter(
      (o) => !INITIAL_DISPATCHED_IDS.has(o.id)
    );
    return activeVendor.weeklyTrend.map((point, idx) => {
      if (idx !== activeVendor.weeklyTrend.length - 1) return point;
      const extraFamily = newlyDispatchedOrders.reduce(
        (sum, o) => sum + o.familyShareAed,
        0
      );
      const extraRunner = newlyDispatchedOrders.reduce(
        (sum, o) => sum + o.runnerShareAed,
        0
      );
      const extraPlatform = newlyDispatchedOrders.reduce(
        (sum, o) => sum + o.platformShareAed,
        0
      );
      return {
        ...point,
        familyAed: point.familyAed + extraFamily,
        runnerAed: point.runnerAed + extraRunner,
        platformAed: point.platformAed + extraPlatform,
      };
    });
  }, [activeVendor.weeklyTrend, dispatchedVendorOrders]);

  const selectVendor = useCallback(
    (vendorId: string) => {
      if (vendorId === selectedVendorId) return;
      setIsSwitchingVendor(true);
      setInspectedOrderId(null);
      setPipelineFilter('ALL');
      window.setTimeout(() => {
        setSelectedVendorId(vendorId);
        const vendorActiveDemo = orders.find(
          (o) =>
            o.vendorId === vendorId && o.isDemoOrder && o.stage !== 'DISPATCHED'
        );
        if (vendorActiveDemo) {
          setActiveDemoOrderId(vendorActiveDemo.id);
          setDemoStep(vendorActiveDemo.stage === 'VENDOR_READY' ? 2 : 1);
        } else {
          setActiveDemoOrderId(null);
          setDemoStep(0);
        }
        setIsSwitchingVendor(false);
      }, 100);
    },
    [orders, selectedVendorId]
  );

  const resetDemo = useCallback(() => {
    setOrders(INITIAL_ORDERS);
    setMessages(INITIAL_MESSAGES);
    setWebhookEvents([]);
    setActiveDemoOrderId(null);
    setInspectedOrderId(null);
    setPipelineFilter('ALL');
    setDemoStep(0);
    setNextOrderCounter(8850);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const simulateReorder = useCallback(async () => {
    if (isSending) return;
    setIsSending(true);

    const newOrderId = `ORD-${nextOrderCounter}`;
    const nowTime = getCurrentGstTime();
    const totalAed = 150;
    const split = calculateSplit(totalAed);
    const orderItems =
      activeVendor.id === 'umm-saeed'
        ? 'Royal Liwa Dukhoon + 2kg Khalas Dates'
        : `${activeVendor.featuredProduct.name} (30-Day Refill)`;

    const { ok: webhookOk, events: returnedEvents } = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: newOrderId,
      vendorId: activeVendor.id,
      dataSource: 'simulated',
      totalAed,
      vendorPhone: activeWhatsAppDigits,
      runnerPhone: activeWhatsAppDigits,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.reorder.${Date.now()}`,
                    from: activeWhatsAppDigits,
                    type: 'text',
                    text: {
                      body: `REORDER ${activeVendor.featuredProduct.sku} (${activeVendor.passId}) - ${orderItems} (Dubai)`,
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    if (returnedEvents.length > 0) {
      mergeWebhookEvents(returnedEvents);
    } else {
      mergeWebhookEvents([
        {
          id: `evt_local_reorder_${Date.now()}`,
          receivedAt: new Date().toISOString(),
          eventType: 'TOURIST_REORDER',
          from: activeWhatsAppDigits,
          orderId: newOrderId,
          rawText: `REORDER ${activeVendor.featuredProduct.sku} - ${orderItems}`,
          summary: `Tourist QR reorder received (AED ${totalAed}). Dispatched Arabic ping to ${activeVendor.name} (local fallback).`,
        },
      ]);
    }

    const newOrder: Order = {
      id: newOrderId,
      vendorId: activeVendor.id,
      touristCity: 'Dubai',
      items: orderItems,
      totalAed,
      ...split,
      runnerName: 'Khaled Al Mazrouei',
      runnerArea: 'Liwa',
      stage: 'WHATSAPP_SENT',
      createdAt: nowTime,
      updatedAt: nowTime,
      paymentMethod: 'Apple Pay',
      isDemoOrder: true,
    };

    void persistNewOrder(newOrder, 'simulated');

    const touristMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-1`,
      vendorId: activeVendor.id,
      direction: 'inbound',
      senderName: 'Tourist Wallet Pass (Dubai)',
      senderRole: 'Tourist',
      bodyEn: `30-day QR reorder paid via Apple Pay (AED 150) for ${orderItems}.`,
      timestamp: nowTime,
      orderId: newOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
    };

    const botAlertMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-2`,
      vendorId: activeVendor.id,
      direction: 'outbound',
      senderName: 'Min Al Dhafra Bot',
      senderRole: 'System',
      bodyEn: `Sent Arabic WhatsApp order alert to ${activeVendor.name} (${activeVendor.location}). Family share: AED ${split.familyShareAed} (80%).`,
      bodyAr: `طلب جديد من دبي (${newOrderId}): ${orderItems} — حصتك ${split.familyShareAed} درهم (80%). اضغطي [جاهز] عند التجهيز.`,
      timestamp: nowTime,
      orderId: newOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
    };

    setOrders((prev) => [newOrder, ...prev]);
    setMessages((prev) => [botAlertMsg, touristMsg, ...prev]);
    setActiveDemoOrderId(newOrderId);
    setDemoStep(1);
    setNextOrderCounter((prev) => prev + 1);
    setIsSending(false);
  }, [
    activeVendor,
    activeWhatsAppDigits,
    isSending,
    mergeWebhookEvents,
    nextOrderCounter,
  ]);

  const simulateVendorReady = useCallback(async () => {
    if (!activeDemoOrderId || demoStep !== 1 || isSending) return;
    setIsSending(true);

    const nowTime = getCurrentGstTime();
    const targetOrder = orders.find((o) => o.id === activeDemoOrderId);
    const runnerShare = targetOrder?.runnerShareAed ?? 15;

    const { ok: webhookOk, events: returnedEvents } = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: activeDemoOrderId,
      vendorId: activeVendor.id,
      dataSource: 'simulated',
      totalAed: targetOrder?.totalAed ?? 150,
      vendorPhone: activeWhatsAppDigits,
      runnerPhone: activeWhatsAppDigits,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.ready.${Date.now()}`,
                    from: activeWhatsAppDigits,
                    type: 'interactive',
                    interactive: {
                      type: 'button_reply',
                      button_reply: {
                        id: 'vendor_ready',
                        title: 'جاهز / Ready',
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    if (returnedEvents.length > 0) {
      mergeWebhookEvents(returnedEvents);
    } else {
      mergeWebhookEvents([
        {
          id: `evt_local_ready_${Date.now()}`,
          receivedAt: new Date().toISOString(),
          eventType: 'VENDOR_READY',
          from: activeWhatsAppDigits,
          orderId: activeDemoOrderId,
          rawText: 'جاهز / Ready',
          summary: `Artisan confirmed [جاهز / Ready]. Dispatched pickup alert to Youth Runner Khaled (local fallback).`,
        },
      ]);
    }

    void persistOrderPatch(
      activeDemoOrderId,
      'VENDOR_READY',
      targetOrder?.runnerName ?? 'Khaled Al Mazrouei'
    );

    const artisanMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-3`,
      vendorId: activeVendor.id,
      direction: 'inbound',
      senderName: `${activeVendor.name} (${activeVendor.location})`,
      senderRole: 'Artisan',
      bodyEn: `Artisan tapped [جاهز / Ready] on WhatsApp for ${activeDemoOrderId}.`,
      bodyAr: `جاهز — الطلب ${activeDemoOrderId} مغلف وجاهز للاستلام`,
      timestamp: nowTime,
      orderId: activeDemoOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
    };

    const runnerDispatchMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-4`,
      vendorId: activeVendor.id,
      direction: 'outbound',
      senderName: 'Min Al Dhafra Bot',
      senderRole: 'System',
      bodyEn: `Dispatched pickup alert to Youth Runner Khaled Al Mazrouei in Liwa (AED ${runnerShare} runner fee).`,
      bodyAr: `تنبيه استلام (${activeDemoOrderId}): يرجى التوجه إلى ${activeVendor.location} لاستلام الطرد وتصويره قبل التسليم لمركز الشحن. عمولتك ${runnerShare} درهم.`,
      timestamp: nowTime,
      orderId: activeDemoOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
    };

    setOrders((prev) =>
      prev.map((order) =>
        order.id === activeDemoOrderId
          ? { ...order, stage: 'VENDOR_READY', updatedAt: nowTime }
          : order
      )
    );
    setMessages((prev) => [runnerDispatchMsg, artisanMsg, ...prev]);
    setDemoStep(2);
    setIsSending(false);
  }, [
    activeDemoOrderId,
    activeVendor,
    activeWhatsAppDigits,
    demoStep,
    isSending,
    mergeWebhookEvents,
    orders,
  ]);

  const simulateRunnerPickup = useCallback(async () => {
    if (!activeDemoOrderId || demoStep !== 2 || isSending) return;
    setIsSending(true);

    const nowTime = getCurrentGstTime();
    const targetOrder = orders.find((o) => o.id === activeDemoOrderId);
    const familyShare = targetOrder?.familyShareAed ?? 120;
    const runnerShare = targetOrder?.runnerShareAed ?? 15;
    const qcPhotoName = `QC_${activeDemoOrderId}_liwa_hub.jpg`;

    const { ok: webhookOk, events: returnedEvents } = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: activeDemoOrderId,
      vendorId: activeVendor.id,
      dataSource: 'simulated',
      totalAed: targetOrder?.totalAed ?? 150,
      vendorPhone: activeWhatsAppDigits,
      runnerPhone: activeWhatsAppDigits,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.qc.${Date.now()}`,
                    from: activeWhatsAppDigits,
                    type: 'image',
                    image: {
                      id: `media_${activeDemoOrderId}_qc`,
                      mime_type: 'image/jpeg',
                      caption: `Pickup & QC verified for ${activeDemoOrderId} at Liwa Courier Hub`,
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    if (returnedEvents.length > 0) {
      mergeWebhookEvents(returnedEvents);
    } else {
      mergeWebhookEvents([
        {
          id: `evt_local_qc_${Date.now()}`,
          receivedAt: new Date().toISOString(),
          eventType: 'RUNNER_PICKUP_QC',
          from: activeWhatsAppDigits,
          orderId: activeDemoOrderId,
          rawText: `Pickup & QC verified for ${activeDemoOrderId}`,
          mediaId: `media_${activeDemoOrderId}_qc`,
          summary: `Youth Runner pickup & QC verified. Credited AED ${familyShare} to family & AED ${runnerShare} to runner (local fallback).`,
        },
      ]);
    }

    void persistOrderPatch(
      activeDemoOrderId,
      'DISPATCHED',
      targetOrder?.runnerName ?? 'Khaled Al Mazrouei'
    );

    const runnerQcMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-5`,
      vendorId: activeVendor.id,
      direction: 'inbound',
      senderName: 'Khaled Al Mazrouei (Liwa)',
      senderRole: 'Youth Runner',
      bodyEn: `Uploaded pickup & packaging QC photo for ${activeDemoOrderId} and dispatched to Liwa Courier Hub for Dubai delivery.`,
      bodyAr: `تم الاستلام والتصوير وتسليم الشحنة ${activeDemoOrderId} إلى مركز الشحن في ليوا.`,
      timestamp: nowTime,
      orderId: activeDemoOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
      attachmentLabel: qcPhotoName,
    };

    const settlementMsg: WhatsAppMessage = {
      id: `MSG-SIM-${Date.now()}-6`,
      vendorId: activeVendor.id,
      direction: 'outbound',
      senderName: 'Min Al Dhafra Ledger',
      senderRole: 'System',
      bodyEn: `Settlement complete for ${activeDemoOrderId}: Credited AED ${familyShare} (80%) to ${activeVendor.name} and AED ${runnerShare} (10%) to Youth Runner Khaled.`,
      timestamp: nowTime,
      orderId: activeDemoOrderId,
      webhookStatus: webhookOk ? '200 OK' : 'SIMULATED',
    };

    setOrders((prev) =>
      prev.map((order) =>
        order.id === activeDemoOrderId
          ? {
              ...order,
              stage: 'DISPATCHED',
              updatedAt: nowTime,
              qcPhotoLabel: qcPhotoName,
            }
          : order
      )
    );
    setMessages((prev) => [settlementMsg, runnerQcMsg, ...prev]);
    setDemoStep(3);
    setIsSending(false);
  }, [
    activeDemoOrderId,
    activeVendor,
    activeWhatsAppDigits,
    demoStep,
    isSending,
    mergeWebhookEvents,
    orders,
  ]);

  const advanceOrder = useCallback(
    (orderId: string, nextStage: OrderStage) => {
      const nowTime = getCurrentGstTime();
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return;

      const vendor =
        vendors.find((v) => v.id === targetOrder.vendorId) ?? activeVendor;

      const qcPhotoLabel =
        nextStage === 'DISPATCHED'
          ? targetOrder.qcPhotoLabel ?? `QC_${orderId}_liwa_hub.jpg`
          : targetOrder.qcPhotoLabel;

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                stage: nextStage,
                updatedAt: nowTime,
                qcPhotoLabel,
              }
            : order
        )
      );

      void persistOrderPatch(orderId, nextStage, targetOrder.runnerName);

      if (orderId === activeDemoOrderId) {
        if (nextStage === 'VENDOR_READY') setDemoStep(2);
        if (nextStage === 'DISPATCHED') setDemoStep(3);
      }

      const logMsg: WhatsAppMessage = {
        id: `MSG-OP-${Date.now()}`,
        vendorId: vendor.id,
        direction: nextStage === 'WHATSAPP_SENT' ? 'outbound' : 'inbound',
        senderName:
          nextStage === 'DISPATCHED'
            ? targetOrder.runnerName
            : nextStage === 'VENDOR_READY'
            ? vendor.name
            : 'Min Al Dhafra Bot',
        senderRole:
          nextStage === 'DISPATCHED'
            ? 'Youth Runner'
            : nextStage === 'VENDOR_READY'
            ? 'Artisan'
            : 'System',
        bodyEn:
          nextStage === 'WHATSAPP_SENT'
            ? `Dispatched Arabic WhatsApp ping for ${orderId}.`
            : nextStage === 'VENDOR_READY'
            ? `Artisan marked ${orderId} [جاهز / Ready] from ops console.`
            : `Verified pickup & courier-hub QC for ${orderId}. Settled AED ${targetOrder.familyShareAed} to family and AED ${targetOrder.runnerShareAed} to runner.`,
        timestamp: nowTime,
        orderId,
        webhookStatus: '200 OK',
        attachmentLabel: nextStage === 'DISPATCHED' ? qcPhotoLabel : undefined,
      };
      setMessages((prev) => [logMsg, ...prev]);
    },
    [activeDemoOrderId, activeVendor, orders, vendors]
  );

  const toggleVendorStock = useCallback(
    async (vendorId: string) => {
      const target = vendors.find((v) => v.id === vendorId);
      const nextStock = !(target?.inStock ?? true);
      setVendors((prev) =>
        prev.map((v) => (v.id === vendorId ? { ...v, inStock: nextStock } : v))
      );
      try {
        await fetch('/api/vendors', {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: vendorId, inStock: nextStock }),
        });
      } catch {
        // Optimistic local state stays updated
      }
    },
    [vendors]
  );

  const createVendor = useCallback(
    async (input: {
      name: string;
      arabicName?: string;
      category: string;
      location: string;
      whatsappNumber?: string;
      productName?: string;
      productPriceAed?: number;
    }): Promise<{ ok: boolean; error?: string; localOnly?: boolean }> => {
      const cleanName = input.name.trim();
      if (cleanName.length < 2) {
        return { ok: false, error: 'Company / shop name is required.' };
      }
      const slug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 32) || `shop-${Date.now()}`;
      const newId = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
      const sku = `LIF-${slug.slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
      const passId = `MAD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const priceAed =
        typeof input.productPriceAed === 'number' && input.productPriceAed >= 10
          ? Math.round(input.productPriceAed)
          : 150;

      const localProfile: VendorProfile = {
        id: newId,
        name: cleanName,
        arabicName: input.arabicName?.trim() || cleanName,
        location: input.location.trim() || 'Al Dhafra',
        specialty: input.category.trim() || 'Al Dhafra Heritage Goods',
        displayLabel: `${cleanName} · ${input.location.trim() || 'Al Dhafra'}`,
        boothCode: `Liwa Booth ${Math.floor(10 + Math.random() * 80)}`,
        phone: input.whatsappNumber?.trim() || DEFAULT_ADMIN_WHATSAPP_NUMBER,
        featuredProduct: {
          name: input.productName?.trim() || `${cleanName} Signature Pack`,
          arabicName: input.arabicName?.trim() || cleanName,
          weight: '250g',
          priceAed,
          sku,
        },
        baseSettledRevenueAed: 0,
        baseSettledRunnerAed: 0,
        walletPassesSaved: 1,
        passId,
        inStock: true,
        weeklyTrend: VENDORS[0].weeklyTrend,
      };

      if (!currentUser) {
        setVendors((prev) => [...prev, localProfile]);
        setSelectedVendorId(localProfile.id);
        return { ok: true, localOnly: true };
      }

      try {
        const res = await fetch('/api/vendors', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: localProfile.id,
            name: localProfile.name,
            arabicName: localProfile.arabicName,
            category: localProfile.specialty,
            location: localProfile.location,
            whatsappNumber: localProfile.phone,
            jarSku: localProfile.featuredProduct.sku,
            passPrefix: localProfile.passId,
            dataSource: 'real',
          }),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: err.error || 'Failed to save company.' };
        }
        setVendors((prev) => [...prev, localProfile]);
        setSelectedVendorId(localProfile.id);
        return { ok: true, localOnly: false };
      } catch {
        setVendors((prev) => [...prev, localProfile]);
        setSelectedVendorId(localProfile.id);
        return { ok: true, localOnly: true };
      }
    },
    [currentUser]
  );

  useEffect(() => {
    if (currentUser && currentUser.role === 'vendor' && currentUser.vendorId) {
      setSelectedVendorId(currentUser.vendorId);
    }
  }, [currentUser]);

  const visibleVendors = useMemo(() => {
    if (currentUser && currentUser.role === 'vendor' && currentUser.vendorId) {
      const scoped = vendors.filter((v) => v.id === currentUser.vendorId);
      if (scoped.length > 0) return scoped;
    }
    return vendors;
  }, [vendors, currentUser]);

  const value: VendorStoreValue = {
    vendors: visibleVendors,
    selectedVendorId,
    activeVendor,
    currentUser,
    databaseMode,
    refreshAuth,
    logout,
    activeWhatsAppNumber,
    activeWhatsAppDigits,
    setActiveWhatsAppNumber,
    resetWhatsAppNumber,
    orders,
    vendorOrders,
    messages,
    vendorMessages,
    webhookEvents,
    apiMode,
    activeDemoOrderId,
    demoStep,
    isSending,
    isSwitchingVendor,
    pipelineFilter,
    setPipelineFilter,
    inspectedOrderId,
    setInspectedOrderId,
    inspectedOrder,
    totalRevenueAed,
    familyPayoutAed,
    runnerPayoutsAed,
    platformPayoutAed,
    activeOrdersCount,
    readyCount,
    chartData,
    theme,
    toggleTheme,
    showTestData,
    toggleShowTestData,
    selectVendor,
    toggleVendorStock,
    createVendor,
    resetDemo,
    simulateReorder,
    simulateVendorReady,
    simulateRunnerPickup,
    advanceOrder,
    refreshWebhookEvents,
  };

  return (
    <VendorStoreContext.Provider value={value}>
      {children}
    </VendorStoreContext.Provider>
  );
}

export function useVendorStore(): VendorStoreValue {
  const ctx = useContext(VendorStoreContext);
  if (!ctx) {
    throw new Error('useVendorStore must be used inside VendorStoreProvider');
  }
  return ctx;
}
