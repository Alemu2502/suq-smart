'use client';

import React, { useState } from 'react';
import { Language, ScannedLedgerRow, ShopProfile, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { usePosStore } from '@/utils/usePosStore';
import { ActiveTab } from './BottomNav';
import { SellWorkspace } from './SellWorkspace';
import { CreditLedgerTab } from './CreditLedgerTab';
import { StockManagerTab } from './StockManagerTab';
import { ReportsExpensesTab } from './ReportsExpensesTab';
import { ProfileSubscriptionTab } from './ProfileSubscriptionTab';
import { AiScanReviewModal } from './AiScanReviewModal';
import { CameraScannerModal } from './CameraScannerModal';

interface PosTabRouterProps {
  lang: Language;
  shop: ShopProfile;
  role: UserRole;
  tab: ActiveTab;
  store: ReturnType<typeof usePosStore>;
  onLockScreen: () => void;
  onSignOut: () => Promise<void>;
  onNotify: (msg: string, type?: ToastType) => void;
}

export function PosTabRouter({
  lang, shop, role, tab, store, onLockScreen, onSignOut, onNotify,
}: PosTabRouterProps) {
  const [showAi, setShowAi] = useState(false);
  const [showAiCamera, setShowAiCamera] = useState(false);
  const [scannedRows, setScannedRows] = useState<ScannedLedgerRow[]>([]);

  return (
    <>
      {tab === 'sell' && (
        <SellWorkspace
          lang={lang} role={role} products={store.products} cart={store.cart}
          onAddToCart={store.addToCart} onAdjustCartQty={store.adjustCartQty}
          onSetCartQty={store.setCartQty} onClearCart={store.clearCart}
          customers={store.customers} sales={store.sales}
          onCompleteSale={store.completeSale} onAssignCreditSale={store.assignCredit}
        />
      )}
      {tab === 'credit' && (
        <CreditLedgerTab
          lang={lang} role={role} shopName={shop.shopName} customers={store.customers}
          onAddCustomer={store.addCustomer} onRecordPayment={store.recordCreditPay}
          onEditDebt={store.editDebt} onUpdatePhone={store.updateCustomerPhone}
          onRemoveEntry={store.removeCreditEntry} onDeleteCustomer={store.deleteCustomer}
          onNotify={onNotify}
        />
      )}
      {tab === 'stock' && (
        <StockManagerTab
          lang={lang} role={role} products={store.products}
          onAddProduct={store.addProduct} onUpdateProduct={store.updateProduct}
          onDeleteProduct={store.deleteProduct} onQueueToSell={store.addToCart}
          onOpenAiScanner={() => setShowAiCamera(true)}
        />
      )}
      {tab === 'reports' && (
        <ReportsExpensesTab
          lang={lang} role={role} shopName={shop.shopName}
          sales={store.sales} expenses={store.expenses}
          onAddExpense={store.addExpense} onDeleteExpense={store.deleteExpense}
          onVoidSale={store.voidSale} onNotify={onNotify}
        />
      )}
      {tab === 'profile' && (
        <ProfileSubscriptionTab
          lang={lang} shop={shop} role={role}
          onLockScreen={onLockScreen} onSignOut={onSignOut} onNotify={onNotify}
        />
      )}
      {showAiCamera && (
        <CameraScannerModal
          lang={lang}
          onRowsExtracted={(rows, usedFallback) => {
            setScannedRows(rows);
            setShowAiCamera(false);
            setShowAi(true);
            if (usedFallback) onNotify(t(lang, 'scanOfflineFallback'), 'info');
          }}
          onClose={() => setShowAiCamera(false)}
        />
      )}
      {showAi && (
        <AiScanReviewModal
          lang={lang}
          initialRows={scannedRows}
          onConfirmImport={(rows) => { store.importScannedRows(rows); setShowAi(false); }}
          onClose={() => setShowAi(false)}
        />
      )}
    </>
  );
}
