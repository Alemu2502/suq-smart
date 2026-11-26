import { idbBatchWrite } from '@/db/idbStorage';
import { Customer, ExpenseEntry, Product, Sale, ShopProfile } from '@/types/pos';
import { clearPinLockState, createPinRecord } from './pinCrypto';

const DEMO_SHOP_ID = '11111111-1111-4111-8111-111111111111';

export async function seedDemoShop(): Promise<ShopProfile> {
  const now = new Date().toISOString();
  const demoShop: ShopProfile = {
    id: DEMO_SHOP_ID,
    shopName: 'ቦሌ ሚኒ ማርኬት (Bole Mini Market)',
    ownerName: 'Abebe Kebede',
    ownerPhone: '0911234567',
    subCity: 'Bole Sub-City, Addis Ababa',
    referralCode: 'BOLE-742',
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
      phone: '0912345678',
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
      phone: '0922334455',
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

  const [ownerPinRecord, helperPinRecord] = await Promise.all([
    createPinRecord('1234'),
    createPinRecord('0000'),
  ]);

  await idbBatchWrite({
    replaceStores: { products, customers, sales, expenses, outbox: [] },
    metaEntries: [
      { key: 'shop_profile', value: demoShop },
      { key: 'owner_pin_record', value: ownerPinRecord },
      { key: 'helper_pin_record', value: helperPinRecord },
    ],
  });

  await Promise.all([
    clearPinLockState('pin_unlock_lock'),
    clearPinLockState('pin_change_lock'),
  ]);

  return demoShop;
}
