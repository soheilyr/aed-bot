/** All Persian copy and message rendering (Telegram HTML). No calculations here. */
import { FEE_KEYS } from '../modules/settings/settings.service.js';
import { Decimal } from '../utils/decimal.js';

export const LINE = '━━━━━━━━━━━━━━';

export const WELCOME = `به دستیار محاسبات ارزی خوش آمدید.

با این ربات می‌توانید قیمت تمام‌شده درهم را از دو مسیر مستقیم و تبدیل تتر مقایسه کنید.`;

export const HELP = `❓ <b>راهنما</b>

<b>محاسبه سریع:</b> سه عدد را در یک پیام بفرستید (قیمت درهم، قیمت تتر، درهم به ازای هر تتر):
<code>82000 300000 3.6725</code>

<b>فرمول‌ها</b>
• مستقیم: قیمت درهم × (۱ + کمیسیون)
• تتر: [مقدار تتر × قیمت تتر × (۱ + کارمزد خرید) + هزینه ثابت] ÷ [(مقدار تتر − کارمزد شبکه) × نرخ × (۱ − کارمزد تبدیل)]

• کارمزد شبکه و هزینه ثابت فقط مربوط به مسیر تتر است و هزینه هر درهم را به حجم معامله وابسته می‌کند.
• اعداد فارسی، جداکننده هزارگان با ویرگول و اعشار با «.» یا «/» پذیرفته می‌شود.
• ورودی‌ها همیشه به <b>تومان</b> هستند، حتی اگر نمایش روی ریال باشد.

<b>دستورها</b>
/compare محاسبه و مقایسه
/quote قیمت فروش به مشتری
/history تاریخچه
/last آخرین محاسبه
/export خروجی CSV
/reset پاک‌کردن تاریخچه
/settings تنظیمات
/cancel انصراف از عملیات جاری`;

export const FIELD_LABELS = {
  directPrice: 'قیمت درهم',
  usdtPrice: 'قیمت تتر',
  aedRate: 'نرخ تبدیل',
  usdtFeePct: 'کارمزد خرید تتر (٪)',
  conversionFeePct: 'کارمزد تبدیل (٪)',
  networkFeeUsdt: 'کارمزد شبکه (USDT)',
  fixedCosts: 'هزینه ثابت (تومان)',
  directCommissionPct: 'کمیسیون خرید مستقیم (٪)',
  usdtAmount: 'مقدار تتر معامله',
};

export const ROUTE_LABELS = { DIRECT: 'خرید مستقیم', USDT: 'تبدیل تتر', CHEAPEST: '🏆 ارزان‌ترین مسیر' };

export const PROMPTS = {
  directPrice: 'قیمت خرید مستقیم هر درهم چند تومان است؟\nمثال: <code>82000</code>',
  usdtPrice: 'قیمت خرید هر تتر چند تومان است؟\nمثال: <code>300000</code>',
  aedRate: 'در مقابل هر 1 تتر چند درهم دریافت می‌کنی؟\nمثال: <code>3.6725</code>',
  feeChoice: 'کارمزدهای معامله در محاسبه لحاظ شود؟',
  usdtFeePct: 'کارمزد خرید تتر چند درصد است؟',
  conversionFeePct: 'کارمزد تبدیل تتر به درهم چند درصد است؟',
  networkFeeUsdt: 'کارمزد شبکه چند تتر است؟',
  fixedCosts: 'هزینه‌های ثابت اضافه (مسیر تتر) چند تومان است؟',
  directCommissionPct: 'کمیسیون تأمین‌کننده در خرید مستقیم چند درصد است؟',
  usdtAmount:
    'چون کارمزد شبکه یا هزینه ثابت دارید، هزینه هر درهم به حجم معامله بستگی دارد.\nچند تتر می‌خرید؟\nمثال: <code>10000</code>',
  route: 'قیمت فروش بر اساس کدام مسیر تأمین محاسبه شود؟',
  profitType: 'نوع سود را انتخاب کنید:',
  profitFixed: 'سود موردنظر برای هر درهم چند تومان است؟\nمثال: <code>500</code>',
  profitPercent: 'سود موردنظر چند درصد روی قیمت تمام‌شده است؟\nمثال: <code>1.5</code>',
  quantity: 'مشتری چند درهم می‌خواهد؟\nمثال: <code>5000</code>',
  confirm: '⚠️ همه محاسبات و پیش‌فاکتورهای شما برای همیشه پاک می‌شود. ادامه می‌دهید؟',
};

export const NOTICES = {
  cancelled: 'عملیات لغو شد.',
  nothingToCancel: 'عملیات فعالی وجود ندارد.',
  expired: '⌛️ به دلیل عدم فعالیت، عملیات قبلی منقضی شد. لطفاً دوباره شروع کنید.',
  stale: 'این دکمه دیگر معتبر نیست.',
  invalidButton: 'دکمه نامعتبر است.',
  noHistory: 'هنوز محاسبه‌ای ثبت نشده است.',
  needCalculation: 'برای محاسبه قیمت فروش، ابتدا یک مقایسه قیمت انجام دهید.',
  notFound: 'این محاسبه پیدا نشد (ممکن است تاریخچه پاک شده باشد).',
  fallback: 'برای شروع یک گزینه را انتخاب کنید، یا سه عدد را در یک پیام بفرستید.',
  textOnly: 'لطفاً مقدار را به صورت متن (عدد) ارسال کنید.',
  failure: '⚠️ خطایی رخ داد. لطفاً دوباره تلاش کنید.',
  unauthorized: '⛔️ شما اجازه استفاده از این ربات را ندارید.',
};

/** Summary of what has been entered so far, shown above each prompt. */
export function enteredSummary(values, format) {
  return ['directPrice', 'usdtPrice', 'aedRate']
    .filter((key) => values[key] !== undefined)
    .map((key) =>
      key === 'aedRate'
        ? `✓ ${FIELD_LABELS[key]}: ${format.number(values[key])} AED`
        : `✓ ${FIELD_LABELS[key]}: ${format.number(values[key])} تومان`,
    )
    .join('\n');
}

function feeLines(input, format) {
  const active = FEE_KEYS.filter((key) => !new Decimal(input[key]).isZero());
  if (active.length === 0) return ['بدون احتساب کارمزد'];
  return ['<b>کارمزدهای لحاظ‌شده:</b>', ...active.map((key) => `• ${FIELD_LABELS[key]}: ${format.number(input[key])}`)];
}

export function report({ input, result, createdAt, warnings = [] }, format) {
  const lines = [
    '📊 <b>گزارش مقایسه تأمین درهم</b>',
    '',
    '🔹 <b>مسیر اول: خرید مستقیم</b>',
    '',
    `قیمت هر درهم: ${format.unit(input.directPrice)}`,
  ];
  if (!new Decimal(input.directCommissionPct).isZero()) {
    lines.push(`قیمت تمام‌شده هر درهم: ${format.unit(result.direct.costPerAed)}`);
  }
  lines.push(
    '',
    '🔹 <b>مسیر دوم: خرید با تتر</b>',
    '',
    `قیمت هر تتر: ${format.total(input.usdtPrice)}`,
    `نرخ تبدیل: ${format.number(input.aedRate)} AED`,
  );
  if (result.sizeDependent) {
    lines.push(
      `حجم معامله: ${format.number(input.usdtAmount)} USDT`,
      `درهم خالص دریافتی: ${format.number(result.usdt.netAed, 2)} AED`,
      `کل پرداختی: ${format.total(result.usdt.totalToman)}`,
    );
  }
  lines.push('', `قیمت تمام‌شده هر درهم: <b>${format.unit(result.usdt.costPerAed)}</b>`, '');
  lines.push(...feeLines(input, format), '', LINE, '', '🏆 <b>نتیجه مقایسه:</b>', '');

  if (result.cheapest === 'EQUAL') {
    lines.push('هزینه هر دو مسیر برابر است.');
  } else {
    const winner = result.cheapest === 'USDT' ? 'مسیر دوم (تبدیل تتر)' : 'مسیر اول (خرید مستقیم)';
    lines.push(`<b>${winner} ارزان‌تر است.</b>`, '', `اختلاف قیمت هر درهم: ${format.unit(result.differencePerAed)}`);
  }

  for (const row of result.savings) {
    if (row.cheapest === 'EQUAL') continue;
    // With fixed costs a small order can favour the other route; say so explicitly.
    const note = row.cheapest === result.cheapest ? '' : ` (به نفع ${ROUTE_LABELS[row.cheapest]})`;
    lines.push('', `صرفه‌جویی برای ${format.number(row.quantity)} درهم: ${format.total(row.amount)}${note}`);
  }
  if (warnings.length) lines.push('', ...warnings.map((w) => `⚠️ ${w}`));
  lines.push('', LINE, '', `زمان محاسبه: ${format.date(createdAt)}`);
  return lines.join('\n');
}

export function quoteReport({ quote, profitType, profitValue, basedOn }, format) {
  const profit =
    profitType === 'FIXED' ? `${format.unit(profitValue)} برای هر درهم` : `${format.number(profitValue)}٪`;
  const lines = [
    '💵 <b>قیمت فروش به مشتری</b>',
    '',
    `مسیر تأمین: ${ROUTE_LABELS[quote.route]}`,
    `مقدار: ${format.number(quote.quantity)} AED`,
    `سود موردنظر: ${profit}`,
    '',
    `قیمت تمام‌شده هر درهم: ${format.unit(quote.costPerAed)}`,
    `کل هزینه تأمین: ${format.total(quote.totalCost)}`,
  ];
  if (quote.usdtRequired) lines.push(`تتر موردنیاز: ${format.number(quote.usdtRequired, 2)} USDT`);
  lines.push(
    '',
    LINE,
    '',
    `✅ قیمت فروش پیشنهادی هر درهم: <b>${format.unit(quote.sellingPrice)}</b>`,
    `مبلغ پرداختی مشتری: <b>${format.total(quote.totalPayment)}</b>`,
    `سود ناخالص مورد انتظار: <b>${format.total(quote.grossProfit)}</b>`,
    '',
    `نرخ‌ها مربوط به محاسبه ${format.date(basedOn)} است.`,
  );
  return lines.join('\n');
}

export function historyList({ items, page, pages, total }, format) {
  const blocks = items.map((item, i) => {
    const winner = item.cheapestRoute === 'EQUAL' ? 'برابر' : ROUTE_LABELS[item.cheapestRoute];
    return [
      `<b>${format.text(i + 1)}.</b> ${format.date(item.createdAt)}`,
      `مستقیم: ${format.unit(item.directCost)}`,
      `تتر: ${format.unit(item.usdtCost)}`,
      `ارزان‌تر: ${winner} | اختلاف: ${format.unit(item.differencePerAed)}`,
    ].join('\n');
  });
  return [
    `📈 <b>تاریخچه محاسبات</b> (صفحه ${format.text(page + 1)} از ${format.text(pages)}، مجموع ${format.text(total)})`,
    ...blocks,
  ].join('\n\n');
}

export function settingsText(settings, format) {
  return [
    '⚙️ <b>تنظیمات</b>',
    '',
    '<b>کارمزدهای پیش‌فرض:</b>',
    ...FEE_KEYS.map((key) => `• ${FIELD_LABELS[key]}: ${format.number(settings[key])}`),
    '',
    'حالت سریع فقط سه عدد می‌پرسد و کارمزد را صفر فرض می‌کند.',
    'حالت پیشرفته بعد از سه عدد درباره کارمزدها می‌پرسد.',
  ].join('\n');
}
