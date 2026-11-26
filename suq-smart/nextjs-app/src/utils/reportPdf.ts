import { ExpenseEntry, Language, Sale } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { roundMoney, subMoney } from '@/utils/money';

const PDF_COPY: Record<Language, { totalSales: string; grossProfit: string; totalExp: string; netProfit: string; netLoss: string; expHeader: string; salesHeader: string; dateCol: string; itemCol: string; qtyCol: string; buyCol: string; sellCol: string; payCol: string; totalCol: string; totalRow: string; unlisted: string; printedOn: string }> = {
  am: { totalSales: 'ጠቅላላ ሽያጭ', grossProfit: 'የሽያጭ ትርፍ (ከወጪ በፊት)', totalExp: 'ጠቅላላ ወጪዎች', netProfit: 'የተጣራ ትርፍ', netLoss: 'የተጣራ ኪሳራ', expHeader: 'ዝርዝር ወጪዎች', salesHeader: 'ዝርዝር ሽያጮች', dateCol: 'ቀን (ዓ.ም)', itemCol: 'ምርት', qtyCol: 'ብዛት', buyCol: 'መግዣ', sellCol: 'መሸጫ', payCol: 'ክፍያ', totalCol: 'ድምር (ETB)', totalRow: 'ጠቅላላ ሽያጭ', unlisted: 'ፈጣን ሽያጭ', printedOn: 'የታተመበት ቀን' },
  om: { totalSales: 'Gurgurtaa Waliigalaa', grossProfit: 'Buʼaa Gurgurtaa (Baasii Dura)', totalExp: 'Baasii Waliigalaa', netProfit: 'Buʼaa Qulqulluu', netLoss: 'Kasaaraa', expHeader: 'Tarree Baasii', salesHeader: 'Tarree Gurgurtaa', dateCol: 'Guyyaa (B.A)', itemCol: 'Meeshaa', qtyCol: 'Baayʼina', buyCol: 'Bittaa', sellCol: 'Gurgurtaa', payCol: 'Kaffaltii', totalCol: 'Idaʼama (ETB)', totalRow: 'Gurgurtaa Waliigalaa', unlisted: 'Gurgurtaa Saffisaa', printedOn: 'Guyyaa Maxxansaa' },
  ti: { totalSales: 'ጠቕላላ መሸጣ', grossProfit: 'መኽሰብ መሸጣ (ቅድሚ ወጻኢ)', totalExp: 'ጠቕላላ ወጻኢታት', netProfit: 'ጽሩይ መኽሰብ', netLoss: 'ክሳራ', expHeader: 'ዝርዝር ወጻኢታት', salesHeader: 'ዝርዝር መሸጣታት', dateCol: 'ዕለት (ዓ.ም)', itemCol: 'ኣቕሓ', qtyCol: 'ብዝሒ', buyCol: 'መግዝኢ', sellCol: 'መሸጢ', payCol: 'ክፍሊት', totalCol: 'ድምር (ETB)', totalRow: 'ጠቕላላ መሸጣ', unlisted: 'ቅልጡፍ መሸጣ', printedOn: 'ዝተሓተመሉ ዕለት' },
  en: { totalSales: 'Total Sales', grossProfit: 'Sales Profit (Before Expenses)', totalExp: 'Total Expenses', netProfit: 'Final Net Profit', netLoss: 'Final Net Loss', expHeader: 'Expenses', salesHeader: 'Sold Items', dateCol: 'Date', itemCol: 'Product', qtyCol: 'Qty', buyCol: 'Buying', sellCol: 'Selling', payCol: 'Payment', totalCol: 'Total (ETB)', totalRow: 'Total Sales', unlisted: 'Quick Sale', printedOn: 'Printed On' },
};

export function printFinancialReportPdf(
  lang: Language,
  shopName: string,
  periodTitle: string,
  activeSales: Sale[],
  expenses: ExpenseEntry[],
  summary: { grossSales: number; grossProfit: number; totalExpenses: number; netBalance: number; cashSum: number; digitalSum: number; creditSum: number },
  onBlocked: () => void
) {
  const win = window.open('', '_blank', 'width=960,height=1000');
  if (!win) { onBlocked(); return; }
  const c = PDF_COPY[lang];
  const isLoss = summary.netBalance < 0;

  const summaryBox = `<div style="background:#ffffff;border:2px solid #0f172a;padding:16px;border-radius:10px;font-size:17px;line-height:1.85;color:#0f172a"><div><strong>${c.totalSales}:</strong> <strong>${summary.grossSales.toLocaleString()} ETB</strong></div><div style="color:#1e3a8a"><strong>${c.grossProfit}:</strong> <strong>${summary.grossProfit.toLocaleString()} ETB</strong></div><div style="color:#991b1b"><strong>${c.totalExp}:</strong> <strong>${summary.totalExpenses.toLocaleString()} ETB</strong></div><div style="font-size:21px;border-top:2px solid #0f172a;margin-top:6px;padding-top:6px;color:${isLoss ? '#991b1b' : '#065f46'}"><strong>${isLoss ? c.netLoss : c.netProfit}: ${Math.abs(summary.netBalance).toLocaleString()} ETB</strong></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;padding-top:10px;border-top:1.5px solid #94a3b8;font-size:15px"><div><strong>${t(lang, 'cash')}:</strong> <strong>${summary.cashSum.toLocaleString()} ETB</strong></div><div style="color:#1e3a8a"><strong>${t(lang, 'telebirrBank')}:</strong> <strong>${summary.digitalSum.toLocaleString()} ETB</strong></div><div style="color:#92400e"><strong>${t(lang, 'creditEda')}:</strong> <strong>${summary.creditSum.toLocaleString()} ETB</strong></div></div></div>`;

  const expRows = expenses.map((e) => `<tr><td style="padding:9px;border:1px solid #94a3b8;font-weight:600">${e.label}</td><td style="padding:9px;border:1px solid #94a3b8">${formatEtDate(e.createdAt, lang)}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;color:#991b1b;font-weight:700">${e.amount.toLocaleString()} ETB</td></tr>`).join('');

  const saleRows = activeSales.map((s) => {
    const first = Array.isArray(s.items) ? s.items.at(0) : undefined;
    const itemName = first ? formatDisplayName(first.productName, lang) : c.unlisted;
    const qtyNum = first ? first.qty : 1;
    const buyUnit = first ? first.unitCost : Math.max(0, roundMoney(subMoney(s.totalAmount, s.totalProfit) / qtyNum));
    const sellUnit = first ? first.unitPrice : s.totalAmount;
    const payLabel = s.paymentMethod === 'cash' ? t(lang, 'cash') : s.paymentMethod === 'telebirr' ? t(lang, 'telebirrBank') : t(lang, 'creditEda');
    return `<tr><td style="padding:9px;border:1px solid #94a3b8">${formatEtDate(s.createdAt, lang, true)}</td><td style="padding:9px;border:1px solid #94a3b8;font-weight:700">${itemName}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:center;font-weight:700">${qtyNum}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:600">${buyUnit.toLocaleString()}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:600">${sellUnit.toLocaleString()}</td><td style="padding:9px;border:1px solid #94a3b8;font-weight:600">${payLabel}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:700">${s.totalAmount.toLocaleString()}</td></tr>`;
  }).join('');

  win.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${periodTitle}</title></head><body style="font-family:system-ui,sans-serif;padding:26px;color:#0f172a;font-size:15px;-webkit-print-color-adjust:exact;print-color-adjust:exact"><h1 style="font-size:23px;margin-bottom:4px">${formatDisplayName(shopName, lang)} — ${periodTitle}</h1><p style="color:#1e293b;font-weight:600;font-size:14px;margin-top:0">${c.printedOn}: ${formatEtDate(new Date(), lang)}</p>${summaryBox}${expenses.length ? `<h2 style="font-size:18px;margin-top:20px">${c.expHeader}</h2><table style="width:100%;border-collapse:collapse;font-size:15px"><tbody>${expRows}</tbody></table>` : ''}<h2 style="font-size:18px;margin-top:20px">${c.salesHeader}</h2><table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr style="background:#e2e8f0"><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${c.dateCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${c.itemCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:center">${c.qtyCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${c.buyCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${c.sellCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${c.payCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${c.totalCol}</th></tr></thead><tbody>${saleRows}<tr style="background:#d1fae5;font-weight:700;font-size:16px"><td colspan="6" style="padding:10px;border:1px solid #94a3b8">${c.totalRow}</td><td style="padding:10px;border:1px solid #94a3b8;text-align:right;color:#065f46">${summary.grossSales.toLocaleString()} ETB</td></tr></tbody></table><script>window.onload=function(){window.print();}</script></body></html>`
  );
  win.document.close();
}
