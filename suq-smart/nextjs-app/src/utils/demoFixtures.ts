import { Customer, DEMO_SHOP_ID, ExpenseEntry, Product, Sale, ShopProfile } from '@/types/pos';

export function buildDemoFixtures() {
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const twoHoursAgo = new Date(nowDate.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const fourHoursAgo = new Date(nowDate.getTime() - 4 * 60 * 60 * 1000).toISOString();
  const yesterday = new Date(nowDate.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const demoShop: ShopProfile = {
    id: DEMO_SHOP_ID,
    shopName: 'Demo Suq — Addis Ababa',
    ownerName: 'Abebe Kebede',
    ownerPhone: '',
    subCity: 'Merkato, Addis Ababa',
    isDemo: true,
    isVerified: true,
    telegramLinked: false,
  };

  const products: Product[] = [
    { id: '22222222-2222-4222-8222-222222222201', shopId: DEMO_SHOP_ID, nameAm: 'የምግብ ዘይት 5 ሊትር', nameEn: 'Cooking Oil 5L', unit: 'liter', buyingCost: 780, sellingPrice: 890, stockQty: 24, minStockAlert: 5, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222202', shopId: DEMO_SHOP_ID, nameAm: 'ስኳር 1 ኪሎ', nameEn: 'White Sugar 1kg', unit: 'kg', buyingCost: 92, sellingPrice: 110, stockQty: 65, minStockAlert: 15, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222203', shopId: DEMO_SHOP_ID, nameAm: 'ቀይ ጤፍ 5 ኪሎ', nameEn: 'Red Teff 5kg', unit: 'kg', buyingCost: 560, sellingPrice: 640, stockQty: 18, minStockAlert: 6, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222204', shopId: DEMO_SHOP_ID, nameAm: 'ምስር 1 ኪሎ', nameEn: 'Red Lentils 1kg', unit: 'kg', buyingCost: 165, sellingPrice: 200, stockQty: 30, minStockAlert: 8, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222205', shopId: DEMO_SHOP_ID, nameAm: 'መኮሮኒ 1 ኪሎ', nameEn: 'Macaroni 1kg', unit: 'kg', buyingCost: 70, sellingPrice: 85, stockQty: 4, minStockAlert: 8, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222206', shopId: DEMO_SHOP_ID, nameAm: 'ሻይ ቅጠል 100g', nameEn: 'Black Tea 100g', unit: 'pcs', buyingCost: 38, sellingPrice: 50, stockQty: 42, minStockAlert: 10, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222207', shopId: DEMO_SHOP_ID, nameAm: 'ሳሙና 250g', nameEn: 'Laundry Soap 250g', unit: 'pcs', buyingCost: 45, sellingPrice: 60, stockQty: 3, minStockAlert: 10, updatedAt: now },
    { id: '22222222-2222-4222-8222-222222222208', shopId: DEMO_SHOP_ID, nameAm: 'የታሸገ ውሃ 1 ሊትር', nameEn: 'Bottled Water 1L', unit: 'pcs', buyingCost: 22, sellingPrice: 30, stockQty: 48, minStockAlert: 12, updatedAt: now },
  ];

  const customers: Customer[] = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      shopId: DEMO_SHOP_ID,
      name: 'አቶ ዳዊት ተስፋዬ (Dawit)',
      phone: '0911223344',
      totalDebt: 1450,
      entries: [
        { id: '44444444-4444-4444-8444-444444444401', itemName: 'የምግብ ዘይት 5 ሊትር', qty: 1, unitPrice: 890, total: 890, entryType: 'dubie', createdAt: twoHoursAgo },
        { id: '44444444-4444-4444-8444-444444444402', itemName: 'Telebirr Loan (ብድር)', qty: 1, unitPrice: 560, total: 560, entryType: 'bidr', createdAt: yesterday },
      ],
      updatedAt: twoHoursAgo,
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      shopId: DEMO_SHOP_ID,
      name: 'ወ/ሮ ሳራ መኮንን (Sara)',
      phone: '0922334455',
      totalDebt: 840,
      entries: [
        { id: '44444444-4444-4444-8444-444444444403', itemName: 'ቀይ ጤፍ 5 ኪሎ', qty: 2, unitPrice: 640, total: 1280, entryType: 'dubie', createdAt: yesterday },
        { id: '44444444-4444-4444-8444-444444444404', itemName: 'Partial Payment Paid', qty: 1, unitPrice: -440, total: -440, entryType: 'dubie', createdAt: fourHoursAgo },
      ],
      updatedAt: fourHoursAgo,
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      shopId: DEMO_SHOP_ID,
      name: 'አቶ በቀለ አለሙ (Bekele)',
      phone: '0711889900',
      totalDebt: 400,
      entries: [
        { id: '44444444-4444-4444-8444-444444444405', itemName: 'Cash Loan (Transport)', qty: 1, unitPrice: 400, total: 400, entryType: 'bidr', createdAt: fourHoursAgo },
      ],
      updatedAt: fourHoursAgo,
    },
  ];

  const sales: Sale[] = [
    { id: '55555555-5555-4555-8555-555555555501', shopId: DEMO_SHOP_ID, userId: 'owner', totalAmount: 1780, totalProfit: 220, paymentMethod: 'telebirr', status: 'completed', createdAt: now, items: [{ id: '66666666-6666-4666-8666-666666666601', productId: products[0].id, productName: 'የምግብ ዘይት 5 ሊትር', qty: 2, unitPrice: 890, unitCost: 780 }] },
    { id: '55555555-5555-4555-8555-555555555502', shopId: DEMO_SHOP_ID, userId: 'helper', totalAmount: 550, totalProfit: 90, paymentMethod: 'cash', status: 'completed', createdAt: twoHoursAgo, items: [{ id: '66666666-6666-4666-8666-666666666602', productId: products[1].id, productName: 'ስኳር 1 ኪሎ', qty: 5, unitPrice: 110, unitCost: 92 }] },
    { id: '55555555-5555-4555-8555-555555555503', shopId: DEMO_SHOP_ID, userId: 'owner', customerId: customers[0].id, totalAmount: 890, totalProfit: 110, paymentMethod: 'credit', status: 'completed', createdAt: twoHoursAgo, items: [{ id: '66666666-6666-4666-8666-666666666603', productId: products[0].id, productName: 'የምግብ ዘይት 5 ሊትር', qty: 1, unitPrice: 890, unitCost: 780 }] },
    { id: '55555555-5555-4555-8555-555555555504', shopId: DEMO_SHOP_ID, userId: 'helper', totalAmount: 600, totalProfit: 105, paymentMethod: 'cash', status: 'completed', createdAt: fourHoursAgo, items: [{ id: '66666666-6666-4666-8666-666666666604', productId: products[3].id, productName: 'ምስር 1 ኪሎ', qty: 3, unitPrice: 200, unitCost: 165 }] },
    { id: '55555555-5555-4555-8555-555555555505', shopId: DEMO_SHOP_ID, userId: 'owner', totalAmount: 1280, totalProfit: 160, paymentMethod: 'telebirr', status: 'completed', createdAt: yesterday, items: [{ id: '66666666-6666-4666-8666-666666666605', productId: products[2].id, productName: 'ቀይ ጤፍ 5 ኪሎ', qty: 2, unitPrice: 640, unitCost: 560 }] },
  ];

  const expenses: ExpenseEntry[] = [
    { id: '77777777-7777-4777-8777-777777777701', shopId: DEMO_SHOP_ID, label: 'የመብራት እና ውሃ (Utilities)', amount: 220, createdAt: twoHoursAgo },
    { id: '77777777-7777-4777-8777-777777777702', shopId: DEMO_SHOP_ID, label: 'የዕቃ ትራንስፖርት (Transport)', amount: 140, createdAt: fourHoursAgo },
    { id: '77777777-7777-4777-8777-777777777703', shopId: DEMO_SHOP_ID, label: 'የላስቲክ ከረጢት (Packaging)', amount: 95, createdAt: yesterday },
  ];

  return { demoShop, products, customers, sales, expenses };
}
