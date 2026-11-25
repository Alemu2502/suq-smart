import { Customer, Product, Sale } from '@/types/pos';
import { ShopProfile } from '@/components/pos/ShopRegisterForm';
import { idbReplaceAll, idbSetMeta } from '@/db/idbStorage';
import { hashPin } from './pinCrypto';

export async function seedDemoShop(): Promise<ShopProfile> {
  const now = new Date().toISOString();
  const demoShop: ShopProfile = {
    shopName: 'ቦሌ ሚኒ ማርኬት (Bole Mini Market)',
    ownerName: 'Abebe Kebede',
    ownerPhone: '0911234567',
    subCity: 'Bole Sub-City, Addis Ababa',
    referralCode: 'BOLE-742',
  };

  const products: Product[] = [
    { id: 'p-1', shopId: 's1', nameAm: 'የምግብ ዘይት 5 ሊትር', nameEn: 'Cooking Oil 5L', unit: 'liter', buyingCost: 780, sellingPrice: 890, stockQty: 24, minStockAlert: 5, updatedAt: now },
    { id: 'p-2', shopId: 's1', nameAm: 'ስኳር 1 ኪሎ', nameEn: 'White Sugar 1kg', unit: 'kg', buyingCost: 92, sellingPrice: 110, stockQty: 65, minStockAlert: 15, updatedAt: now },
    { id: 'p-3', shopId: 's1', nameAm: 'የበቆሎ ዱቄት 5 ኪሎ', nameEn: 'Maize Flour 5kg', unit: 'kg', buyingCost: 260, sellingPrice: 310, stockQty: 18, minStockAlert: 6, updatedAt: now },
    { id: 'p-4', shopId: 's1', nameAm: 'ሻይ ቅጠል 100g', nameEn: 'Black Tea 100g', unit: 'pcs', buyingCost: 38, sellingPrice: 50, stockQty: 42, minStockAlert: 10, updatedAt: now },
    { id: 'p-5', shopId: 's1', nameAm: 'መኮሮኒ 1 ኪሎ', nameEn: 'Macaroni 1kg', unit: 'kg', buyingCost: 70, sellingPrice: 85, stockQty: 4, minStockAlert: 8, updatedAt: now },
  ];

  const customers: Customer[] = [
    {
      id: 'c-1',
      shopId: 's1',
      name: 'አቶ ዳዊት ተስፋዬ (Dawit)',
      phone: '0912345678',
      totalDebt: 1450,
      entries: [
        { id: 'e-1', itemName: 'የምግብ ዘይት 5 ሊትር', qty: 1, unitPrice: 890, total: 890, entryType: 'dubie', createdAt: now },
        { id: 'e-2', itemName: 'Telebirr ብድር (Urgent)', qty: 1, unitPrice: 560, total: 560, entryType: 'bidr', createdAt: now },
      ],
      updatedAt: now,
    },
    {
      id: 'c-2',
      shopId: 's1',
      name: 'ወ/ሮ ሳራ መኮንን (Sara)',
      phone: '0922334455',
      totalDebt: 620,
      entries: [
        { id: 'e-3', itemName: 'የበቆሎ ዱቄት 5 ኪሎ', qty: 2, unitPrice: 310, total: 620, entryType: 'dubie', createdAt: now },
      ],
      updatedAt: now,
    },
  ];

  const sales: Sale[] = [
    {
      id: 'sale-1',
      shopId: 's1',
      userId: 'owner',
      totalAmount: 1780,
      totalProfit: 220,
      paymentMethod: 'telebirr',
      status: 'completed',
      createdAt: now,
      items: [{ id: 'si-1', productId: 'p-1', productName: 'የምግብ ዘይት 5 ሊትር', qty: 2, unitPrice: 890, unitCost: 780 }],
    },
    {
      id: 'sale-2',
      shopId: 's1',
      userId: 'helper',
      totalAmount: 550,
      totalProfit: 90,
      paymentMethod: 'cash',
      status: 'completed',
      createdAt: now,
      items: [{ id: 'si-2', productId: 'p-2', productName: 'ስኳር 1 ኪሎ', qty: 5, unitPrice: 110, unitCost: 92 }],
    },
  ];

  const [ownerHash, helperHash] = await Promise.all([
    hashPin('1234', demoShop.referralCode),
    hashPin('0000', demoShop.referralCode),
  ]);

  await Promise.all([
    idbSetMeta('shop_profile', demoShop),
    idbSetMeta('owner_pin_hash', ownerHash),
    idbSetMeta('helper_pin_hash', helperHash),
    idbReplaceAll('products', products),
    idbReplaceAll('customers', customers),
    idbReplaceAll('sales', sales),
    idbReplaceAll('expenses', [{ id: 'exp-1', label: 'የመብራት እና ቆሻሻ (Utilities)', amount: 350, createdAt: now }]),
    idbReplaceAll('outbox', []),
  ]);

  return demoShop;
}
