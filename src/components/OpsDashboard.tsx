'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  INITIAL_MESSAGES,
  INITIAL_ORDERS,
  VENDORS,
  calculateSplit,
} from '@/lib/mock-data';
import { Order, OrderStage, WhatsAppMessage } from '@/lib/types';
import { CinematicLoader } from './CinematicLoader';
import { DashboardHeader } from './DashboardHeader';
import { KpiCards } from './KpiCards';
import { OrderInspectorDrawer } from './OrderInspectorDrawer';
import { OrderPipelineTable, PipelineFilter } from './OrderPipelineTable';
import { QrWalletPreview } from './QrWalletPreview';
import { RevenueChart } from './RevenueChart';
import { DemoStep, WhatsAppSimulator } from './WhatsAppSimulator';

const STORAGE_KEY = 'min-al-dhafra-ops-v2';

const INITIAL_DISPATCHED_IDS = new Set(
  INITIAL_ORDERS.filter((o) => o.stage === 'DISPATCHED').map((o) => o.id)
);

interface PersistedState {
  selectedVendorId: string;
  orders: Order[];
  messages: WhatsAppMessage[];
  activeDemoOrderId: string | null;
  demoStep: DemoStep;
  nextOrderCounter: number;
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
    return '23:30 GST';
  }
}

async function postToWebhook(payload: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch('/api/whatsapp/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function OpsDashboard() {
  const [selectedVendorId, setSelectedVendorId] = useState<string>(VENDORS[0].id);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [messages, setMessages] = useState<WhatsAppMessage[]>(INITIAL_MESSAGES);
  const [activeDemoOrderId, setActiveDemoOrderId] = useState<string | null>(null);
  const [demoStep, setDemoStep] = useState<DemoStep>(0);
  const [nextOrderCounter, setNextOrderCounter] = useState<number>(8850);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [pipelineFilter, setPipelineFilter] = useState<PipelineFilter>('ALL');
  const [inspectedOrderId, setInspectedOrderId] = useState<string | null>(null);
  const [replayToken, setReplayToken] = useState<number>(0);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [isSwitchingVendor, setIsSwitchingVendor] = useState<boolean>(false);

  const hydratedRef = useRef<boolean>(false);

  useEffect(() => {
    try {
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
      }
    } catch {
      // Ignore corrupt localStorage and continue with defaults
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const stateToSave: PersistedState = {
        selectedVendorId,
        orders,
        messages,
        activeDemoOrderId,
        demoStep,
        nextOrderCounter,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    selectedVendorId,
    orders,
    messages,
    activeDemoOrderId,
    demoStep,
    nextOrderCounter,
  ]);

  const activeVendor =
    VENDORS.find((v) => v.id === selectedVendorId) ?? VENDORS[0];

  const vendorOrders = orders.filter((o) => o.vendorId === activeVendor.id);
  const vendorMessages = messages.filter((m) => m.vendorId === activeVendor.id);
  const inspectedOrder =
    vendorOrders.find((o) => o.id === inspectedOrderId) ?? null;

  const dispatchedVendorOrders = vendorOrders.filter(
    (o) => o.stage === 'DISPATCHED'
  );
  const activeVendorOrders = vendorOrders.filter(
    (o) => o.stage !== 'DISPATCHED'
  );
  const readyCount = vendorOrders.filter(
    (o) => o.stage === 'VENDOR_READY'
  ).length;

  const totalRevenueAed =
    activeVendor.baseSettledRevenueAed +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.totalAed, 0);

  const familyPayoutAed =
    Math.round(activeVendor.baseSettledRevenueAed * 0.8) +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.familyShareAed, 0);

  const runnerPayoutsAed =
    activeVendor.baseSettledRunnerAed +
    dispatchedVendorOrders.reduce((sum, o) => sum + o.runnerShareAed, 0);

  const newlyDispatchedOrders = dispatchedVendorOrders.filter(
    (o) => !INITIAL_DISPATCHED_IDS.has(o.id)
  );

  const chartData = activeVendor.weeklyTrend.map((point, idx) => {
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

  const handleSelectVendor = (vendorId: string) => {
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
    }, 110);
  };

  const handleResetDemo = useCallback(() => {
    setOrders(INITIAL_ORDERS);
    setMessages(INITIAL_MESSAGES);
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

  const handleSimulateReorder = useCallback(async () => {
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

    const webhookOk = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: newOrderId,
      totalAed,
      vendorPhone: activeVendor.phone,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.reorder.${Date.now()}`,
                    from: '971509981122',
                    type: 'text',
                    text: {
                      body: `REORDER ${activeVendor.featuredProduct.sku} - ${orderItems} (Dubai)`,
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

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
  }, [activeVendor, isSending, nextOrderCounter]);

  const handleSimulateVendorReady = useCallback(async () => {
    if (!activeDemoOrderId || demoStep !== 1 || isSending) return;
    setIsSending(true);

    const nowTime = getCurrentGstTime();
    const targetOrder = orders.find((o) => o.id === activeDemoOrderId);
    const runnerShare = targetOrder?.runnerShareAed ?? 15;

    const webhookOk = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: activeDemoOrderId,
      totalAed: targetOrder?.totalAed ?? 150,
      vendorPhone: activeVendor.phone,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.ready.${Date.now()}`,
                    from: activeVendor.phone.replace(/[^0-9]/g, ''),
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
  }, [activeDemoOrderId, activeVendor, demoStep, isSending, orders]);

  const handleSimulateRunnerPickup = useCallback(async () => {
    if (!activeDemoOrderId || demoStep !== 2 || isSending) return;
    setIsSending(true);

    const nowTime = getCurrentGstTime();
    const targetOrder = orders.find((o) => o.id === activeDemoOrderId);
    const familyShare = targetOrder?.familyShareAed ?? 120;
    const runnerShare = targetOrder?.runnerShareAed ?? 15;
    const qcPhotoName = `QC_${activeDemoOrderId}_liwa_hub.jpg`;

    const webhookOk = await postToWebhook({
      object: 'whatsapp_business_account',
      orderId: activeDemoOrderId,
      totalAed: targetOrder?.totalAed ?? 150,
      vendorPhone: activeVendor.phone,
      entry: [
        {
          changes: [
            {
              field: 'messages',
              value: {
                messages: [
                  {
                    id: `wamid.qc.${Date.now()}`,
                    from: '971507741209',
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
  }, [activeDemoOrderId, activeVendor, demoStep, isSending, orders]);

  const handleAdvanceOrder = useCallback(
    (orderId: string, nextStage: OrderStage) => {
      const nowTime = getCurrentGstTime();
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return;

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

      if (orderId === activeDemoOrderId) {
        if (nextStage === 'VENDOR_READY') setDemoStep(2);
        if (nextStage === 'DISPATCHED') setDemoStep(3);
      }

      const logMsg: WhatsAppMessage = {
        id: `MSG-OP-${Date.now()}`,
        vendorId: activeVendor.id,
        direction: nextStage === 'WHATSAPP_SENT' ? 'outbound' : 'inbound',
        senderName:
          nextStage === 'DISPATCHED'
            ? targetOrder.runnerName
            : nextStage === 'VENDOR_READY'
            ? activeVendor.name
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
            ? `Artisan marked ${orderId} [جاهز / Ready] from inspector.`
            : `Verified pickup & courier-hub QC for ${orderId}. Settled AED ${targetOrder.familyShareAed} to family and AED ${targetOrder.runnerShareAed} to runner.`,
        timestamp: nowTime,
        orderId,
        webhookStatus: '200 OK',
        attachmentLabel: nextStage === 'DISPATCHED' ? qcPhotoLabel : undefined,
      };
      setMessages((prev) => [logMsg, ...prev]);
    },
    [activeDemoOrderId, activeVendor.id, activeVendor.name, orders]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === '1') {
        void handleSimulateReorder();
      } else if (event.key === '2') {
        void handleSimulateVendorReady();
      } else if (event.key === '3') {
        void handleSimulateRunnerPickup();
      } else if (event.key === '?') {
        event.preventDefault();
        setShowShortcuts((prev) => !prev);
      } else if (event.key === 'r' || event.key === 'R') {
        handleResetDemo();
      } else if (event.key === 'Escape') {
        setShowShortcuts(false);
      } else if (event.key === 'j' || event.key === 'k') {
        const visibleOrders = vendorOrders.filter((o) => {
          if (pipelineFilter === 'ACTIVE') return o.stage !== 'DISPATCHED';
          if (pipelineFilter === 'ALL') return true;
          return o.stage === pipelineFilter;
        });
        if (visibleOrders.length === 0) return;
        const idx = visibleOrders.findIndex((o) => o.id === inspectedOrderId);
        const nextIdx =
          event.key === 'j'
            ? idx < visibleOrders.length - 1
              ? idx + 1
              : 0
            : idx > 0
            ? idx - 1
            : visibleOrders.length - 1;
        setInspectedOrderId(visibleOrders[nextIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleResetDemo,
    handleSimulateReorder,
    handleSimulateRunnerPickup,
    handleSimulateVendorReady,
    inspectedOrderId,
    pipelineFilter,
    vendorOrders,
  ]);

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      <CinematicLoader replayToken={replayToken} />

      <DashboardHeader
        vendors={VENDORS}
        selectedVendorId={activeVendor.id}
        isSending={isSending}
        onSelectVendor={handleSelectVendor}
        onResetDemo={handleResetDemo}
        onReplayIntro={() => setReplayToken((n) => n + 1)}
        onToggleShortcuts={() => setShowShortcuts((prev) => !prev)}
      />

      <main
        className={`mx-auto max-w-7xl space-y-6 px-4 py-6 transition-opacity duration-150 sm:px-6 lg:px-8 ${
          isSwitchingVendor ? 'opacity-50' : 'opacity-100'
        }`}
      >
        <KpiCards
          totalRevenueAed={totalRevenueAed}
          familyPayoutAed={familyPayoutAed}
          runnerPayoutsAed={runnerPayoutsAed}
          walletPassesSaved={activeVendor.walletPassesSaved}
          activeOrdersCount={activeVendorOrders.length}
          readyCount={readyCount}
          vendorOrders={vendorOrders}
          selectedStageFilter={pipelineFilter}
          onSelectStageFilter={setPipelineFilter}
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <OrderPipelineTable
              orders={vendorOrders}
              filter={pipelineFilter}
              onChangeFilter={setPipelineFilter}
              activeDemoOrderId={activeDemoOrderId}
              selectedOrderId={inspectedOrderId}
              onSelectOrder={setInspectedOrderId}
            />
            <QrWalletPreview vendor={activeVendor} />
            <RevenueChart data={chartData} vendorName={activeVendor.name} />
          </div>

          <div className="xl:col-span-4">
            <WhatsAppSimulator
              vendor={activeVendor}
              messages={vendorMessages}
              demoStep={demoStep}
              isSending={isSending}
              onSimulateReorder={handleSimulateReorder}
              onSimulateVendorReady={handleSimulateVendorReady}
              onSimulateRunnerPickup={handleSimulateRunnerPickup}
            />
          </div>
        </div>
      </main>

      <OrderInspectorDrawer
        order={inspectedOrder}
        vendor={activeVendor}
        onClose={() => setInspectedOrderId(null)}
        onAdvanceOrder={handleAdvanceOrder}
      />

      {showShortcuts && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
        >
          <button
            type="button"
            aria-label="Close shortcuts dialog"
            onClick={() => setShowShortcuts(false)}
            className="fixed inset-0 bg-[#1f1b16]/35"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#1f1b16]/10 pb-3">
              <h2
                id="shortcuts-title"
                className="text-sm font-medium text-[#1f1b16]"
              >
                Keyboard shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                aria-label="Close"
                className="rounded-md p-1 text-[#5e554a] hover:bg-[#efe9df]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Simulate Tourist Reorder</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  1
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Simulate Artisan Ready</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  2
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Simulate Runner Pickup QC</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  3
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Inspect next / previous order</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  j / k
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Reset demo data</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  r
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5e554a]">Close inspector / dialog</dt>
                <dd className="rounded bg-[#efe9df] px-2 py-0.5 font-mono text-[#1f1b16]">
                  Esc
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
