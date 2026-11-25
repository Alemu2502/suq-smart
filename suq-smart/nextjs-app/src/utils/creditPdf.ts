import { Customer, Language } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { calcCustomerSplit } from '@/utils/phoneEt';

export { sanitizeEtPhone, isValidEtPhone, toIntlPhone, buildReminderText, calcCustomerSplit } from '@/utils/phoneEt';
export type PdfScope = 'all' | 'dubie' | 'bidr';

const COLS: Record<Language, { customer: string; phone: string; dateCol: string; itemDubie: string; itemBidr: string; qty: string; price: string; total: string; takenSum: string; paidSum: string; remDubie: string; remBidr: string; secDubie: string; secBidr: string; grandAll: string }> = {
  am: { customer: 'ደንበኛ', phone: 'ስልክ', dateCol: 'ቀን (ዓ.ም)', itemDubie: 'የተወሰደ ዕቃ', itemBidr: 'የተወሰደ ብድር', qty: 'ብዛት', price: 'የአንዱ ዋጋ', total: 'ድምር (ETB)', takenSum: 'ጠቅላላ የተወሰደ', paidSum: 'የተከፈለ ብር', remDubie: 'ቀሪ የሚፈለግ ዱቤ', remBidr: 'ቀሪ የሚፈለግ ብድር', secDubie: 'የሚፈለግ ዱቤ', secBidr: 'የሚፈለግ ብድር', grandAll: 'ጠቅላላ የሚፈለግ (ዱቤ + ብድር)' },
  om: { customer: 'Maamila', phone: 'Bilbila', dateCol: 'Guyyaa (B.A)', itemDubie: 'Meeshaa Fudhatame', itemBidr: 'Liqii Maallaqaa', qty: 'Baayʼina', price: 'Gatii Tokkoo', total: 'Idaʼama (ETB)', takenSum: 'Idaʼama Fudhatame', paidSum: 'Maallaqa Kaffalame', remDubie: 'Liqii Meeshaa Hafe', remBidr: 'Liqii Maallaqaa Hafe', secDubie: 'Liqii Meeshaa', secBidr: 'Liqii Maallaqaa', grandAll: 'Idaʼama Liqii (Meeshaa + Maallaqa)' },
  ti: { customer: 'ዓሚል', phone: 'ስልኪ', dateCol: 'ዕለት (ዓ.ም)', itemDubie: 'ዝተወስደ ኣቕሓ', itemBidr: 'ዝተወስደ ልቃሕ', qty: 'ብዝሒ', price: 'ዋጋ ሓደ', total: 'ድምር (ETB)', takenSum: 'ጠቕላላ ዝተወስደ', paidSum: 'ዝተኸፍለ ብር', remDubie: 'ዝተረፈ ልቃሕ ኣቕሓ', remBidr: 'ዝተረፈ ልቃሕ ገንዘብ', secDubie: 'ልቃሕ ኣቕሓ', secBidr: 'ልቃሕ ገንዘብ', grandAll: 'ጠቕላላ ዝድለ (ልቃሕ ኣቕሓ + ገንዘብ)' },
  en: { customer: 'Customer', phone: 'Phone', dateCol: 'Date', itemDubie: 'Item Taken', itemBidr: 'Loan Taken', qty: 'Qty', price: 'Unit Price', total: 'Total (ETB)', takenSum: 'Total Taken', paidSum: 'Amount Paid', remDubie: 'Remaining Dubie', remBidr: 'Remaining Bidr', secDubie: 'Goods Credit (Dubie)', secBidr: 'Loans (Bidr)', grandAll: 'Total Owed (Credit + Loan)' },
};

function renderTypedGroup(lang: Language, list: Customer[], kind: 'dubie' | 'bidr', numbered: boolean) {
  const cols = COLS[lang];
  const isBidr = kind === 'bidr';
  const span = isBidr ? 2 : 4;
  const remTitle = isBidr ? cols.remBidr : cols.remDubie;
  let groupRemTotal = 0;
  let idx = 0;

  const tables = list.map((c) => {
    const split = calcCustomerSplit(c);
    const gross = isBidr ? split.grossBidr : split.grossDubie;
    const paid = isBidr ? split.paidBidr : split.paidDubie;
    const rem = isBidr ? split.remBidr : split.remDubie;
    if (rem <= 0) return '';

    const entries = (c.entries ?? []).filter((e) => e.total > 0 && (e.entryType ?? 'dubie') === kind);
    idx += 1;
    groupRemTotal += rem;

    const header = `<div style="margin-top:14px;padding:9px 10px;background:${isBidr ? '#e0f2fe' : '#fef3c7'};border:1px solid #94a3b8;font-size:16px;color:#0f172a"><strong>${numbered ? `${idx}. ` : ''}${cols.customer}:</strong> ${formatDisplayName(c.name, lang)} · <strong>${cols.phone}:</strong> ${c.phone || '—'}</div>`;
    if (entries.length === 0) return `${header}<div style="padding:9px 10px;border:1px solid #94a3b8;font-weight:700;text-align:right;color:#92400e">${remTitle}: ${rem.toLocaleString()} ETB</div>`;

    const thead = isBidr
      ? `<tr style="background:#e2e8f0"><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${cols.dateCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${cols.itemBidr}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${cols.total}</th></tr>`
      : `<tr style="background:#e2e8f0"><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${cols.dateCol}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:left">${cols.itemDubie}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:center">${cols.qty}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${cols.price}</th><th style="padding:9px;border:1px solid #94a3b8;text-align:right">${cols.total}</th></tr>`;

    const rows = entries.map((e) => isBidr
      ? `<tr><td style="padding:9px;border:1px solid #94a3b8">${formatEtDate(e.createdAt, lang)}</td><td style="padding:9px;border:1px solid #94a3b8;font-weight:700">${formatDisplayName(e.itemName, lang)}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:700">${e.total.toLocaleString()} ETB</td></tr>`
      : `<tr><td style="padding:9px;border:1px solid #94a3b8">${formatEtDate(e.createdAt, lang)}</td><td style="padding:9px;border:1px solid #94a3b8;font-weight:700">${formatDisplayName(e.itemName, lang)}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:center;font-weight:700">${e.qty}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:600">${e.unitPrice.toLocaleString()}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right;font-weight:700">${e.total.toLocaleString()} ETB</td></tr>`
    ).join('');

    const paidRow = paid > 0 ? `<tr style="background:#d1fae5;font-weight:700;color:#065f46"><td colspan="${span}" style="padding:9px;border:1px solid #94a3b8;text-align:right">${cols.paidSum}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right">-${paid.toLocaleString()} ETB</td></tr>` : '';
    const footer = `<tr style="background:#f8fafc;font-weight:700"><td colspan="${span}" style="padding:9px;border:1px solid #94a3b8;text-align:right">${cols.takenSum}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right">${gross.toLocaleString()} ETB</td></tr>${paidRow}<tr style="background:#fef3c7;font-weight:700;color:#92400e"><td colspan="${span}" style="padding:9px;border:1px solid #94a3b8;text-align:right">${remTitle}</td><td style="padding:9px;border:1px solid #94a3b8;text-align:right">${rem.toLocaleString()} ETB</td></tr>`;

    return `${header}<table style="width:100%;border-collapse:collapse;font-size:15px"><thead>${thead}</thead><tbody>${rows}${footer}</tbody></table>`;
  }).join('');

  return { html: tables, remTotal: Math.round(groupRemTotal * 100) / 100 };
}

export function printCreditLedgerPdf(lang: Language, shopName: string, titleSuffix: string, targetList: Customer[], onBlocked: () => void, scope: PdfScope = 'all') {
  const win = window.open('', '_blank', 'width=940,height=1000');
  if (!win) { onBlocked(); return; }
  const cols = COLS[lang];
  const isSingle = targetList.length === 1;
  const dubie = scope !== 'bidr' ? renderTypedGroup(lang, targetList, 'dubie', !isSingle) : { html: '', remTotal: 0 };
  const bidr = scope !== 'dubie' ? renderTypedGroup(lang, targetList, 'bidr', !isSingle) : { html: '', remTotal: 0 };
  const hasBoth = Boolean(dubie.html && bidr.html);
  const grandTotal = Math.round((dubie.remTotal + bidr.remTotal) * 100) / 100;

  const topTitle = scope === 'dubie' ? cols.secDubie : scope === 'bidr' ? cols.secBidr : cols.grandAll;
  const topBorder = scope === 'bidr' ? '#0369a1' : '#0f172a';
  const topColor = scope === 'bidr' ? '#1e3a8a' : '#92400e';
  const topBanner = `<div style="margin:12px 0;padding:13px 15px;border-radius:10px;background:#ffffff;border:2px solid ${topBorder};font-size:18px;font-weight:700;color:${topColor};display:flex;justify-content:space-between"><span>${topTitle}</span><span>${grandTotal.toLocaleString()} ETB</span></div>`;

  let bodyHtml = `${dubie.html}${bidr.html}`;
  if (isSingle && hasBoth) {
    bodyHtml += `<div style="font-size:20px;font-weight:700;text-align:right;margin-top:16px;color:#0f172a">${cols.grandAll}: ${grandTotal.toLocaleString()} ETB</div>`;
  } else if (!isSingle && scope === 'dubie') {
    bodyHtml += `<div style="font-size:21px;font-weight:700;text-align:right;margin-top:18px;color:#92400e">${cols.remDubie}: ${dubie.remTotal.toLocaleString()} ETB</div>`;
  } else if (!isSingle && scope === 'bidr') {
    bodyHtml += `<div style="font-size:21px;font-weight:700;text-align:right;margin-top:18px;color:#1e3a8a">${cols.remBidr}: ${bidr.remTotal.toLocaleString()} ETB</div>`;
  } else if (!isSingle) {
    const dSec = dubie.html ? `<h2 style="font-size:18px;margin-top:18px;color:#92400e">${cols.secDubie}</h2>${dubie.html}` : '';
    const bSec = bidr.html ? `<h2 style="font-size:18px;margin-top:22px;color:#1e3a8a">${cols.secBidr}</h2>${bidr.html}` : '';
    const lines = [dubie.html ? `<div>${cols.remDubie}: ${dubie.remTotal.toLocaleString()} ETB</div>` : '', bidr.html ? `<div>${cols.remBidr}: ${bidr.remTotal.toLocaleString()} ETB</div>` : '', hasBoth ? `<div style="font-size:21px;color:#92400e;margin-top:4px">${cols.grandAll}: ${grandTotal.toLocaleString()} ETB</div>` : ''].join('');
    bodyHtml = `${dSec}${bSec}<div style="font-size:17px;font-weight:700;text-align:right;margin-top:18px;line-height:1.6">${lines}</div>`;
  }

  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${topTitle} — ${titleSuffix}</title></head><body style="font-family:system-ui,sans-serif;padding:26px;color:#0f172a;font-size:15px;-webkit-print-color-adjust:exact;print-color-adjust:exact"><h1 style="font-size:23px;margin-bottom:4px">${formatDisplayName(shopName, lang)} — ${titleSuffix}</h1><p style="color:#1e293b;font-weight:600;font-size:14px;margin-top:0">${cols.dateCol}: ${formatEtDate(new Date(), lang)}</p>${topBanner}${bodyHtml}<script>window.onload=function(){window.print();}</script></body></html>`);
  win.document.close();
}
