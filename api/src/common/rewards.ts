import type { CardKind } from './enums';

type RewardShape = { kind: CardKind; discountValue: number | null; prize?: { name: string } | null };

export function defaultRewardText({ kind, discountValue, prize }: RewardShape) {
  switch (kind) {
    case 'PERCENT_OFF':
      return `${discountValue}% OFF`;
    case 'AMOUNT_OFF':
      return `₹${discountValue} OFF`;
    case 'FREE_GAME':
      return 'Free Card Game';
    case 'PRIZE':
    case 'E_VOUCHER':
      return prize?.name ?? 'Prize';
    default:
      return 'Better luck next time';
  }
}

type DiscountShape = { kind: CardKind; discountValue: number | null; maxDiscountAmount: number | null };

/** Discount the retailer gives on a bill, in rupees with 2 decimals. */
export function discountOnBill(batch: DiscountShape, billAmount: number) {
  let discount = 0;
  if (batch.kind === 'PERCENT_OFF') discount = (billAmount * (batch.discountValue ?? 0)) / 100;
  if (batch.kind === 'AMOUNT_OFF') discount = batch.discountValue ?? 0;
  if (batch.maxDiscountAmount) discount = Math.min(discount, batch.maxDiscountAmount);
  return Math.round(Math.min(discount, billAmount) * 100) / 100;
}

export const isOrderDiscount = (kind: CardKind) => kind === 'PERCENT_OFF' || kind === 'AMOUNT_OFF';
