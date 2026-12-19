'use client';

import { usePathname } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import { useVendorStore, VendorStoreProvider } from '@/context/VendorStoreContext';
import { CinematicLoader } from './CinematicLoader';
import { DashboardHeader } from './DashboardHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { PageTransition } from './MotionPrimitives';
import { OrderInspectorDrawer } from './OrderInspectorDrawer';

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const {
    activeVendor,
    inspectedOrder,
    setInspectedOrderId,
    advanceOrder,
    isSwitchingVendor,
  } = useVendorStore();

  const isHome = pathname === '/';

  return (
    <div className="relative z-10 flex min-h-screen flex-col bg-transparent text-[var(--ink-primary)]">
      <CinematicLoader />
      <DashboardHeader />
      <div aria-hidden="true" className="sadu-ribbon shrink-0" />

      <main
        className={`mx-auto w-full flex-1 px-4 pb-28 pt-6 transition-opacity duration-150 sm:px-6 md:pb-14 ${
          isHome ? 'max-w-5xl' : 'max-w-3xl'
        } ${isSwitchingVendor ? 'opacity-60' : 'opacity-100'}`}
      >
        <PageTransition key={pathname}>{children}</PageTransition>
      </main>

      <MobileBottomNav />

      <OrderInspectorDrawer
        order={inspectedOrder}
        vendor={activeVendor}
        onClose={() => setInspectedOrderId(null)}
        onAdvanceOrder={advanceOrder}
      />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <VendorStoreProvider>
        <ShellInner>{children}</ShellInner>
      </VendorStoreProvider>
    </MotionConfig>
  );
}
