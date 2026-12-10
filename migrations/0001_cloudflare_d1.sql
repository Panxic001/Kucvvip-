PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "users" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "username" TEXT NOT NULL UNIQUE,
  "email" TEXT NOT NULL UNIQUE,
  "password" TEXT NOT NULL,
  "full_name" TEXT,
  "mobile_number" TEXT,
  "avatar" TEXT,
  "wallet_address" TEXT,
  "referral_code" TEXT NOT NULL UNIQUE,
  "referred_by" INTEGER REFERENCES "users"("id"),
  "balance" TEXT NOT NULL DEFAULT '0.00',
  "role" TEXT NOT NULL DEFAULT 'user',
  "status" TEXT NOT NULL DEFAULT 'active',
  "withdrawal_banned" INTEGER NOT NULL DEFAULT 0,
  "withdrawal_ban_reason" TEXT,
  "trade_win_rate" TEXT DEFAULT '50.00',
  "win_percentage" TEXT NOT NULL DEFAULT '85.00',
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "trades" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "pair" TEXT NOT NULL DEFAULT 'BTC/USDT',
  "trade_type" TEXT NOT NULL,
  "amount" TEXT NOT NULL,
  "entry_price" TEXT NOT NULL,
  "duration" TEXT NOT NULL,
  "start_time" INTEGER NOT NULL,
  "end_time" INTEGER NOT NULL,
  "result" TEXT,
  "pnl" TEXT,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "transactions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "type" TEXT NOT NULL,
  "cryptocurrency" TEXT NOT NULL DEFAULT 'USDT',
  "amount" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "wallet_address" TEXT,
  "network" TEXT,
  "transaction_hash" TEXT UNIQUE,
  "admin_note" TEXT,
  "approved_by" INTEGER REFERENCES "users"("id"),
  "is_first_deposit" INTEGER NOT NULL DEFAULT 0,
  "referral_bonus_processed" INTEGER NOT NULL DEFAULT 0,
  "proof_file_path" TEXT,
  "proof_file_name" TEXT,
  "deposit_wallet_address" TEXT,
  "validation_status" TEXT,
  "confirmation_count" INTEGER DEFAULT 0,
  "validated_amount" TEXT,
  "validated_contract" TEXT,
  "validation_log" TEXT,
  "auto_validated_at" INTEGER,
  "manually_validated_at" INTEGER,
  "last_validation_check" INTEGER,
  "receipt_txid" TEXT,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000),
  "updated_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "referrals" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "referrer_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "referred_user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "reward_amount" TEXT NOT NULL DEFAULT '10.00',
  "bonus_amount" TEXT DEFAULT '0.00',
  "has_received_bonus" INTEGER NOT NULL DEFAULT 0,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "site_config" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "key" TEXT NOT NULL UNIQUE,
  "value" TEXT NOT NULL,
  "description" TEXT,
  "updated_by" INTEGER REFERENCES "users"("id"),
  "updated_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "kyc_verifications" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "full_name" TEXT NOT NULL,
  "id_front_image" TEXT NOT NULL,
  "id_back_image" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "admin_note" TEXT,
  "reviewed_by" INTEGER REFERENCES "users"("id"),
  "submitted_at" INTEGER DEFAULT (unixepoch() * 1000),
  "reviewed_at" INTEGER
);

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "token" TEXT NOT NULL UNIQUE,
  "expires_at" INTEGER NOT NULL,
  "used" INTEGER NOT NULL DEFAULT 0,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "blacklist" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "type" TEXT NOT NULL,
  "value" TEXT NOT NULL UNIQUE,
  "reason" TEXT,
  "added_by" INTEGER REFERENCES "users"("id"),
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "deposit_wallets" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "network" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "updated_by" INTEGER REFERENCES "users"("id"),
  "created_at" INTEGER DEFAULT (unixepoch() * 1000),
  "updated_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "site_visits" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER REFERENCES "users"("id"),
  "ip_address" TEXT NOT NULL,
  "country" TEXT,
  "city" TEXT,
  "isp" TEXT,
  "device_type" TEXT,
  "browser" TEXT,
  "os" TEXT,
  "user_agent" TEXT,
  "page_visited" TEXT,
  "is_vpn" INTEGER DEFAULT 0,
  "is_proxy" INTEGER DEFAULT 0,
  "security_flags" TEXT,
  "telegram_alert_sent" INTEGER DEFAULT 0,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "user_ip_history" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "ip_address" TEXT NOT NULL,
  "country" TEXT,
  "city" TEXT,
  "is_vpn" INTEGER DEFAULT 0,
  "first_seen_at" INTEGER DEFAULT (unixepoch() * 1000),
  "last_seen_at" INTEGER DEFAULT (unixepoch() * 1000),
  "visit_count" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "high_risk_countries" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "country_code" TEXT NOT NULL UNIQUE,
  "country_name" TEXT NOT NULL,
  "risk_level" TEXT DEFAULT 'high',
  "added_by" INTEGER REFERENCES "users"("id"),
  "created_at" INTEGER DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS "gift_card_redemptions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "gift_card_type" TEXT NOT NULL,
  "gift_card_code" TEXT NOT NULL,
  "gift_card_code_hash" TEXT NOT NULL,
  "gift_card_currency" TEXT NOT NULL DEFAULT 'USD',
  "gift_card_format" TEXT NOT NULL DEFAULT 'E-Gift Card',
  "gift_card_amount" TEXT NOT NULL,
  "amount_usd" TEXT,
  "usdt_credited" TEXT,
  "processing_fee" TEXT,
  "exchange_rate" TEXT,
  "image_url" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "admin_note" TEXT,
  "created_at" INTEGER DEFAULT (unixepoch() * 1000),
  "reviewed_at" INTEGER,
  "reviewed_by" INTEGER REFERENCES "users"("id")
);
