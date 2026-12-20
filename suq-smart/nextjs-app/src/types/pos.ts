export type Language = 'am' | 'om' | 'ti' | 'en';
export type UserRole = 'owner' | 'helper';
export type PaymentMethod = 'cash' | 'telebirr' | 'credit';
export type PaymentProvider = 'telebirr' | 'cbe' | 'mpesa';
export type SubscriptionTier = 'starter' | 'pro';
export type ProductUnit = 'pcs' | 'kg' | 'liter' | 'tasa';
export type ToastType = 'success' | 'error' | 'info';
export type OutboxTableName = 'shops' | 'products' | 'customers' | 'sales' | 'expenses' | 'payment_verifications';
export const DEMO_SHOP_ID = '11111111-1111-4111-8111-111111111111';

export interface ShopProfile {
  id: string;
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  subCity: string;
  isVerified?: boolean;
  telegramLinked?: boolean;
  isDemo?: boolean;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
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
  entryType?: 'dubie' | 'bidr' | 'adjustment';
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  shopId: string;
  label: string;
  amount: number;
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

export interface OutboxEvent {
  id: string;
  tableName: OutboxTableName;
  recordId: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  payloadJson: string;
  createdAt: string;
  synced: 0 | 1;
}

export interface ScannedLedgerRow {
  tempId: string;
  name: string;
  qty: number;
  buyingCost: number | null;
  sellingPrice: number;
  lowConfidence: boolean;
}
