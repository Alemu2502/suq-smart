import { NextResponse } from 'next/server';
import { formatEtDate } from '@/utils/ethiopianDate';

export interface TelegramReportPayload {
  shopId: string;
  shopName?: string;
  subCity?: string;
  referralCode?: string;
  cadence?: 'instant' | 'daily' | 'weekly';
  lang?: 'am' | 'om' | 'ti' | 'en';
  metrics?: {
    grossSales: number;
    netProfit: number;
    cashTotal: number;
    digitalTotal: number;
    expensesTotal: number;
    totalDebt: number;
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TelegramReportPayload;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;

    // If external API URL is configured, forward to Cloudflare backend-api
    if (apiUrl) {
      const target = `${apiUrl.replace(/\/+$/, '')}/api/telegram/send-report`;
      const apiRes = await fetch(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      }).catch(() => null);

      if (apiRes && apiRes.ok) {
        const json = await apiRes.json();
        return NextResponse.json(json);
      }
    }

    // Next.js local standalone fallback formatter
    const lang = body.lang ?? 'am';
    const cadence = body.cadence ?? 'daily';
    const shopName = body.shopName ?? 'Bole Mini Market';
    const subCity = body.subCity ?? 'Addis Ababa';
    const metrics = body.metrics ?? {
      grossSales: 0,
      netProfit: 0,
      cashTotal: 0,
      digitalTotal: 0,
      expensesTotal: 0,
      totalDebt: 0,
    };

    const etDate = formatEtDate(new Date(), lang, false);
    const cadenceTitle = {
      instant: { am: 'የፈጣን ሒሳብ ማጠቃለያ', om: 'Gabaasa Yeroo', ti: 'ናይ ህጹጽ ጸብጻብ', en: 'Instant Summary' },
      daily: { am: 'ዕለታዊ የሽያጭ እና የትርፍ ሪፖርት', om: 'Gabaasa Gurgurtaa Guyyaa', ti: 'ዕለታዊ ናይ መሸጣን መኽሰብን ጸብጻብ', en: 'Daily Sales & Profit Report' },
      weekly: { am: 'ሳምንታዊ የንግድ ሪፖርት', om: 'Gabaasa Torbee', ti: 'ሰሙናዊ ናይ ንግዲ ጸብጻብ', en: 'Weekly Business Report' },
    }[cadence][lang] ?? 'Daily Report';

    const formattedMessage = `🇪🇹 *ሱቅ ስማርት (SuqSmart) — ${cadenceTitle}*
🏪 *ሱቅ:* ${shopName} (${subCity})
📅 *ቀን:* ${etDate}
━━━━━━━━━━━━━━━━━━
💰 *ጠቅላላ ሽያጭ:* ${metrics.grossSales.toLocaleString()} ETB
📈 *የተጣራ ትርፍ:* ${metrics.netProfit.toLocaleString()} ETB
💵 *ጥሬ ገንዘብ:* ${metrics.cashTotal.toLocaleString()} ETB
📱 *ቴሌብር / ባንክ:* ${metrics.digitalTotal.toLocaleString()} ETB
━━━━━━━━━━━━━━━━━━
📉 *ወጪዎች:* ${metrics.expensesTotal.toLocaleString()} ETB
📋 *የሚፈለግ ዱቤና ብድር:* ${metrics.totalDebt.toLocaleString()} ETB
━━━━━━━━━━━━━━━━━━
✨ _በSuqSmart ከመስመር ውጭ (Offline) የተዘጋጀ_`;

    return NextResponse.json({
      ok: true,
      preview: true,
      cadence,
      formattedMessage,
      info: 'Telegram Bot token not configured — preview fallback active',
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message ?? 'Failed to send report' },
      { status: 500 }
    );
  }
}
