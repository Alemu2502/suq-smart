import type { PoolClient } from '@neondatabase/serverless';

export async function fetchShopSnapshot(client: PoolClient, shopId: string, includeProfit = true) {
  const [productsRes, customersRes, salesRes, expensesRes] = await Promise.all([
    client.query<{
      id: string;
      shop_id: string;
      barcode: string | null;
      name_am: string;
      name_en: string | null;
      unit: 'pcs' | 'kg' | 'liter' | 'tasa';
      buying_cost: string;
      selling_price: string;
      stock_qty: string;
      min_stock_alert: number;
      updated_at: string;
    }>(
      `SELECT id::text, shop_id::text, barcode, name_am, name_en, unit,
              buying_cost::text, selling_price::text, stock_qty::text, min_stock_alert, updated_at::text
       FROM products WHERE shop_id = $1::uuid ORDER BY updated_at DESC`,
      [shopId]
    ),
    client.query<{
      id: string;
      shop_id: string;
      name: string;
      phone: string | null;
      total_debt: string;
      entries_json: unknown;
      updated_at: string;
    }>(
      `SELECT id::text, shop_id::text, name, phone, total_debt::text, entries_json, updated_at::text
       FROM customers WHERE shop_id = $1::uuid ORDER BY updated_at DESC`,
      [shopId]
    ),
    client.query<{
      id: string;
      shop_id: string;
      user_id: string;
      customer_id: string | null;
      total_amount: string;
      total_profit: string;
      payment_method: 'cash' | 'telebirr' | 'credit';
      status: 'completed' | 'voided';
      items_json: unknown;
      created_at: string;
    }>(
      `SELECT id::text, shop_id::text, user_id, customer_id::text,
              total_amount::text, total_profit::text, payment_method, status, items_json, created_at::text
       FROM sales WHERE shop_id = $1::uuid ORDER BY created_at DESC LIMIT 500`,
      [shopId]
    ),
    client.query<{
      id: string;
      shop_id: string;
      label: string;
      amount: string;
      created_at: string;
    }>(
      `SELECT id::text, shop_id::text, label, amount::text, created_at::text
       FROM expenses WHERE shop_id = $1::uuid ORDER BY created_at DESC LIMIT 500`,
      [shopId]
    ),
  ]);

  return {
    products: productsRes.rows.map((row) => ({
      id: row.id,
      shopId: row.shop_id,
      ...(row.barcode ? { barcode: row.barcode } : {}),
      nameAm: row.name_am,
      ...(row.name_en ? { nameEn: row.name_en } : {}),
      unit: row.unit,
      buyingCost: includeProfit ? Number(row.buying_cost) : 0,
      sellingPrice: Number(row.selling_price),
      stockQty: Number(row.stock_qty),
      minStockAlert: row.min_stock_alert,
      updatedAt: row.updated_at,
    })),
    customers: customersRes.rows.map((row) => ({
      id: row.id,
      shopId: row.shop_id,
      name: row.name,
      ...(row.phone ? { phone: row.phone } : {}),
      totalDebt: Number(row.total_debt),
      entries: Array.isArray(row.entries_json) ? row.entries_json : [],
      updatedAt: row.updated_at,
    })),
    sales: salesRes.rows.map((row) => ({
      id: row.id,
      shopId: row.shop_id,
      userId: row.user_id,
      ...(row.customer_id ? { customerId: row.customer_id } : {}),
      totalAmount: Number(row.total_amount),
      totalProfit: includeProfit ? Number(row.total_profit) : 0,
      paymentMethod: row.payment_method,
      status: row.status,
      items: Array.isArray(row.items_json)
        ? row.items_json.map((item) => {
            if (!includeProfit && item && typeof item === 'object') {
              return { ...(item as Record<string, unknown>), unitCost: 0 };
            }
            return item;
          })
        : [],
      createdAt: row.created_at,
    })),
    expenses: expensesRes.rows.map((row) => ({
      id: row.id,
      shopId: row.shop_id,
      label: row.label,
      amount: Number(row.amount),
      createdAt: row.created_at,
    })),
  };
}
