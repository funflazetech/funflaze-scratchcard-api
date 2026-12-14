import { AdminRole, AdminUser } from './admin.entity';
import { AuthOtp } from './auth-otp.entity';
import { BoxCode, BoxCodeBatch, BoxCodeSet } from './box-code.entity';
import { CardBatch, CardBatchProduct, CardBatchRetailer, CardSet } from './batch.entity';
import { Campaign } from './campaign.entity';
import { CardDraw, Claim, ClaimItem, Customer, OtpRequest, ScanEvent, ScanSession, WinnerDetails } from './journey.entity';
import { EVoucherCode, Prize } from './prize.entity';
import { Product } from './product.entity';
import { QrAssignment, QrCode, QrGenerationBatch } from './qr.entity';
import { Retailer, RetailerDocument } from './retailer.entity';

export * from './admin.entity';
export * from './auth-otp.entity';
export * from './batch.entity';
export * from './box-code.entity';
export * from './campaign.entity';
export * from './journey.entity';
export * from './prize.entity';
export * from './product.entity';
export * from './qr.entity';
export * from './retailer.entity';

export const entities = [
  Campaign,
  Product,
  Prize,
  EVoucherCode,
  Retailer,
  RetailerDocument,
  QrGenerationBatch,
  QrCode,
  QrAssignment,
  CardSet,
  CardBatch,
  CardBatchRetailer,
  CardBatchProduct,
  Customer,
  ScanSession,
  ScanEvent,
  CardDraw,
  OtpRequest,
  Claim,
  ClaimItem,
  WinnerDetails,
  AuthOtp,
  BoxCodeBatch,
  BoxCodeSet,
  BoxCode,
  AdminRole,
  AdminUser,
];
