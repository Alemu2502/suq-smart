'use client';

import React, { useState, useEffect } from 'react';
import { Language, ScannedLedgerRow, SubscriptionTier, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { usePosStore } from '@/utils/usePosStore';
import { ShopProfile } from '@/components/pos/ShopRegisterForm';
import { AuthGate } from '@/components/pos/AuthGate';
import { PosWorkspace } from '@/components/pos/PosWorkspace';
import { SellWorkspace } from '@/components/pos/SellWorkspace';
import { CreditLedgerTab } from '@/components/pos/CreditLedgerTab';
import { StockManagerTab } from '@/components/pos/StockManagerTab';
import { ReportsExpensesTab } from '@/components/pos/ReportsExpensesTab';
import { ProfileSubscriptionTab } from '@/components/pos/ProfileSubscriptionTab';
import { AiScanReviewModal } from '@/components/pos/AiScanReviewModal';
import { ActiveTab } from '@/components/pos/BottomNav';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { hashPin } from '@/utils/pinCrypto';
import { seedDemoShop } from '@/utils/demoSeed';

const DEMO_SCAN: ScannedLedgerRow[] = [
  { tempId: '1', name: 'መኮሮኒ 1 ኪሎ', qty: 20, buyingCost: 68, sellingPrice: 85, lowConfidence: false },
  { tempId: '2', name: 'ሳሙና 250g', qty: 30, buyingCost: 42, sellingPrice: 55, lowConfidence: true },
];

export default function SuqSmartApp() {
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<Language>('am');
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [tab, setTab] = useState<ActiveTab>('sell');
  const [tier, setTier] = useState<SubscriptionTier>('growing');
  const [toast, setToast] = useState<string | null>(null);
  const [showAi, setShowAi] = useState(false);

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2200); };
  const store = usePosStore(lang, role, notify);

  useEffect(() => {
    idbGetMeta<ShopProfile>('shop_profile')
      .then((saved) => setShop(saved))
      .finally(() => setHydrated(true));
  }, []);

  const handleRegister = async (newShop: ShopProfile, ownerPin: string) => {
    const [ownerHash, helperHash] = await Promise.all([
      hashPin(ownerPin, newShop.referralCode),
      hashPin('0000', newShop.referralCode),
    ]);
    await Promise.all([
      idbSetMeta('shop_profile', newShop),
      idbSetMeta('owner_pin_hash', ownerHash),
      idbSetMeta('helper_pin_hash', helperHash),
    ]);
    setShop(newShop);
    setRole('owner');
    notify(t(lang, 'savedSuccess'));
  };

  const handleLaunchDemo = async () => {
    const demoShop = await seedDemoShop();
    await store.reloadFromIdb();
    setShop(demoShop);
    setRole('owner');
    notify('Demo Shop Loaded (Owner PIN: 1234)');
  };

  if (!hydrated) return null;
  if (!shop || !role) {
    return (
      <AuthGate
        lang={lang}
        onChangeLang={setLang}
        shop={shop}
        onRegister={handleRegister}
        onLaunchDemo={handleLaunchDemo}
        onUnlock={setRole}
      />
    );
  }

  return (
    <PosWorkspace lang={lang} onChangeLang={setLang} shopName={shop.shopName} unsynced={store.unsynced} toast={toast} tab={tab} basketCount={store.cart.length} onSelectTab={setTab}>
      {tab === 'sell' && <SellWorkspace lang={lang} role={role} products={store.products} cart={store.cart} onAddToCart={store.addToCart} onAdjustCartQty={store.adjustCartQty} onSetCartQty={store.setCartQty} onClearCart={store.clearCart} customers={store.customers} sales={store.sales} onCompleteSale={store.completeSale} onAssignCredit={store.assignCredit} />}
      {tab === 'credit' && <CreditLedgerTab lang={lang} role={role} shopName={shop.shopName} customers={store.customers} onAddCustomer={store.addCustomer} onRecordPayment={store.recordCreditPay} onEditDebt={store.editDebt} onUpdatePhone={store.updateCustomerPhone} onRemoveEntry={store.removeCreditEntry} onDeleteCustomer={store.deleteCustomer} onNotify={notify} />}
      {tab === 'stock' && <StockManagerTab lang={lang} role={role} products={store.products} onAddProduct={store.addProduct} onUpdateProduct={store.updateProduct} onDeleteProduct={store.deleteProduct} onQueueToSell={store.addToCart} onOpenAiScanner={() => setShowAi(true)} />}
      {tab === 'reports' && <ReportsExpensesTab lang={lang} role={role} shopName={shop.shopName} sales={store.sales} expenses={store.expenses} onAddExpense={store.addExpense} onDeleteExpense={store.deleteExpense} onVoidSale={store.voidSale} onNotify={notify} />}
      {tab === 'profile' && <ProfileSubscriptionTab lang={lang} shop={shop} role={role} activeTier={tier} onSelectTier={setTier} onLockScreen={() => setRole(null)} onNotify={notify} />}
      {showAi && <AiScanReviewModal lang={lang} initialRows={DEMO_SCAN} onConfirmImport={(rows) => { store.importScannedRows(rows); setShowAi(false); }} onClose={() => setShowAi(false)} />}
    </PosWorkspace>
  );
}
