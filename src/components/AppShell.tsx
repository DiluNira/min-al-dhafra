'use client';

import { useVendorStore, VendorStoreProvider } from '@/context/VendorStoreContext';
import { CinematicLoader } from './CinematicLoader';
import { DashboardHeader } from './DashboardHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { OrderInspectorDrawer } from './OrderInspectorDrawer';

function ShellInner({ children }: { children: React.ReactNode }) {
  const {
    activeVendor,
    inspectedOrder,
    setInspectedOrderId,
    advanceOrder,
    isSwitchingVendor,
  } = useVendorStore();

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-[var(--ink-primary)]">
      <CinematicLoader />
      <DashboardHeader />

      <main
        className={`mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-6 transition-opacity duration-150 sm:px-6 md:pb-14 ${
          isSwitchingVendor ? 'opacity-60' : 'opacity-100'
        }`}
      >
        {children}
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
    <VendorStoreProvider>
      <ShellInner>{children}</ShellInner>
    </VendorStoreProvider>
  );
}
