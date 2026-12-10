import { sqliteTable, text, integer, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name"),
  mobileNumber: text("mobile_number"),
  avatar: text("avatar"),
  walletAddress: text("wallet_address"),
  referralCode: text("referral_code").notNull().unique(),
  referredBy: integer("referred_by").references((): AnySQLiteColumn => users.id),
  balance: text("balance").notNull().default("0.00"),
  role: text("role").notNull().default("user"), // user, admin, super_admin
  status: text("status").notNull().default("active"), // active, banned, blocked
  withdrawalBanned: integer("withdrawal_banned", { mode: "boolean" }).notNull().default(false), // true if banned from withdrawals
  withdrawalBanReason: text("withdrawal_ban_reason"), // Reason for withdrawal ban
  tradeWinRate: text("trade_win_rate").default("50.00"), // Percentage for trade outcomes
  winPercentage: text("win_percentage").notNull().default("85.00"), // Admin-controlled profit percentage when winning (e.g., 35%, 85%, 120%)
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const trades = sqliteTable("trades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  pair: text("pair").notNull().default("BTC/USDT"),
  tradeType: text("trade_type").notNull(), // 'buy' or 'sell'
  amount: text("amount").notNull(),
  entryPrice: text("entry_price").notNull(),
  duration: text("duration").notNull(), // in minutes
  startTime: integer("start_time", { mode: "timestamp_ms" }).notNull(),
  endTime: integer("end_time", { mode: "timestamp_ms" }).notNull(),
  result: text("result"), // 'win', 'loss', or null if ongoing
  pnl: text("pnl"), // profit/loss amount
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // 'deposit' or 'withdrawal' or 'credit'
  cryptocurrency: text("cryptocurrency").notNull().default("USDT"), // 'USDT', 'TRX', 'ETH', 'BTC'
  amount: text("amount").notNull(), // Support larger amounts with 2 decimal places
  status: text("status").notNull().default("pending"), // 'pending', 'auto_confirmed', 'manually_confirmed', 'approved', 'declined', 'completed', 'failed', 'rejected'
  walletAddress: text("wallet_address"),
  network: text("network"), // 'TRC20', 'ERC20', 'BTC', 'BSC', etc.
  transactionHash: text("transaction_hash").unique(), // TXID - must be unique to prevent double claims
  adminNote: text("admin_note"), // Admin notes for approval/decline
  approvedBy: integer("approved_by").references(() => users.id), // Admin who approved/declined
  isFirstDeposit: integer("is_first_deposit", { mode: "boolean" }).notNull().default(false),
  referralBonusProcessed: integer("referral_bonus_processed", { mode: "boolean" }).notNull().default(false),
  proofFilePath: text("proof_file_path"), // Path to uploaded proof file
  proofFileName: text("proof_file_name"), // Original filename
  depositWalletAddress: text("deposit_wallet_address"), // Snapshot of the wallet address used at submission
  validationStatus: text("validation_status"), // 'pending_validation', 'validating', 'validated', 'failed', 'manual_review'
  confirmationCount: integer("confirmation_count").default(0), // Number of blockchain confirmations
  validatedAmount: text("validated_amount"), // Amount found on blockchain
  validatedContract: text("validated_contract"), // Token contract verified
  validationLog: text("validation_log"), // JSON log of all validation steps
  autoValidatedAt: integer("auto_validated_at", { mode: "timestamp_ms" }), // When auto-validation completed
  manuallyValidatedAt: integer("manually_validated_at", { mode: "timestamp_ms" }), // When admin manually approved
  lastValidationCheck: integer("last_validation_check", { mode: "timestamp_ms" }), // Last time validation was checked
  receiptTxid: text("receipt_txid"), // System-generated TXID for withdrawal receipts
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const referrals = sqliteTable("referrals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  referrerId: integer("referrer_id").notNull().references(() => users.id),
  referredUserId: integer("referred_user_id").notNull().references(() => users.id),
  rewardAmount: text("reward_amount").notNull().default("10.00"),
  bonusAmount: text("bonus_amount").default("0.00"), // 50% of first deposit
  hasReceivedBonus: integer("has_received_bonus", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const siteConfig = sqliteTable("site_config", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedBy: integer("updated_by").references(() => users.id),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const kycVerifications = sqliteTable("kyc_verifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  fullName: text("full_name").notNull(),
  idFrontImage: text("id_front_image").notNull(), // Base64 encoded image
  idBackImage: text("id_back_image").notNull(), // Base64 encoded image
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  adminNote: text("admin_note"),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  submittedAt: integer("submitted_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" }),
});

export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  token: text("token").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  used: integer("used", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const blacklist = sqliteTable("blacklist", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type").notNull(), // 'email' or 'phone'
  value: text("value").notNull().unique(), // the email or phone number to blacklist
  reason: text("reason"), // optional reason for blacklisting
  addedBy: integer("added_by").references(() => users.id), // admin who added it
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const depositWallets = sqliteTable("deposit_wallets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  network: text("network").notNull(), // 'TRC20', 'ERC20', 'BSC', 'BTC'
  address: text("address").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

// Visitor tracking for admin alerts
export const siteVisits = sqliteTable("site_visits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id), // null if not logged in
  ipAddress: text("ip_address").notNull(),
  country: text("country"),
  city: text("city"),
  isp: text("isp"),
  deviceType: text("device_type"), // 'mobile', 'desktop', 'tablet'
  browser: text("browser"),
  os: text("os"),
  userAgent: text("user_agent"),
  pageVisited: text("page_visited"),
  isVpn: integer("is_vpn", { mode: "boolean" }).default(false),
  isProxy: integer("is_proxy", { mode: "boolean" }).default(false),
  securityFlags: text("security_flags"), // JSON array of flags
  telegramAlertSent: integer("telegram_alert_sent", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

// Track IP history per user for security monitoring
export const userIpHistory = sqliteTable("user_ip_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  ipAddress: text("ip_address").notNull(),
  country: text("country"),
  city: text("city"),
  isVpn: integer("is_vpn", { mode: "boolean" }).default(false),
  firstSeenAt: integer("first_seen_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  visitCount: integer("visit_count").default(1),
});

// High-risk countries list
export const highRiskCountries = sqliteTable("high_risk_countries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  countryCode: text("country_code").notNull().unique(),
  countryName: text("country_name").notNull(),
  riskLevel: text("risk_level").default("high"), // 'high', 'medium'
  addedBy: integer("added_by").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
});

export const GIFT_CARD_CURRENCIES = [
  { code: "USD", name: "United States Dollar" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "PHP", name: "Philippine Peso" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "NGN", name: "Nigerian Naira" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "INR", name: "Indian Rupee" },
  { code: "AED", name: "UAE Dirham" },
  { code: "ZAR", name: "South African Rand" },
  { code: "MYR", name: "Malaysian Ringgit" },
  { code: "THB", name: "Thai Baht" },
] as const;

export const GIFT_CARD_FORMATS = ["E-Gift Card", "Physical Gift Card"] as const;

export const giftCardRedemptions = sqliteTable("gift_card_redemptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  giftCardType: text("gift_card_type").notNull(),
  giftCardCode: text("gift_card_code").notNull(),
  giftCardCodeHash: text("gift_card_code_hash").notNull(),
  giftCardCurrency: text("gift_card_currency").notNull().default("USD"),
  giftCardFormat: text("gift_card_format").notNull().default("E-Gift Card"),
  giftCardAmount: text("gift_card_amount").notNull(),
  amountUsd: text("amount_usd"),
  usdtCredited: text("usdt_credited"),
  processingFee: text("processing_fee"),
  exchangeRate: text("exchange_rate"),
  imageUrl: text("image_url").notNull(),
  status: text("status").notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`),
  reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" }),
  reviewedBy: integer("reviewed_by").references(() => users.id),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  referralCode: true,
  createdAt: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const insertTradeSchema = createInsertSchema(trades).omit({
  id: true,
  userId: true,
  entryPrice: true,
  startTime: true,
  endTime: true,
  result: true,
  pnl: true,
  isActive: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  userId: true,
  status: true,
  transactionHash: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  cryptocurrency: z.enum([
    "USDT", "TRX", "ETH", "BTC", // Original options
    "USDT TRC20", "USDT ERC20", // USDT variants
    "USDC TRC20", "USDC ERC20", // USDC variants  
    "BNB BSC", "BUSD BSC"       // BSC options
  ]),
  type: z.enum(["deposit", "withdrawal"]),
  network: z.string().optional(),
});

export const updateProfileSchema = z.object({
  username: z.string().min(3).optional(),
  email: z.string().email().optional(),
  fullName: z.string().optional(),
  mobileNumber: z.string().optional(),
  avatar: z.string().optional(),
  walletAddress: z.string().optional(),
});

// Admin schemas
export const adminUpdateUserSchema = z.object({
  username: z.string().min(3).optional(),
  email: z.string().email().optional(),
  balance: z.string().optional(),
  status: z.enum(["active", "banned", "blocked"]).optional(),
  role: z.enum(["user", "admin", "super_admin"]).optional(),
  withdrawalBanned: z.boolean().optional(),
  withdrawalBanReason: z.string().optional(),
  tradeWinRate: z.string().nullable().optional(),
  winPercentage: z.string().optional(),
  password: z.string().optional(),
});

export const adminTransactionActionSchema = z.object({
  action: z.enum(["approve", "decline"]),
  adminNote: z.string().optional(),
});

export const siteConfigUpdateSchema = z.object({
  key: z.string(),
  value: z.string(),
  description: z.string().optional(),
});

export const insertSiteConfigSchema = createInsertSchema(siteConfig).omit({
  id: true,
  updatedAt: true,
});

export const insertKycSchema = createInsertSchema(kycVerifications).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
});

export const kycReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  adminNote: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Password confirmation is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const changePasswordFormSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Password confirmation is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const insertBlacklistSchema = createInsertSchema(blacklist).omit({
  id: true,
  createdAt: true,
}).extend({
  type: z.enum(["email", "phone"]),
  value: z.string().min(1, "Value is required"),
  reason: z.string().optional(),
});

export const adminTopupSchema = z.object({
  userId: z.number().positive("User ID is required"),
  amount: z.string().min(1, "Amount is required"),
  note: z.string().optional(),
});

export const insertDepositWalletSchema = createInsertSchema(depositWallets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  network: z.enum(["TRC20", "ERC20", "BSC", "BTC"]),
});

export const depositWithTxidSchema = z.object({
  amount: z.string().min(1, "Amount is required"),
  cryptocurrency: z.enum([
    "USDT", "TRX", "ETH", "BTC",
    "USDT TRC20", "USDT ERC20",
    "USDC TRC20", "USDC ERC20",
    "BNB BSC", "BUSD BSC"
  ]),
  network: z.enum(["TRC20", "ERC20", "BSC", "BTC"]),
  transactionHash: z.string().min(10, "Valid transaction hash is required"),
});

export const adminDepositActionSchema = z.object({
  action: z.enum(["approve", "reject", "override_approve"]),
  adminNote: z.string().optional(),
});

export const GIFT_CARD_TYPES = [
  "Amazon Gift Card",
  "Apple App Store & iTunes Gift Card",
  "Google Play Gift Card",
  "Visa Prepaid Gift Card",
  "Mastercard Prepaid Gift Card",
  "Steam Gift Card",
  "PlayStation Store Gift Card",
  "Xbox Gift Card",
  "Netflix Gift Card",
  "Spotify Gift Card",
  "Razer Gold Gift Card",
] as const;

export const insertGiftCardSchema = z.object({
  giftCardType: z.enum(GIFT_CARD_TYPES as unknown as [string, ...string[]]),
  giftCardCode: z.string().min(1, "Gift card code is required"),
  giftCardCurrency: z.string().min(1, "Currency is required"),
  giftCardFormat: z.enum(GIFT_CARD_FORMATS as unknown as [string, ...string[]]),
  giftCardAmount: z.string().min(1, "Amount is required"),
});

export const adminGiftCardActionSchema = z.object({
  action: z.enum(["approve", "decline"]),
  adminNote: z.string().optional(),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginData = z.infer<typeof loginSchema>;
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
export type AdminUpdateUser = z.infer<typeof adminUpdateUserSchema>;
export type AdminTransactionAction = z.infer<typeof adminTransactionActionSchema>;
export type SiteConfigUpdate = z.infer<typeof siteConfigUpdateSchema>;
export type InsertSiteConfig = z.infer<typeof insertSiteConfigSchema>;
export type InsertKyc = z.infer<typeof insertKycSchema>;
export type KycReview = z.infer<typeof kycReviewSchema>;
export type ForgotPassword = z.infer<typeof forgotPasswordSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export type User = typeof users.$inferSelect;
export type Trade = typeof trades.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
export type SiteConfig = typeof siteConfig.$inferSelect;
export type KycVerification = typeof kycVerifications.$inferSelect;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type Blacklist = typeof blacklist.$inferSelect;
export type InsertBlacklist = z.infer<typeof insertBlacklistSchema>;
export type AdminTopup = z.infer<typeof adminTopupSchema>;
export type DepositWallet = typeof depositWallets.$inferSelect;
export type InsertDepositWallet = z.infer<typeof insertDepositWalletSchema>;
export type DepositWithTxid = z.infer<typeof depositWithTxidSchema>;
export type AdminDepositAction = z.infer<typeof adminDepositActionSchema>;
export type SiteVisit = typeof siteVisits.$inferSelect;
export type UserIpHistory = typeof userIpHistory.$inferSelect;
export type HighRiskCountry = typeof highRiskCountries.$inferSelect;
export type GiftCardRedemption = typeof giftCardRedemptions.$inferSelect;
export type InsertGiftCard = z.infer<typeof insertGiftCardSchema>;
export type AdminGiftCardAction = z.infer<typeof adminGiftCardActionSchema>;
