'use client';

import { useEffect, useRef, useState } from 'react';
import {
  INITIAL_MESSAGES,
  INITIAL_ORDERS,
  VENDORS,
  calculateSplit,
} from '@/lib/mock-data';
import { Order, WhatsAppMessage } from '@/lib/types';
import { DashboardHeader } from './DashboardHeader';
import { KpiCards } from './KpiCards';
import { OrderPipelineTable } from './OrderPipelineTable';
import { QrWalletPreview } from './QrWalletPreview';
import { RevenueChart } from './RevenueChart';
import { DemoStep, WhatsAppSimulator } from './WhatsAppSimulator';

const STORAGE_KEY = 'min-al-dhafra-ops-v1';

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
    setSelectedVendorId(vendorId);
    const vendorActiveDemo = orders.find(
      (o) => o.vendorId === vendorId && o.isDemoOrder && o.stage !== 'DISPATCHED'
    );
    if (vendorActiveDemo) {
      setActiveDemoOrderId(vendorActiveDemo.id);
      setDemoStep(vendorActiveDemo.stage === 'VENDOR_READY' ? 2 : 1);
    } else {
      setActiveDemoOrderId(null);
      setDemoStep(0);
    }
  };

  const handleResetDemo = () => {
    setOrders(INITIAL_ORDERS);
    setMessages(INITIAL_MESSAGES);
    setActiveDemoOrderId(null);
    setDemoStep(0);
    setNextOrderCounter(8850);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleSimulateReorder = async () => {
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
  };

  const handleSimulateVendorReady = async () => {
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
      bodyAr: `جاهز ✅ الطلب ${activeDemoOrderId} مغلف وجاهز للاستلام`,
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
  };

  const handleSimulateRunnerPickup = async () => {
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
  };

  return (
    <div className="min-h-screen bg-[#faf6f1] text-[#1c1917]">
      <DashboardHeader
        vendors={VENDORS}
        selectedVendorId={activeVendor.id}
        onSelectVendor={handleSelectVendor}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards
          totalRevenueAed={totalRevenueAed}
          familyPayoutAed={familyPayoutAed}
          walletPassesSaved={activeVendor.walletPassesSaved}
          runnerPayoutsAed={runnerPayoutsAed}
          activeOrdersCount={activeVendorOrders.length}
          readyCount={readyCount}
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <OrderPipelineTable
              orders={vendorOrders}
              activeDemoOrderId={activeDemoOrderId}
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
    </div>
  );
}
