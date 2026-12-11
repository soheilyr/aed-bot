/**
 * Pure conversation state machine. A session is { flow, nonce, values }.
 * The current step is always "the first step of the flow without a value",
 * so going back or editing a field is just deleting that value.
 */
import { randomBytes } from 'node:crypto';
import { FEE_KEYS, ZERO_FEES, pickFees } from '../../modules/settings/settings.service.js';
import { hasSizeDependentCosts } from '../../modules/calculator/calculator.service.js';

export const newSession = (flow, values = {}) => ({ flow, nonce: randomBytes(4).toString('hex'), values });

export function sequence({ flow, values }) {
  if (flow === 'quote') return ['route', 'profitType', 'profitValue', 'quantity'];
  if (flow === 'setfee') return ['value'];
  if (flow === 'reset') return ['confirm'];
  if (flow !== 'compare') throw new Error(`Unknown flow: ${flow}`);

  const steps = ['directPrice', 'usdtPrice', 'aedRate'];
  if (values.askFees) {
    steps.push('feeChoice');
    if (values.feeChoice === 'custom') steps.push(...FEE_KEYS);
  }
  const sized = hasSizeDependentCosts({
    networkFeeUsdt: values.networkFeeUsdt,
    fixedCosts: values.fixedCosts,
  });
  if (sized) steps.push('usdtAmount');
  return steps;
}

export const currentStep = (session) =>
  sequence(session).find((key) => session.values[key] === undefined) ?? null;

export function setValue(session, step, value, defaults = ZERO_FEES) {
  session.values[step] = value;
  if (step === 'feeChoice' && value !== 'custom') {
    Object.assign(session.values, value === 'defaults' ? pickFees(defaults) : ZERO_FEES);
  }
}

export function canGoBack(session) {
  return sequence(session).indexOf(currentStep(session)) > 0;
}

export function goBack(session) {
  const steps = sequence(session);
  const index = steps.indexOf(currentStep(session));
  if (index <= 0) return false;
  const previous = steps[index - 1];
  delete session.values[previous];
  if (previous === 'feeChoice') FEE_KEYS.forEach((key) => delete session.values[key]);
  return true;
}

/** Engine input from a finished compare session (unasked fees are zero). */
export function toInput(values) {
  const fees = Object.fromEntries(FEE_KEYS.map((key) => [key, values[key] ?? '0']));
  return {
    directPrice: values.directPrice,
    usdtPrice: values.usdtPrice,
    aedRate: values.aedRate,
    ...fees,
    usdtAmount: values.usdtAmount,
  };
}
