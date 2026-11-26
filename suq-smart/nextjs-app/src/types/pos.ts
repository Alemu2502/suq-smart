export type Language = 'am' | 'om' | 'ti' | 'en';
export type UserRole = 'owner' | 'helper';
export type PaymentMethod = 'cash' | 'telebirr' | 'credit';
export type PaymentProvider = 'telebirr' | 'cbe' | 'mpesa';
export type SubscriptionTier = 'tiny' | 'growing' | 'large';
export type ProductUnit = 'pcs' | 'kg' | 'liter' | 'tasa';
export type ToastType = 'success' | 'error' | 'info';
export type TelegramCadence = 'instant' | 'daily' | 'weekly';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

export interface ShopProfile {
  id: string;
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  subCity: string;
  referralCode: string;
  referredBy?: string;
}

export interface PinRecord {
  hash: string;
  salt: string;
}

export interface PinLockState {
  attempts: number;
  lockUntil: number;
}

export interface Product {
  id: string;
  shopId: string;
  barcode?: string;
  nameAm: string;
  nameOm?: string;
  nameTi?: string;
  nameEn?: string;
  unit?: ProductUnit;
  buyingCost: number;
  sellingPrice: number;
  stockQty: number;
  minStockAlert: number;
  updatedAt: string;
}

export interface CreditEntry {
  id: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  total: number;
  entryType?: 'dubie' | 'bidr';
  createdAt: string;
}

export interface Customer {
  id: string;
  shopId: string;
  name: string;
  phone?: string;
  totalDebt: number;
  entries?: CreditEntry[];
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  productId?: string;
  productName: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export interface Sale {
  id: string;
  shopId: string;
  userId: string;
  customerId?: string;
  totalAmount: number;
  totalProfit: number;
  paymentMethod: PaymentMethod;
  status: 'completed' | 'voided';
  createdAt: string;
  items: SaleItem[];
}

export interface ExpenseEntry {
  id: string;
  shopId?: string;
  label: string;
  amount: number;
  createdAt: string;
}

export type OutboxTableName =
  | 'shops'
  | 'products'
  | 'customers'
  | 'sales'
  | 'expenses'
  | 'payment_verifications';

export interface OutboxEvent {
  id: string;
  tableName: OutboxTableName;
  recordId: string;
  operation: 'INSERT' | 'UPDATE';
  payloadJson: string;
  createdAt: string;
  synced: 0 | 1;
}

export interface ScannedLedgerRow {
  tempId: string;
  name: string;
  qty: number;
  buyingCost: number;
  sellingPrice: number;
  lowConfidence: boolean;
}
