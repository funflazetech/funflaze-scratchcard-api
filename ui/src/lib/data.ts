import { extraRetailers } from "@/lib/retailer-directory";

export type RetailerStatus = "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "SUSPENDED";

export const CITIES = ["Indore", "Bhopal", "Jabalpur"] as const;
export type City = (typeof CITIES)[number];

export const RETAILER_TYPES = ["General store", "Toys & gifts", "Gift shop", "Stationery", "Books", "Supermarket"] as const;
export type RetailerType = (typeof RETAILER_TYPES)[number];

export type Retailer = {
  id: string;
  qrToken: string;
  shopName: string;
  owner: string;
  phone: string;
  email: string;
  address: string;
  city: City;
  pincode: string;
  gst: string;
  type: RetailerType;
  status: RetailerStatus;
  joinedOn: string;
  scans: number;
  claims: number;
  howToPlayViews: number;
  rejectReason?: string;
};

export type CardPool = "DEDICATED" | "GENERAL";
export type CardKind = "COUPON" | "FREE_PRODUCT" | "GIFT_VOUCHER" | "BETTER_LUCK";
export type BatchStatus = "ACTIVE" | "PAUSED" | "SCHEDULED" | "EXHAUSTED";

export type CardBatch = {
  id: string;
  name: string;
  pool: CardPool;
  kind: CardKind;
  reward: string;
  costPerCard: number;
  quantity: number | null;
  issued: number;
  claimed: number;
  weight: number;
  retailerIds: string[];
  locations: ("ALL" | City)[];
  retailerTypes: ("ALL" | RetailerType)[];
  campaignId: string;
  validFrom: string;
  validTo: string;
  status: BatchStatus;
  terms: string;
};

export type Campaign = {
  id: string;
  name: string;
  status: "ACTIVE" | "SCHEDULED" | "ENDED";
  start: string;
  end: string;
  budget: number;
  spent: number;
  claimRule: string;
};

export type AdVideo = {
  id: string;
  campaignId: string;
  title: string;
  language: string;
  durationSec: number;
  targetType: "ALL" | "STATE" | "CITY" | "RETAILER";
  target: string;
  weight: number;
  views: number;
  completionRate: number;
};

export type ProductVideo = {
  id: string;
  itemCode: string;
  title: string;
  product: string;
  category: string;
  publishedAt: string;
  clicks: number;
  hidden: boolean;
};

export type Customer = {
  id: string;
  phone: string;
  city: string;
  firstSeen: string;
  scans: number;
  claims: number;
  lastRetailerId: string;
  blocked: boolean;
};

export type ClaimStatus = "CLAIMED" | "REDEEMED" | "EXPIRED";

export type Claim = {
  id: string;
  code: string;
  customerPhone: string;
  retailerId: string;
  batchId: string;
  status: ClaimStatus;
  at: string;
};

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const CARD_KINDS: Record<CardKind, { label: string; description: string; gradient: string }> = {
  COUPON: {
    label: "Discount voucher",
    description: "10% or 20% off on the next FunFlaze purchase at this store.",
    gradient: "from-sky-500 to-indigo-600",
  },
  FREE_PRODUCT: {
    label: "Free product",
    description: "Customer collects a FunFlaze game from the same shop.",
    gradient: "from-orange-400 to-accent",
  },
  GIFT_VOUCHER: {
    label: "Gift card",
    description: "FunFlaze gift card to use on a later purchase at the store.",
    gradient: "from-fuchsia-500 to-purple-600",
  },
  BETTER_LUCK: {
    label: "Better Luck Next Time",
    description: "No prize this round.",
    gradient: "from-slate-400 to-slate-600",
  },
};

export function voucherCopy(batch: CardBatch | null) {
  if (!batch || batch.kind === "BETTER_LUCK") {
    return {
      isPrize: false,
      kind: "BETTER_LUCK" as CardKind,
      headline: "Next time",
      subtitle: "Try again on your next visit",
      prizeLabel: "No prize this time",
      claimLabel: "Continue",
      perk: "Come back\ntomorrow",
    };
  }

  const reward = batch.reward.trim();

  if (batch.kind === "FREE_PRODUCT") {
    return {
      isPrize: true,
      kind: batch.kind,
      headline: reward,
      subtitle: "collect at this store",
      prizeLabel: "Free Product!",
      claimLabel: "Claim my prize",
      perk: "Collect at\nthis store",
    };
  }

  if (batch.kind === "GIFT_VOUCHER") {
    return {
      isPrize: true,
      kind: batch.kind,
      headline: reward,
      subtitle: "FunFlaze gift card",
      prizeLabel: "Gift Card!",
      claimLabel: "Claim my gift card",
      perk: "FunFlaze\ngift card",
    };
  }

  const headline = /%\s*OFF/i.test(reward) && !reward.endsWith("*") ? `${reward}*` : reward;
  return {
    isPrize: true,
    kind: batch.kind,
    headline,
    subtitle: "on your next purchase",
    prizeLabel: "Discount Voucher!",
    claimLabel: "Claim my voucher",
    perk: "On your\nnext purchase",
  };
}

export const CARD_POOLS: Record<CardPool, { label: string; description: string }> = {
  DEDICATED: {
    label: "Dedicated cards",
    description:
      "Reserved for selected retailers. Only their QR can issue these cards. Use for launch events, top retailers or local promotions.",
  },
  GENERAL: {
    label: "General pool",
    description:
      "One shared stock for approved retailers in the chosen cities and retailer types. First come, first served until the pool runs out.",
  },
};

export const RETAILER_STATUS: Record<RetailerStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "slate" },
  UNDER_REVIEW: { label: "Under review", tone: "amber" },
  APPROVED: { label: "Approved", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
  SUSPENDED: { label: "Suspended", tone: "red" },
};

export type Tone = "slate" | "green" | "amber" | "red" | "blue" | "orange";

const seedRetailers: Retailer[] = [
  {
    id: "r1",
    qrToken: "7f3c9a2e-41b8-4d6a-9c1e-2b5d8f0a6e13",
    shopName: "Sharma General Store",
    owner: "Rakesh Sharma",
    phone: "9826012345",
    email: "sharma.store@example.com",
    address: "14, MG Road, Rajwada",
    city: "Indore",
    pincode: "452002",
    gst: "23ABCPS1234K1Z5",
    type: "General store",
    status: "APPROVED",
    joinedOn: "2026-09-02",
    scans: 4820,
    claims: 2391,
    howToPlayViews: 860,
  },
  {
    id: "r2",
    qrToken: "b14e6d70-93a2-4f1c-8e57-6a0c2d9b3f48",
    shopName: "Gupta Toys & Gifts",
    owner: "Neha Gupta",
    phone: "9893045678",
    email: "guptatoys@example.com",
    address: "22, MP Nagar Zone 2",
    city: "Bhopal",
    pincode: "462011",
    gst: "23AAGFG5678L1Z2",
    type: "Toys & gifts",
    status: "APPROVED",
    joinedOn: "2026-09-10",
    scans: 3610,
    claims: 1874,
    howToPlayViews: 640,
  },
  {
    id: "r3",
    qrToken: "c92a5f18-6b3d-47e0-a1c4-8d7e2f50b961",
    shopName: "Patel Stationery",
    owner: "Hitesh Patel",
    phone: "9425078901",
    email: "patelstationery@example.com",
    address: "5, Civic Centre",
    city: "Jabalpur",
    pincode: "482001",
    gst: "23AHKPP9012M1Z8",
    type: "Stationery",
    status: "APPROVED",
    joinedOn: "2026-09-18",
    scans: 2155,
    claims: 1012,
    howToPlayViews: 410,
  },
  {
    id: "r4",
    qrToken: "e5d81b4c-2f7a-4c93-b06e-1a9f3d72c845",
    shopName: "Jain Book Depot",
    owner: "Ankit Jain",
    phone: "9977023456",
    email: "jainbooks@example.com",
    address: "88, Vijay Nagar",
    city: "Indore",
    pincode: "452010",
    gst: "23AAJFJ3456N1Z1",
    type: "Books",
    status: "APPROVED",
    joinedOn: "2026-10-01",
    scans: 1980,
    claims: 944,
    howToPlayViews: 355,
  },
  {
    id: "r5",
    qrToken: "a07f2c63-58e1-4b9d-93a6-4c1e8b2d7f50",
    shopName: "Mehta Super Mart",
    owner: "Priya Mehta",
    phone: "9822067890",
    email: "mehtamart@example.com",
    address: "3, New Market, TT Nagar",
    city: "Bhopal",
    pincode: "462003",
    gst: "23AAMFM7890P1Z4",
    type: "Supermarket",
    status: "APPROVED",
    joinedOn: "2026-10-12",
    scans: 1245,
    claims: 602,
    howToPlayViews: 210,
  },
  {
    id: "r6",
    qrToken: "d3b9e7a1-0c64-4f28-8b15-9e2a6c4d1f37",
    shopName: "Khan Kids Corner",
    owner: "Imran Khan",
    phone: "9300112233",
    email: "khankids@example.com",
    address: "47, Wright Town",
    city: "Jabalpur",
    pincode: "482002",
    gst: "23ABKPK2233Q1Z6",
    type: "Toys & gifts",
    status: "UNDER_REVIEW",
    joinedOn: "2026-11-08",
    scans: 0,
    claims: 0,
    howToPlayViews: 0,
  },
  {
    id: "r7",
    qrToken: "f6a2c8d4-7e19-4b35-a0d7-3c8f1e5b9a26",
    shopName: "Verma Gift Gallery",
    owner: "Sunita Verma",
    phone: "9752044556",
    email: "vermagifts@example.com",
    address: "12, 10 Number Market",
    city: "Bhopal",
    pincode: "462016",
    gst: "",
    type: "Gift shop",
    status: "PENDING",
    joinedOn: "2026-11-11",
    scans: 0,
    claims: 0,
    howToPlayViews: 0,
  },
  {
    id: "r8",
    qrToken: "1c7e4a9b-3d82-4f60-b5e1-7a2d9c6f0b84",
    shopName: "Rao Toy World",
    owner: "Suresh Rao",
    phone: "9890556677",
    email: "raotoys@example.com",
    address: "9, Gorakhpur",
    city: "Jabalpur",
    pincode: "482001",
    gst: "23AARFR5566R1Z3",
    type: "Toys & gifts",
    status: "REJECTED",
    joinedOn: "2026-10-28",
    scans: 0,
    claims: 0,
    howToPlayViews: 0,
    rejectReason: "GST certificate image is not readable. Please upload a clear copy.",
  },
  {
    id: "r9",
    qrToken: "9b5d3f71-a2c6-4e8b-9f04-6d1a7c3e2b58",
    shopName: "Agarwal Novelty Store",
    owner: "Manoj Agarwal",
    phone: "9425399887",
    email: "agarwalnovelty@example.com",
    address: "61, Palasia",
    city: "Indore",
    pincode: "452001",
    gst: "23AAAFA9988S1Z7",
    type: "General store",
    status: "SUSPENDED",
    joinedOn: "2026-09-25",
    scans: 6120,
    claims: 3980,
    howToPlayViews: 1204,
  },
];

export const retailers: Retailer[] = [...seedRetailers, ...extraRetailers];

export const campaigns: Campaign[] = [
  {
    id: "c1",
    name: "FunFlaze Scratch & Win 2026",
    status: "ACTIVE",
    start: "2026-10-15",
    end: "2026-11-30",
    budget: 500000,
    spent: 318400,
    claimRule: "1 reward per phone number per day",
  },
  {
    id: "c2",
    name: "Winter Game Nights",
    status: "SCHEDULED",
    start: "2026-12-10",
    end: "2027-01-15",
    budget: 250000,
    spent: 0,
    claimRule: "1 reward per phone number per campaign",
  },
  {
    id: "c3",
    name: "Monsoon Family Fun",
    status: "ENDED",
    start: "2026-07-01",
    end: "2026-08-31",
    budget: 150000,
    spent: 149260,
    claimRule: "1 reward per phone number per week",
  },
];

export const cardBatches: CardBatch[] = [
  {
    id: "b1",
    name: "20% Off Next Purchase",
    pool: "DEDICATED",
    kind: "COUPON",
    reward: "20% OFF",
    costPerCard: 80,
    quantity: 200,
    issued: 152,
    claimed: 140,
    weight: 40,
    retailerIds: ["r1", "r4"],
    locations: ["Indore"],
    retailerTypes: ["General store", "Books"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "20% off on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim.",
  },
  {
    id: "b2",
    name: "Free Book Cricket Deck",
    pool: "DEDICATED",
    kind: "FREE_PRODUCT",
    reward: "Free Book Cricket",
    costPerCard: 499,
    quantity: 50,
    issued: 31,
    claimed: 29,
    weight: 10,
    retailerIds: ["r1", "r2"],
    locations: ["Bhopal"],
    retailerTypes: ["Toys & gifts"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "Collect Free Book Cricket from this store within 48 hrs by showing the reward code.",
  },
  {
    id: "b3",
    name: "Top Retailer 20% Off",
    pool: "DEDICATED",
    kind: "COUPON",
    reward: "20% OFF",
    costPerCard: 80,
    quantity: 400,
    issued: 287,
    claimed: 270,
    weight: 30,
    retailerIds: ["r1", "r2", "r3"],
    locations: ["Indore", "Bhopal", "Jabalpur"],
    retailerTypes: ["General store", "Toys & gifts", "Stationery"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "20% off on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim.",
  },
  {
    id: "b4",
    name: "Sharma Store Try Again",
    pool: "DEDICATED",
    kind: "BETTER_LUCK",
    reward: "Better luck next time",
    costPerCard: 0,
    quantity: 400,
    issued: 118,
    claimed: 0,
    weight: 8,
    retailerIds: ["r1"],
    locations: ["Indore"],
    retailerTypes: ["General store"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "No voucher on this card.",
  },
  {
    id: "b5",
    name: "10% Off Voucher",
    pool: "GENERAL",
    kind: "COUPON",
    reward: "10% OFF",
    costPerCard: 40,
    quantity: 10000,
    issued: 6342,
    claimed: 6018,
    weight: 35,
    retailerIds: [],
    locations: ["ALL"],
    retailerTypes: ["ALL"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "10% off voucher on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim.",
  },
  {
    id: "b6",
    name: "20% Off Next Purchase",
    pool: "GENERAL",
    kind: "COUPON",
    reward: "20% OFF",
    costPerCard: 80,
    quantity: 2000,
    issued: 1406,
    claimed: 1351,
    weight: 20,
    retailerIds: [],
    locations: ["ALL"],
    retailerTypes: ["Toys & gifts", "Gift shop"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "20% off on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim.",
  },
  {
    id: "b7",
    name: "10% Off Coupon",
    pool: "GENERAL",
    kind: "COUPON",
    reward: "10% OFF",
    costPerCard: 40,
    quantity: 20000,
    issued: 9120,
    claimed: 8704,
    weight: 30,
    retailerIds: [],
    locations: ["ALL"],
    retailerTypes: ["ALL"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "10% off voucher on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim.",
  },
  {
    id: "b8",
    name: "Free Code8 Pack",
    pool: "GENERAL",
    kind: "FREE_PRODUCT",
    reward: "Free Code8",
    costPerCard: 298,
    quantity: 300,
    issued: 211,
    claimed: 198,
    weight: 8,
    retailerIds: [],
    locations: ["Indore", "Jabalpur"],
    retailerTypes: ["Toys & gifts", "Stationery", "General store"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "Collect Free Code8 from this store within 48 hrs by showing the reward code.",
  },
  {
    id: "b9",
    name: "₹100 Gift Card",
    pool: "GENERAL",
    kind: "GIFT_VOUCHER",
    reward: "₹100 Gift Card",
    costPerCard: 100,
    quantity: 500,
    issued: 42,
    claimed: 38,
    weight: 12,
    retailerIds: [],
    locations: ["ALL"],
    retailerTypes: ["ALL"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "₹100 FunFlaze gift card. Use on your next purchase at this store within 48 hrs.",
  },
  {
    id: "b10",
    name: "Better Luck Next Time",
    pool: "GENERAL",
    kind: "BETTER_LUCK",
    reward: "Better luck next time",
    costPerCard: 0,
    quantity: null,
    issued: 8840,
    claimed: 0,
    weight: 8,
    retailerIds: [],
    locations: ["ALL"],
    retailerTypes: ["ALL"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "No voucher on this card.",
  },
  {
    id: "b11",
    name: "₹100 Gift Card",
    pool: "DEDICATED",
    kind: "GIFT_VOUCHER",
    reward: "₹100 Gift Card",
    costPerCard: 100,
    quantity: 80,
    issued: 12,
    claimed: 9,
    weight: 15,
    retailerIds: ["r1", "r4"],
    locations: ["Indore"],
    retailerTypes: ["General store", "Books"],
    campaignId: "c1",
    validFrom: "2026-10-15",
    validTo: "2026-11-30",
    status: "ACTIVE",
    terms: "₹100 FunFlaze gift card. Use on your next purchase at this store within 48 hrs.",
  },
];

export const adVideos: AdVideo[] = [
  {
    id: "v1",
    campaignId: "c1",
    title: "Scratch & Win Ad – English",
    language: "English",
    durationSec: 120,
    targetType: "ALL",
    target: "All cities (default)",
    weight: 1,
    views: 9850,
    completionRate: 86,
  },
  {
    id: "v2",
    campaignId: "c1",
    title: "Scratch & Win Ad – Hindi",
    language: "Hindi",
    durationSec: 120,
    targetType: "CITY",
    target: "Bhopal",
    weight: 1,
    views: 21430,
    completionRate: 89,
  },
  {
    id: "v3",
    campaignId: "c1",
    title: "Indore Special – Book Cricket",
    language: "Hindi",
    durationSec: 120,
    targetType: "CITY",
    target: "Indore",
    weight: 1,
    views: 6175,
    completionRate: 91,
  },
  {
    id: "v4",
    campaignId: "c1",
    title: "Scratch & Win Ad – Hindi (Jabalpur)",
    language: "Hindi",
    durationSec: 120,
    targetType: "CITY",
    target: "Jabalpur",
    weight: 1,
    views: 1890,
    completionRate: 84,
  },
];

export const productVideos: ProductVideo[] = [
  { id: "p1", itemCode: "BC-001", title: "Book Cricket – How to Play", product: "Book Cricket", category: "How to play", publishedAt: "2026-09-12", clicks: 3420, hidden: false },
  { id: "p2", itemCode: "BC-001", title: "Book Cricket – Family Match Night", product: "Book Cricket", category: "Gameplay", publishedAt: "2026-10-03", clicks: 1980, hidden: true },
  { id: "p8", itemCode: "FS-005", title: "FUSS – How to Play", product: "FUSS", category: "How to play", publishedAt: "2026-09-18", clicks: 1640, hidden: false },
  { id: "p3", itemCode: "MR-002", title: "Magno Rush – How to Play", product: "Magno Rush", category: "How to play", publishedAt: "2026-09-15", clicks: 2875, hidden: false },
  { id: "p4", itemCode: "MR-002", title: "Magno Rush – Gameplay Highlights", product: "Magno Rush", category: "Gameplay", publishedAt: "2026-10-20", clicks: 1640, hidden: true },
  { id: "p5", itemCode: "MA-003", title: "Mathzo Attack – How to Play", product: "Mathzo Attack", category: "How to play", publishedAt: "2026-09-28", clicks: 2210, hidden: false },
  { id: "p6", itemCode: "CD-004", title: "Choco Doodle – How to Play", product: "Choco Doodle", category: "How to play", publishedAt: "2026-10-25", clicks: 1325, hidden: false },
  { id: "p9", itemCode: "BE-006", title: "Build the Earth – How to Play", product: "Build the Earth", category: "How to play", publishedAt: "2026-10-28", clicks: 980, hidden: false },
  { id: "p10", itemCode: "CS-007", title: "Circle Shot – How to Play", product: "Circle Shot", category: "How to play", publishedAt: "2026-11-02", clicks: 870, hidden: false },
  { id: "p7", itemCode: "", title: "Behind the Scenes – Campaign Shoot", product: "—", category: "Brand", publishedAt: "2026-10-30", clicks: 0, hidden: true },
];

export const customers: Customer[] = [
  { id: "u1", phone: "9876543210", city: "Indore", firstSeen: "2026-10-16", scans: 9, claims: 6, lastRetailerId: "r1", blocked: false },
  { id: "u2", phone: "9123456780", city: "Bhopal", firstSeen: "2026-10-18", scans: 4, claims: 3, lastRetailerId: "r2", blocked: false },
  { id: "u3", phone: "9988776655", city: "Indore", firstSeen: "2026-10-20", scans: 12, claims: 7, lastRetailerId: "r4", blocked: false },
  { id: "u4", phone: "9000011111", city: "Jabalpur", firstSeen: "2026-10-22", scans: 2, claims: 1, lastRetailerId: "r3", blocked: false },
  { id: "u5", phone: "9811122233", city: "Bhopal", firstSeen: "2026-10-25", scans: 3, claims: 2, lastRetailerId: "r5", blocked: false },
  { id: "u6", phone: "9399988877", city: "Indore", firstSeen: "2026-10-26", scans: 41, claims: 29, lastRetailerId: "r9", blocked: true },
  { id: "u7", phone: "9755544433", city: "Indore", firstSeen: "2026-11-01", scans: 5, claims: 4, lastRetailerId: "r1", blocked: false },
  { id: "u8", phone: "9644433322", city: "Jabalpur", firstSeen: "2026-11-05", scans: 1, claims: 1, lastRetailerId: "r3", blocked: false },
];

export const claims: Claim[] = [
  { id: "cl1", code: "FZ-8K2Q-91XA", customerPhone: "9876543210", retailerId: "r1", batchId: "b1", status: "REDEEMED", at: "2026-11-12 18:42" },
  { id: "cl2", code: "FZ-3M7D-44PL", customerPhone: "9123456780", retailerId: "r2", batchId: "b2", status: "CLAIMED", at: "2026-11-12 18:20" },
  { id: "cl3", code: "FZ-9T1C-07RW", customerPhone: "9988776655", retailerId: "r4", batchId: "b5", status: "REDEEMED", at: "2026-11-12 17:55" },
  { id: "cl4", code: "FZ-2B6H-58KN", customerPhone: "9000011111", retailerId: "r3", batchId: "b7", status: "CLAIMED", at: "2026-11-12 17:31" },
  { id: "cl5", code: "FZ-6V4J-23QS", customerPhone: "9811122233", retailerId: "r5", batchId: "b6", status: "REDEEMED", at: "2026-11-12 16:48" },
  { id: "cl6", code: "FZ-5N8E-61TD", customerPhone: "9755544433", retailerId: "r1", batchId: "b8", status: "CLAIMED", at: "2026-11-12 16:10" },
  { id: "cl7", code: "FZ-1R3G-90MB", customerPhone: "9644433322", retailerId: "r2", batchId: "b5", status: "REDEEMED", at: "2026-11-12 15:37" },
  { id: "cl8", code: "FZ-7W2K-36HC", customerPhone: "9876543210", retailerId: "r1", batchId: "b7", status: "EXPIRED", at: "2026-10-30 12:05" },
  { id: "cl9", code: "FZ-4P9F-72ZY", customerPhone: "9988776655", retailerId: "r4", batchId: "b1", status: "REDEEMED", at: "2026-11-11 19:22" },
];

export const funnel = [
  { label: "QR scans", value: 48210 },
  { label: "Get reward", value: 30120 },
  { label: "Card scratched", value: 27440 },
  { label: "OTP verified", value: 22110 },
  { label: "Reward allotted", value: 18112 },
  { label: "Redeemed", value: 12340 },
];

export const getRetailer = (id: string) => retailers.find((r) => r.id === id);
export const getRetailerByToken = (token: string) => retailers.find((r) => r.qrToken === token);
export const getBatch = (id: string) => cardBatches.find((b) => b.id === id);

export const remaining = (b: CardBatch) => (b.quantity === null ? null : b.quantity - b.issued);

export const dedicatedFor = (retailerId: string) =>
  cardBatches.filter((b) => b.pool === "DEDICATED" && b.retailerIds.includes(retailerId));

const allows = <T extends string>(picked: ("ALL" | T)[], value: T) => picked.includes("ALL") || picked.includes(value);

export const generalFor = (r: Retailer) =>
  cardBatches.filter((b) => b.pool === "GENERAL" && allows(b.locations, r.city) && allows(b.retailerTypes, r.type));

export function findHowToPlay(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const playable = productVideos.filter((v) => !v.hidden && v.category === "How to play");
  const exact = playable.find((v) => v.itemCode.toLowerCase() === q || v.product.toLowerCase() === q);
  if (exact) return exact;
  const partial = playable.filter((v) => v.product.toLowerCase().includes(q));
  return partial.length === 1 ? partial[0] : null;
}

const isLive = (b: CardBatch) => b.status === "ACTIVE" && (b.quantity === null || b.issued < b.quantity);

export function drawCard(r: Retailer): { batch: CardBatch; from: CardPool } | null {
  const pick = (list: CardBatch[]) => {
    const live = list.filter((b) => isLive(b) && b.kind !== "BETTER_LUCK");
    const total = live.reduce((s, b) => s + b.weight, 0);
    if (total <= 0) return null;
    let roll = Math.random() * total;
    return live.find((b) => (roll -= b.weight) < 0) ?? null;
  };
  const dedicated = pick(dedicatedFor(r.id));
  if (dedicated) return { batch: dedicated, from: "DEDICATED" };
  const general = pick(generalFor(r));
  return general ? { batch: general, from: "GENERAL" } : null;
}

export function adVideoFor(r: Retailer) {
  const live = adVideos.filter((v) => v.campaignId === "c1");
  return (
    live.find((v) => v.targetType === "RETAILER" && v.target === r.id) ??
    live.find((v) => v.targetType === "CITY" && v.target === r.city) ??
    live.find((v) => v.targetType === "ALL")!
  );
}
