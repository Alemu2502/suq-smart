import { idbBatchWrite, idbGetAll } from '@/db/idbStorage';
import { Customer, DEMO_SHOP_ID, ExpenseEntry, OutboxEvent, Product, Sale, ShopProfile } from '@/types/pos';
import { buildDemoFixtures } from './demoFixtures';
import { clearPinLockState, createPinRecord, getPinLockKey, getPinRecordKey } from './pinCrypto';

export function isDemoShop(shop: ShopProfile | null | undefined): boolean {
  return shop?.isDemo === true || shop?.id === DEMO_SHOP_ID;
}

export async function migrateLegacyDemoShop(shop: ShopProfile): Promise<ShopProfile> {
  if (shop.id !== DEMO_SHOP_ID) return shop;
  const isLegacyDemo = !shop.isDemo;
  const pinRecords = isLegacyDemo
    ? await Promise.all([createPinRecord('1234'), createPinRecord('0000')])
    : null;
  const updatedShop: ShopProfile = {
    id: DEMO_SHOP_ID,
    shopName: 'Demo Suq — Addis Ababa',
    ownerName: 'Abebe Kebede',
    ownerPhone: '',
    subCity: 'Addis Ababa',
    isDemo: true,
    isVerified: true,
    telegramLinked: false,
  };
  if (
    !isLegacyDemo &&
    shop.shopName === updatedShop.shopName &&
    shop.ownerName === updatedShop.ownerName &&
    shop.subCity === updatedShop.subCity
  ) return shop;

  const metaEntries = [
    { key: 'shop_profile', value: updatedShop },
    ...(pinRecords ? [
      { key: getPinRecordKey(DEMO_SHOP_ID, 'owner'), value: pinRecords[0] },
      { key: getPinRecordKey(DEMO_SHOP_ID, 'helper'), value: pinRecords[1] },
    ] : []),
  ];
  await Promise.all([
    idbBatchWrite({ metaEntries }),
    ...(isLegacyDemo ? [
      clearPinLockState(getPinLockKey(DEMO_SHOP_ID, 'unlock')),
      clearPinLockState(getPinLockKey(DEMO_SHOP_ID, 'change')),
    ] : []),
  ]);
  return updatedShop;
}

export async function seedDemoShop(): Promise<ShopProfile> {
  const { demoShop, products, customers, sales, expenses } = buildDemoFixtures();
  const [storedProducts, storedCustomers, storedSales, storedExpenses, outbox] = await Promise.all([
    idbGetAll<Product>('products'),
    idbGetAll<Customer>('customers'),
    idbGetAll<Sale>('sales'),
    idbGetAll<ExpenseEntry>('expenses'),
    idbGetAll<OutboxEvent>('outbox'),
  ]);
  const [ownerPinRecord, helperPinRecord] = await Promise.all([
    createPinRecord('1234'),
    createPinRecord('0000'),
  ]);
  const retainedOutbox = outbox.filter((event) => {
    if (event.recordId === DEMO_SHOP_ID) return false;
    try {
      const payload = JSON.parse(event.payloadJson) as { shopId?: unknown; id?: unknown };
      return payload.shopId !== DEMO_SHOP_ID && payload.id !== DEMO_SHOP_ID;
    } catch {
      return true;
    }
  });

  await idbBatchWrite({
    replaceStores: {
      products: [...storedProducts.filter((item) => item.shopId !== DEMO_SHOP_ID), ...products],
      customers: [...storedCustomers.filter((item) => item.shopId !== DEMO_SHOP_ID), ...customers],
      sales: [...storedSales.filter((item) => item.shopId !== DEMO_SHOP_ID), ...sales],
      expenses: [...storedExpenses.filter((item) => item.shopId !== DEMO_SHOP_ID), ...expenses],
      outbox: retainedOutbox,
    },
    metaEntries: [
      { key: 'shop_profile', value: demoShop },
      { key: getPinRecordKey(DEMO_SHOP_ID, 'owner'), value: ownerPinRecord },
      { key: getPinRecordKey(DEMO_SHOP_ID, 'helper'), value: helperPinRecord },
      { key: 'active_session_role', value: 'owner' },
    ],
  });

  await Promise.all([
    clearPinLockState(getPinLockKey(DEMO_SHOP_ID, 'unlock')),
    clearPinLockState(getPinLockKey(DEMO_SHOP_ID, 'change')),
  ]);

  return demoShop;
}
