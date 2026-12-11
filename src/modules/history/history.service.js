import { randomBytes } from 'node:crypto';
import { compare } from '../comparison/comparison.service.js';
import { pickFees } from '../settings/settings.service.js';

export const PAGE_SIZE = 5;
const newId = () => randomBytes(9).toString('base64url');

/** Rebuilds the engine input from a stored record. */
export const inputFromRecord = (record) => ({
  directPrice: record.directPrice,
  usdtPrice: record.usdtPrice,
  aedRate: record.aedRate,
  ...pickFees(record),
  usdtAmount: record.usdtAmount ?? undefined,
});

export function createHistoryService(prisma) {
  const newestFirst = [{ createdAt: 'desc' }, { id: 'desc' }];

  return {
    /** Calculates and persists in one step so that nothing goes unrecorded. */
    async saveCalculation(telegramId, input) {
      const result = compare(input);
      const record = await prisma.calculation.create({
        data: {
          id: newId(),
          telegramId,
          directPrice: input.directPrice,
          usdtPrice: input.usdtPrice,
          aedRate: input.aedRate,
          ...pickFees(input),
          usdtAmount: result.sizeDependent ? input.usdtAmount : null,
          directCost: result.direct.costPerAed.toString(),
          usdtCost: result.usdt.costPerAed.toString(),
          cheapestRoute: result.cheapest,
          differencePerAed: result.differencePerAed.toString(),
        },
      });
      return { record, result };
    },
    saveQuotation(telegramId, calculationId, { profitType, profitValue }, quote) {
      return prisma.quotation.create({
        data: {
          id: newId(),
          telegramId,
          calculationId,
          route: quote.route,
          profitType,
          profitValue,
          quantity: quote.quantity.toString(),
          costPerAed: quote.costPerAed.toString(),
          sellingPrice: quote.sellingPrice.toString(),
          totalPayment: quote.totalPayment.toString(),
          grossProfit: quote.grossProfit.toString(),
        },
      });
    },
    /** Ownership is part of the query: one user can never load another's record. */
    findOwned: (telegramId, id) => prisma.calculation.findFirst({ where: { id, telegramId } }),
    last: (telegramId) => prisma.calculation.findFirst({ where: { telegramId }, orderBy: newestFirst }),
    async page(telegramId, requested = 0) {
      const total = await prisma.calculation.count({ where: { telegramId } });
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const page = Math.min(Math.max(0, requested), pages - 1);
      const items = await prisma.calculation.findMany({
        where: { telegramId },
        orderBy: newestFirst,
        skip: page * PAGE_SIZE,
        take: PAGE_SIZE,
      });
      return { items, page, pages, total };
    },
    all: (telegramId) => prisma.calculation.findMany({ where: { telegramId }, orderBy: newestFirst }),
    allQuotations: (telegramId) => prisma.quotation.findMany({ where: { telegramId }, orderBy: newestFirst }),
    async clear(telegramId) {
      const [, calculations] = await prisma.$transaction([
        prisma.quotation.deleteMany({ where: { telegramId } }),
        prisma.calculation.deleteMany({ where: { telegramId } }),
      ]);
      return calculations.count;
    },
  };
}

