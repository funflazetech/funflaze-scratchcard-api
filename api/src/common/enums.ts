export const CITIES = ['Indore', 'Bhopal', 'Jabalpur'] as const;
export type City = (typeof CITIES)[number];

export const RETAILER_TYPES = ['General store', 'Toys & gifts', 'Gift shop', 'Stationery', 'Books', 'Supermarket'] as const;
export type RetailerType = (typeof RETAILER_TYPES)[number];

export const RETAILER_STATUSES = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const;
export type RetailerStatus = (typeof RETAILER_STATUSES)[number];

export const RETAILER_DOCUMENT_KINDS = ['GST_CERT', 'SHOP_PHOTO', 'OWNER_ID'] as const;
export type RetailerDocumentKind = (typeof RETAILER_DOCUMENT_KINDS)[number];

export const CAMPAIGN_STATUSES = ['DRAFT', 'ACTIVE', 'ENDED'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CLAIM_RULES = ['PER_DAY', 'PER_WEEK', 'PER_CAMPAIGN'] as const;
export type ClaimRule = (typeof CLAIM_RULES)[number];

export const QR_STATUSES = ['UNASSIGNED', 'ACTIVE', 'DISABLED', 'RETIRED'] as const;
export type QrStatus = (typeof QR_STATUSES)[number];

export const CARD_POOLS = ['DEDICATED', 'GENERAL'] as const;
export type CardPool = (typeof CARD_POOLS)[number];

export const CARD_KINDS = ['COUPON', 'FREE_PRODUCT', 'GIFT_VOUCHER', 'BETTER_LUCK'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const BATCH_STATUSES = ['ACTIVE', 'PAUSED', 'SCHEDULED', 'EXHAUSTED'] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];

export const BATCH_ALLOCATIONS = ['SHARED', 'PER_RETAILER'] as const;
export type BatchAllocation = (typeof BATCH_ALLOCATIONS)[number];

export const SCAN_EVENT_TYPES = [
  'QR_SCANNED',
  'GET_REWARD',
  'CARD_SCRATCHED',
  'OTP_SENT',
  'OTP_VERIFIED',
  'REWARD_ALLOTTED',
  'ALREADY_CLAIMED',
  'HOW_TO_PLAY_OPENED',
  'REDEEMED',
] as const;
export type ScanEventType = (typeof SCAN_EVENT_TYPES)[number];

export const DRAW_STATUSES = ['HELD', 'CLAIMED', 'RELEASED', 'EXPIRED'] as const;
export type DrawStatus = (typeof DRAW_STATUSES)[number];

export const CLAIM_STATUSES = ['CLAIMED', 'REDEEMED', 'EXPIRED', 'VOID'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
