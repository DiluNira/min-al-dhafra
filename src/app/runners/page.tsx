'use client';

import Link from 'next/link';
import {
  Bike,
  CheckCircle2,
  MapPin,
  MessageCircle,
  User,
} from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';
import { Order } from '@/lib/types';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp-client';
import SimulatedChip from '@/components/SimulatedChip';

export default function RunnersPage() {
  const {
    activeVendor,
    vendorOrders,
    activeWhatsAppNumber,
    advanceOrder,
  } = useVendorStore();

  const readyOrders = vendorOrders.filter((o) => o.stage === 'VENDOR_READY');
  const preparingOrders = vendorOrders.filter(
    (o) => o.stage === 'PAID' || o.stage === 'WHATSAPP_SENT'
  );
  const completedCount = vendorOrders.filter(
    (o) => o.stage === 'DISPATCHED'
  ).length;

  const waitingOrders = [...readyOrders, ...preparingOrders];

  const buildPickupWhatsAppUrl = (order: Order) =>
    buildWhatsAppDeepLink(
      activeWhatsAppNumber,
      `Pickup Request (${order.id}): Please collect "${order.items}" from ${activeVendor.name} in ${activeVendor.location} for delivery to ${order.touristCity}. Runner pickup fee: AED ${order.runnerShareAed} (10%).`
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          Youth Runners
        </h1>
        <SimulatedChip />
        <p className="mt-1 text-base text-[var(--ink-secondary)]">
          Home pickup from {activeVendor.location} · Youth runners earn 10%
          (typical AED 15) per pickup.
        </p>
      </div>

      {waitingOrders.length === 0 ? (
        <section className="heritage-card rounded-3xl p-8 text-center">
          <Bike
            className="mx-auto h-10 w-10 text-[#15803D] dark:text-[#22C55E]"
            strokeWidth={1.7}
          />
          <h2 className="mt-3 font-serif text-xl font-semibold text-[var(--ink-primary)]">
            All pickups are complete
          </h2>
          <p className="mt-1 text-base text-[var(--ink-secondary)]">
            {completedCount} completed{' '}
            {completedCount === 1 ? 'pickup' : 'pickups'} for{' '}
            {activeVendor.name}.
          </p>
          <Link
            href="/orders"
            className="mad-btn mad-btn-secondary mt-5 min-h-[52px] rounded-2xl px-6 text-base"
          >
            View All Orders
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          {waitingOrders.map((order) => {
            const isReadyNow = order.stage === 'VENDOR_READY';

            return (
              <article
                key={order.id}
                className="heritage-card rounded-3xl p-5 sm:p-6"
              >
                {/* Top status + pickup fee */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${
                      isReadyNow
                        ? 'border-[#8C2D19]/35 bg-[#8C2D19]/10 text-[#8C2D19] dark:border-[#B8432A]/45 dark:bg-[#B8432A]/20 dark:text-[#FAF8F5]'
                        : 'border-[#C88A2E]/40 bg-[#C88A2E]/12 text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#E0A444]/15 dark:text-[#E0A444]'
                    }`}
                  >
                    {isReadyNow ? 'Ready for Pickup' : 'Packing at Home'}
                  </span>

                  <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-1 font-mono text-sm font-semibold text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
                    AED {order.runnerShareAed} / 10%
                  </span>
                </div>

                {/* Order item & route */}
                <div className="mt-4">
                  <h2 className="text-lg font-semibold leading-snug text-[var(--ink-primary)]">
                    {order.items}
                  </h2>

                  <div className="mt-3 space-y-2 text-base text-[var(--ink-secondary)]">
                    <p className="flex items-center gap-2">
                      <User
                        className="h-4 w-4 shrink-0 text-[#8C2D19] dark:text-[#E0A444]"
                        strokeWidth={1.9}
                      />
                      <span>
                        Runner:{' '}
                        <strong className="font-semibold text-[var(--ink-primary)]">
                          {order.runnerName}
                        </strong>{' '}
                        ({order.runnerArea})
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin
                        className="h-4 w-4 shrink-0 text-[#8C2D19] dark:text-[#E0A444]"
                        strokeWidth={1.9}
                      />
                      <span>
                        From {activeVendor.location} to {order.touristCity} ·{' '}
                        {order.id}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Big clear action buttons */}
                <div className="mt-5 flex flex-col gap-3">
                  <a
                    href={buildPickupWhatsAppUrl(order)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mad-btn mad-btn-whatsapp min-h-[54px] w-full rounded-2xl px-5 text-base"
                  >
                    <MessageCircle className="h-5 w-5" strokeWidth={2} />
                    <span>Send Pickup Request on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => advanceOrder(order.id, 'DISPATCHED')}
                    className="mad-btn mad-btn-primary min-h-[54px] w-full rounded-2xl px-5 text-base"
                  >
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                    <span>Mark Picked Up</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
