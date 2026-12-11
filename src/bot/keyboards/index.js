import { InlineKeyboard } from 'grammy';
import { FEE_KEYS } from '../../modules/settings/settings.service.js';
import { FIELD_LABELS, ROUTE_LABELS } from '../messages.js';
import { canGoBack, currentStep } from '../conversations/machine.js';

export const mainMenu = () =>
  new InlineKeyboard()
    .text('📊 محاسبه و مقایسه قیمت', 'm:compare').row()
    .text('💵 محاسبه قیمت فروش به مشتری', 'm:quote').row()
    .text('📈 تاریخچه محاسبات', 'm:history').row()
    .text('⚙️ تنظیمات', 'm:settings').text('❓ راهنما', 'm:help');

export const homeButton = () => new InlineKeyboard().text('🏠 منوی اصلی', 'm:home');

export function stepKeyboard(session, settings, format) {
  const step = currentStep(session);
  const keyboard = new InlineKeyboard();
  const data = (action) => `s:${session.nonce}:${step}:${action}`;

  if (step === 'feeChoice') {
    keyboard
      .text('✍️ وارد کردن کارمزدها', data('custom')).row()
      .text('⭐️ کارمزدهای پیش‌فرض من', data('defaults')).row()
      .text('0️⃣ بدون کارمزد', data('none')).row();
  } else if (step === 'route') {
    keyboard
      .text(ROUTE_LABELS.CHEAPEST, data('CHEAPEST')).row()
      .text(ROUTE_LABELS.DIRECT, data('DIRECT')).text(ROUTE_LABELS.USDT, data('USDT')).row();
  } else if (step === 'profitType') {
    keyboard.text('مبلغ ثابت (تومان)', data('FIXED')).text('درصدی', data('PERCENT')).row();
  } else if (step === 'confirm') {
    return keyboard.text('🗑 بله، پاک شود', data('yes')).text('انصراف', data('cancel'));
  } else if (FEE_KEYS.includes(step) && session.flow === 'compare') {
    const preset = settings[step];
    keyboard.text('صفر', data('zero'));
    if (preset !== '0') keyboard.text(`پیش‌فرض: ${format.number(preset)}`, data('preset'));
    keyboard.row();
  }

  if (canGoBack(session)) keyboard.text('⬅️ مرحله قبل', data('back'));
  return keyboard.text('✖️ انصراف', data('cancel'));
}

export const resultKeyboard = (record, settings) => {
  const keyboard = new InlineKeyboard()
    .text('💵 قیمت فروش به مشتری', `c:${record.id}:quote`).row()
    .text('✏️ ویرایش ورودی‌ها', `c:${record.id}:edit`)
    .text('➕ محاسبه با کارمزد', `c:${record.id}:fees`).row();
  const noFees = FEE_KEYS.every((key) => record[key] === '0');
  if (noFees && FEE_KEYS.some((key) => settings[key] !== '0')) {
    keyboard.text('⭐️ اعمال کارمزدهای پیش‌فرض', `c:${record.id}:deffees`).row();
  }
  return keyboard.text('🔁 محاسبه جدید', 'm:compare').text('🏠 منو', 'm:home');
};

export function editKeyboard(record) {
  const keyboard = new InlineKeyboard();
  for (const field of ['directPrice', 'usdtPrice', 'aedRate']) {
    keyboard.text(FIELD_LABELS[field], `c:${record.id}:ef-${field}`).row();
  }
  keyboard.text('کارمزدها', `c:${record.id}:ef-fees`).row();
  if (record.usdtAmount) keyboard.text(FIELD_LABELS.usdtAmount, `c:${record.id}:ef-usdtAmount`).row();
  return keyboard.text('⬅️ بازگشت به گزارش', `c:${record.id}:show`);
}

export function historyKeyboard({ items, page, pages }) {
  const keyboard = new InlineKeyboard();
  items.forEach((item, index) => keyboard.text(`🔎 ${index + 1}`, `c:${item.id}:show`));
  keyboard.row();
  if (page > 0) keyboard.text('◀️ جدیدتر', `h:${page - 1}`);
  if (page < pages - 1) keyboard.text('قدیمی‌تر ▶️', `h:${page + 1}`);
  return keyboard.row().text('🏠 منوی اصلی', 'm:home');
}

export function settingsKeyboard(settings) {
  const keyboard = new InlineKeyboard()
    .text(`واحد نمایش: ${settings.currency === 'RIAL' ? 'ریال' : 'تومان'}`, 'set:cycle:currency').row()
    .text(`حالت محاسبه: ${settings.mode === 'QUICK' ? 'سریع' : 'پیشرفته'}`, 'set:cycle:mode').row()
    .text(`ارقام: ${settings.digits === 'FA' ? 'فارسی' : 'انگلیسی'}`, 'set:cycle:digits')
    .text(`جداکننده هزارگان: ${settings.grouping ? 'روشن' : 'خاموش'}`, 'set:cycle:grouping').row()
    .text(`دقت قیمت واحد: ${settings.precision} رقم اعشار`, 'set:cycle:precision').row();
  for (const key of FEE_KEYS) keyboard.text(`✏️ ${FIELD_LABELS[key]}`, `set:fee:${key}`).row();
  return keyboard.text('♻️ بازنشانی تنظیمات', 'set:reset').row().text('🏠 منوی اصلی', 'm:home');
}
