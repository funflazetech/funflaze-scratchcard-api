import { AuthOtp } from './auth-otp.entity';
import { CardBatch, CardBatchRetailer } from './batch.entity';
import { Campaign } from './campaign.entity';
import { CardDraw, Claim, Customer, OtpRequest, ScanEvent, ScanSession } from './journey.entity';
import { Product } from './product.entity';
import { QrAssignment, QrCode, QrGenerationBatch } from './qr.entity';
import { Retailer, RetailerDocument } from './retailer.entity';

export * from './auth-otp.entity';
export * from './batch.entity';
export * from './campaign.entity';
export * from './journey.entity';
export * from './product.entity';
export * from './qr.entity';
export * from './retailer.entity';

export const entities = [
  Campaign,
  Product,
  Retailer,
  RetailerDocument,
  QrGenerationBatch,
  QrCode,
  QrAssignment,
  CardBatch,
  CardBatchRetailer,
  Customer,
  ScanSession,
  ScanEvent,
  CardDraw,
  OtpRequest,
  Claim,
  AuthOtp,
];
