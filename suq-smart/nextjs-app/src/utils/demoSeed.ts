import { idbBatchWrite, idbGetAll } from '@/db/idbStorage';
import { Customer, DEMO_SHOP_ID, ExpenseEntry, OutboxEvent, Product, Sale, ShopProfile } from '@/types/pos';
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
    ...shop,
    shopName: 'Demo Suq — Addis Ababa',
    ownerName: 'Demo Owner',
    ownerPhone: '',
    subCity: 'Addis Ababa',
    referralCode: 'DEMO-SUQ',
    isDemo: true,
  };
  if (
    !isLegacyDemo &&
    shop.shopName === updatedShop.shopName &&
    shop.ownerName === updatedShop.ownerName &&
    shop.ownerPhone === updatedShop.ownerPhone &&
    shop.subCity === updatedShop.subCity &&
    shop.referralCode === updatedShop.referralCode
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
  const now = new Date().toISOString();
  const demoShop: ShopProfile = {
    id: DEMO_SHOP_ID,
    shopName: 'Demo Suq — Addis Ababa',
    ownerName: 'Abebe Kebede',
    ownerPhone: '',
    subCity: 'Addis Ababa',
    referralCode: 'DEMO-SUQ',
    isDemo: true,
  };

  const products: Product[] = [
    { id: '22222222-2222-4222-8222-222222222201', shopId: DEMO_SHOP_ID, nameAm: 'የምግብ ዘይት 5 ሊትር', nameEn: 'Cooking Oil 5L', unit: 'liter', buyingCost: 780, sellingPrice: 890, stockQty: 24, minStockAlert: 5, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222202', shopId: DEMO_SHOP_ID, nameAm: 'ስኳር 1 ኪሎ', nameEn: 'White Sugar 1kg', unit: 'kg', buyingCost: 92, sellingPrice: 110, stockQty: 65, minStockAlert: 15, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222203', shopId: DEMO_SHOP_ID, nameAm: 'የበቆሎ ዱቄት 5 ኪሎ', nameEn: 'Maize Flour 5kg', unit: 'kg', buyingCost: 260, sellingPrice: 310, stockQty: 18, minStockAlert: 6, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222204', shopId: DEMO_SHOP_ID, nameAm: 'ሻይ ቅጠል 100g', nameEn: 'Black Tea 100g', unit: 'pcs', buyingCost: 38, sellingPrice: 50, stockQty: 42, minStockAlert: 10, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222205', shopId: DEMO_SHOP_ID, nameAm: 'መኮሮኒ 1 ኪሎ', nameEn: 'Macaroni 1kg', unit: 'kg', buyingCost: 70, sellingPrice: 85, stockQty: 4, minStockAlert: 8, updatedAt: now },
  ];

  const customers: Customer[] = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      shopId: DEMO_SHOP_ID,
      name: 'አቶ ዳዊት ተስፋዬ (Dawit)',
      totalDebt: 1450,
      entries: [
        { id: '44444444-4444-4444-8444-444444444401', itemName: 'የምግብ ዘይት 5 ሊትር', qty: 1, unitPrice: 890, total: 890, entryType: 'dubie', createdAt: now },
        { id: '44444444-4444-4444-8444-444444444402', itemName: 'Telebirr ብድር (Urgent)', qty: 1, unitPrice: 560, total: 560, entryType: 'bidr', createdAt: now },
      ],
      updatedAt: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      shopId: DEMO_SHOP_ID,
      name: 'ወ/ሮ ሳራ መኮንን (Sara)',
      totalDebt: 620,
      entries: [
        { id: '44444444-4444-4444-8444-444444444403', itemName: 'የበቆሎ ዱቄት 5 ኪሎ', qty: 2, unitPrice: 310, total: 620, entryType: 'dubie', createdAt: now },
      ],
      updatedAt: now,
    },
  ];

  const sales: Sale[] = [
    {
      id: '55555555-5555-4555-8555-555555555501',
      shopId: DEMO_SHOP_ID,
      userId: 'owner',
      totalAmount: 1780,
      totalProfit: 220,
      paymentMethod: 'telebirr',
      status: 'completed',
      createdAt: now,
      items: [{ id: '66666666-6666-4666-8666-666666666601', productId: products[0].id, productName: 'የምግብ ዘይት 5 ሊትር', qty: 2, unitPrice: 890, unitCost: 780 }],
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      shopId: DEMO_SHOP_ID,
      userId: 'helper',
      totalAmount: 550,
      totalProfit: 90,
      paymentMethod: 'cash',
      status: 'completed',
      createdAt: now,
      items: [{ id: '66666666-6666-4666-8666-666666666602', productId: products[1].id, productName: 'ስኳር 1 ኪሎ', qty: 5, unitPrice: 110, unitCost: 92 }],
    },
  ];

  const expenses: ExpenseEntry[] = [
    { id: '77777777-7777-4777-8777-777777777701', shopId: DEMO_SHOP_ID, label: 'የመብራት እና ቆሻሻ (Utilities)', amount: 350, createdAt: now },
  ];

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
