CREATE TYPE "public"."gender" AS ENUM('Men', 'Women', 'Unisex');--> statement-breakpoint
CREATE TYPE "public"."product_visibility" AS ENUM('public', 'seo_only');--> statement-breakpoint
CREATE TABLE "accessories" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"short_description" text NOT NULL,
	"description" text NOT NULL,
	"images" jsonb NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"price_currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"is_complementary" boolean DEFAULT false NOT NULL,
	"gift_tier" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account_login_otps" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"identity_type" varchar(20) NOT NULL,
	"identifier" varchar(255) NOT NULL,
	"destination_email" varchar(255) NOT NULL,
	"otp_hash" varchar(255) NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp NOT NULL,
	"consumed_at" timestamp,
	"ip_address" varchar(255),
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_analytics_reports" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"period_start" timestamp NOT NULL,
	"period_end" timestamp NOT NULL,
	"trigger" varchar(30) NOT NULL,
	"status" varchar(30) NOT NULL,
	"provider" varchar(50),
	"model" varchar(120),
	"input_hash" varchar(64) NOT NULL,
	"report" jsonb,
	"attempts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"error" text,
	"duration_ms" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "behavioral_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"path" varchar(2048),
	"element_id" varchar(255),
	"element_text" text,
	"section_name" varchar(255),
	"scroll_depth" integer,
	"dwell_time_ms" integer,
	"ip_address" varchar(255),
	"user_agent" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"title" varchar(500) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"excerpt" text NOT NULL,
	"content" text NOT NULL,
	"seo_title" varchar(500) NOT NULL,
	"seo_description" text NOT NULL,
	"seo_keywords" jsonb NOT NULL,
	"category" varchar(100) NOT NULL,
	"author" varchar(255) NOT NULL,
	"date" varchar(50) NOT NULL,
	"read_time" varchar(50) NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"image_url" varchar(2048),
	"related_product_id" varchar(255),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "blog_posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "cart_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"event_type" varchar(80) NOT NULL,
	"path" varchar(2048),
	"product_id" varchar(255),
	"product_name" varchar(255),
	"price" numeric(10, 2),
	"quantity" integer,
	"is_gift" boolean,
	"country" varchar(8),
	"ip_address" varchar(255),
	"user_agent" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog_categories" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" varchar(500) DEFAULT '' NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 200 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checkout_drafts" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"status" varchar(50) DEFAULT 'started' NOT NULL,
	"path" varchar(2048),
	"acquisition_source" varchar(100),
	"acquisition_category" varchar(50),
	"acquisition_referrer_host" varchar(255),
	"utm_source" varchar(120),
	"utm_medium" varchar(120),
	"utm_campaign" varchar(180),
	"utm_term" varchar(180),
	"utm_content" varchar(180),
	"full_name" varchar(255),
	"phone" varchar(50),
	"alternate_phone" varchar(50),
	"email" varchar(255),
	"address_line_1" text,
	"address_line_2" text,
	"city" varchar(255),
	"state" varchar(255),
	"pincode" varchar(20),
	"notes" text,
	"last_edited_field" varchar(100),
	"subtotal" numeric(10, 2),
	"shipping_fee" numeric(10, 2),
	"grand_total" numeric(10, 2),
	"pricing_breakdown" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cart_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"country" varchar(8),
	"ip_address" varchar(255),
	"user_agent" text,
	"lead_status" varchar(50) DEFAULT 'new' NOT NULL,
	"lead_notes" text,
	"last_contacted_at" timestamp,
	"next_follow_up_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"whatsapp_initiated_at" timestamp,
	CONSTRAINT "checkout_drafts_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "consent_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"decision" varchar(20) NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"path" varchar(2048),
	"referrer" varchar(2048),
	"ip_address" varchar(255),
	"user_agent" text,
	"language" varchar(50),
	"timezone" varchar(100),
	"platform" varchar(100),
	"screen_width" integer,
	"screen_height" integer,
	"cookie_enabled" boolean,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "corporate_gifting_leads" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"company_name" varchar(255) NOT NULL,
	"contact_name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(50) NOT NULL,
	"estimated_quantity" integer,
	"customization_details" text,
	"status" varchar(50) DEFAULT 'new' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupon_code_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255),
	"channel" varchar(30) NOT NULL,
	"event_type" varchar(50) DEFAULT 'sent' NOT NULL,
	"coupon_code" varchar(100),
	"destination" varchar(255),
	"path" varchar(2048),
	"referrer" varchar(2048),
	"country" varchar(8),
	"ip_address" varchar(255),
	"user_agent" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"code" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"type" varchar(20) NOT NULL,
	"value" numeric(10, 2) NOT NULL,
	"min_subtotal" numeric(10, 2) DEFAULT '0' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"display_in_cart" boolean DEFAULT true NOT NULL,
	"welcome_back_mode" varchar(30) DEFAULT 'cap_5' NOT NULL,
	"rules" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "coupons_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "customer_access_links" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"scope" varchar(20) NOT NULL,
	"resource_id" varchar(255) NOT NULL,
	"expires_at" timestamp NOT NULL,
	"revoked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_access_links_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "customer_account_sessions" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"token_hash" varchar(255) NOT NULL,
	"identity_type" varchar(20) NOT NULL,
	"identifier" varchar(255) NOT NULL,
	"email" varchar(255),
	"phone" varchar(50),
	"expires_at" timestamp NOT NULL,
	"last_used_at" timestamp DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	"ip_address" varchar(255),
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_account_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "customer_feedback" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"source" varchar(100) NOT NULL,
	"source_details" varchar(255),
	"rating" integer NOT NULL,
	"feedback_text" text,
	"contact_info" varchar(255),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"message_type" varchar(80) NOT NULL,
	"provider" varchar(50) DEFAULT 'resend' NOT NULL,
	"to_email" varchar(255) NOT NULL,
	"from_email" varchar(255) NOT NULL,
	"subject" text NOT NULL,
	"status" varchar(40) DEFAULT 'pending' NOT NULL,
	"provider_message_id" varchar(255),
	"related_type" varchar(80),
	"related_id" varchar(255),
	"error" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flyer_campaign_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"qr_id" varchar(255),
	"city" varchar(100) NOT NULL,
	"target_page" varchar(100) NOT NULL,
	"event_type" varchar(50) NOT NULL,
	"coupon_code" varchar(50),
	"session_id" varchar(255),
	"order_id" varchar(255),
	"revenue" numeric(10, 2),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "google_backup_connections" (
	"id" varchar(20) PRIMARY KEY NOT NULL,
	"google_sub" varchar(255) NOT NULL,
	"account_email" varchar(320) NOT NULL,
	"folder_id" varchar(255) NOT NULL,
	"refresh_ciphertext" text NOT NULL,
	"connected" boolean DEFAULT true NOT NULL,
	"weekly_enabled" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "google_backup_connections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "google_backup_runs" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"google_sub" varchar(255) NOT NULL,
	"trigger" varchar(20) NOT NULL,
	"scheduled_for" timestamp with time zone,
	"status" varchar(20) NOT NULL,
	"lease_until" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"spreadsheet_id" varchar(255),
	"spreadsheet_url" text,
	"error_code" varchar(80),
	"record_count" integer,
	"source_bytes" integer,
	"cells" integer,
	"table_counts" jsonb
);
--> statement-breakpoint
ALTER TABLE "google_backup_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "images" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"label" varchar(255) NOT NULL,
	"url" varchar(2048) NOT NULL,
	"link" varchar(2048),
	"usage" varchar(100) DEFAULT 'general' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"mime_type" varchar(100),
	"size_bytes" integer,
	"provider" varchar(40),
	"provider_asset_id" varchar(255),
	"provider_public_id" varchar(512),
	"width" integer,
	"height" integer,
	"format" varchar(40),
	"data_base64" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_correction_counters" (
	"financial_year" varchar(7) PRIMARY KEY NOT NULL,
	"last_number" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_corrections" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"invoice_id" varchar(100) NOT NULL,
	"kind" varchar(10) NOT NULL,
	"number" varchar(24) NOT NULL,
	"date" varchar(10) NOT NULL,
	"reason" text NOT NULL,
	"reference" varchar(255) NOT NULL,
	"amount_minor" numeric(18, 0) NOT NULL,
	"details" jsonb NOT NULL,
	"request_fingerprint" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_corrections_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "invoice_counters" (
	"financial_year" varchar(7) PRIMARY KEY NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_customer_links" (
	"invoice_id" varchar(100) PRIMARY KEY NOT NULL,
	"customer_id" varchar(100) NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_customers" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"email" varchar(320) DEFAULT '' NOT NULL,
	"phone" varchar(50) DEFAULT '' NOT NULL,
	"gstin" varchar(15) DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_item_suggestions" (
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"name" varchar(1000) NOT NULL,
	"category" varchar(20) NOT NULL,
	"unit" varchar(20) NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_reusable_defaults" (
	"id" varchar(30) PRIMARY KEY NOT NULL,
	"document" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_revisions" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"invoice_id" varchar(100) NOT NULL,
	"action" varchar(30) NOT NULL,
	"title" varchar(255) NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issued_invoices" (
	"invoice_id" varchar(100) PRIMARY KEY NOT NULL,
	"financial_year" varchar(7) NOT NULL,
	"invoice_number" varchar(16) NOT NULL,
	"document" jsonb NOT NULL,
	"issued_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "issued_invoices_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "live_chat_messages" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"sender" varchar(20) NOT NULL,
	"message" text NOT NULL,
	"telegram_message_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "live_chat_sessions" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"visitor_token_hash" varchar(64) NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"handling_mode" varchar(20) DEFAULT 'ai' NOT NULL,
	"page" varchar(2048),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "motion_media" (
	"gallery_group" varchar(20) DEFAULT 'production' NOT NULL,
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"title" varchar(180) NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"kind" varchar(10) NOT NULL,
	"url" text NOT NULL,
	"poster" text DEFAULT '' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"provider_file_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "motion_media_provider_file_id_unique" UNIQUE("provider_file_id")
);
--> statement-breakpoint
CREATE TABLE "order_edit_audits" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"order_id" varchar(255) NOT NULL,
	"change_type" varchar(80) NOT NULL,
	"reason" text,
	"actor" varchar(120) DEFAULT 'admin' NOT NULL,
	"before_snapshot" jsonb NOT NULL,
	"after_snapshot" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"coins_used" integer DEFAULT 0 NOT NULL,
	"coin_customer_key" text,
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"order_number" varchar(50) NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"status" varchar(50) DEFAULT 'whatsapp_initiated' NOT NULL,
	"checkout_channel" varchar(50) DEFAULT 'whatsapp' NOT NULL,
	"payment_method" varchar(100),
	"razorpay_order_id" varchar(255),
	"razorpay_payment_id" varchar(255),
	"captured_payment_amount" numeric(10, 2),
	"external_payment_receipt" jsonb,
	"payment_captured_at" timestamp,
	"payment_reconciled_at" timestamp,
	"payment_sync_status" varchar(50),
	"payment_attempt_count" integer,
	"shipping_method" varchar(100),
	"fulfillment_carrier" varchar(100),
	"tracking_number" varchar(120),
	"tracking_url" varchar(2048),
	"tracking_status" varchar(80),
	"tracking_last_checked_at" timestamp,
	"path" varchar(2048),
	"acquisition_source" varchar(100),
	"acquisition_category" varchar(50),
	"acquisition_referrer_host" varchar(255),
	"utm_source" varchar(120),
	"utm_medium" varchar(120),
	"utm_campaign" varchar(180),
	"utm_term" varchar(180),
	"utm_content" varchar(180),
	"full_name" varchar(255),
	"phone" varchar(50),
	"alternate_phone" varchar(50),
	"email" varchar(255),
	"address_line_1" text,
	"address_line_2" text,
	"city" varchar(255),
	"state" varchar(255),
	"pincode" varchar(20),
	"notes" text,
	"applied_coupon_code" varchar(50),
	"subtotal" numeric(10, 2),
	"shipping_fee" numeric(10, 2),
	"cod_fee" numeric(10, 2) DEFAULT '0' NOT NULL,
	"manual_adjustment" numeric(10, 2) DEFAULT '0' NOT NULL,
	"adjustment_reason" text,
	"grand_total" numeric(10, 2),
	"whatsapp_message" text,
	"cart_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"gift_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"country" varchar(8),
	"ip_address" varchar(255),
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"whatsapp_initiated_at" timestamp DEFAULT now() NOT NULL,
	"shipped_at" timestamp,
	"delivered_at" timestamp,
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" varchar(255) NOT NULL,
	"category_id" varchar(100) NOT NULL,
	"category_label" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"inspiration" varchar(255) NOT NULL,
	"inspiration_brand" varchar(255) NOT NULL,
	"wore_by" varchar(255),
	"wore_by_image_url" varchar(2048) DEFAULT 'https://placehold.co/600x600?text=Celeb' NOT NULL,
	"category" varchar(100) NOT NULL,
	"category_id" varchar(100) NOT NULL,
	"gender" "gender" NOT NULL,
	"images" jsonb NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"price_currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"description" text NOT NULL,
	"seo_description" text NOT NULL,
	"seo_keywords" jsonb NOT NULL,
	"badges" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" jsonb NOT NULL,
	"longevity" jsonb NOT NULL,
	"size" varchar(50) NOT NULL,
	"primary_blog_slug" varchar(255),
	"visibility" "product_visibility" DEFAULT 'public' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "qr_campaigns" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"city" varchar(100) NOT NULL,
	"target_page" varchar(100) NOT NULL,
	"target_url" varchar(2048) NOT NULL,
	"body_type" varchar(50) DEFAULT 'stars' NOT NULL,
	"eye_style" varchar(50) DEFAULT 'rounded' NOT NULL,
	"logo_type" varchar(50) DEFAULT 'hf-cursive' NOT NULL,
	"qr_code_svg" text,
	"scan_count" integer DEFAULT 0 NOT NULL,
	"last_scanned_at" timestamp,
	"archived_at" timestamp with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "qr_scan_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"campaign_id" varchar(255) NOT NULL,
	"visitor_id" uuid NOT NULL,
	"scanned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"device" varchar(20) NOT NULL,
	"browser" varchar(20) NOT NULL,
	"referrer_host" varchar(255),
	"bucket" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "razorpay_webhook_events" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"event" varchar(120) NOT NULL,
	"account_id" varchar(255),
	"local_order_id" varchar(255),
	"order_number" varchar(50),
	"razorpay_order_id" varchar(255),
	"razorpay_payment_id" varchar(255),
	"razorpay_refund_id" varchar(255),
	"razorpay_dispute_id" varchar(255),
	"razorpay_settlement_id" varchar(255),
	"razorpay_downtime_id" varchar(255),
	"entity_type" varchar(80),
	"entity_id" varchar(255),
	"status" varchar(80),
	"amount" numeric(14, 0),
	"currency" varchar(8),
	"matched" boolean DEFAULT false NOT NULL,
	"payload" jsonb NOT NULL,
	"event_created_at" timestamp,
	"received_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"product_id" varchar(255),
	"author" varchar(255) NOT NULL,
	"avatar_url" varchar(2048),
	"reviewer_city" varchar(255),
	"reviewer_language" varchar(50),
	"rating" numeric(2, 1) NOT NULL,
	"date" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "safe_diagnostics" (
	"reference" varchar(100) PRIMARY KEY NOT NULL,
	"code" varchar(60) NOT NULL,
	"occurred_at" timestamp DEFAULT now() NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_invoices" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "section_attribution" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"path" varchar(2048) NOT NULL,
	"section_name" varchar(255) NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"interactions" integer DEFAULT 0 NOT NULL,
	"conversions" integer DEFAULT 0 NOT NULL,
	"attribution_score" numeric(5, 2) DEFAULT '0' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "secure_checkout_sessions" (
	"id" varchar(100) PRIMARY KEY NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"owner_hash" varchar(64) NOT NULL,
	"order_id" varchar(100) NOT NULL,
	"order_number" varchar(50) NOT NULL,
	"expected_payment_minor" integer,
	"cart" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "secure_checkout_sessions_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "secure_checkout_sessions_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "secure_checkout_sessions_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "session_intelligence" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"intent_score" integer DEFAULT 0 NOT NULL,
	"abandonment_risk" integer DEFAULT 0 NOT NULL,
	"predicted_next_action" varchar(100),
	"top_abandonment_cause" varchar(100),
	"current_section" varchar(255),
	"total_interactions" integer DEFAULT 0 NOT NULL,
	"last_active_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "session_intelligence_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"key" varchar(120) PRIMARY KEY NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_notify_requests" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"product_id" varchar(255) NOT NULL,
	"product_name" varchar(255) NOT NULL,
	"email" varchar(255),
	"phone" varchar(50),
	"source_path" varchar(2048),
	"status" varchar(40) DEFAULT 'new' NOT NULL,
	"ip_address" varchar(255),
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_accounts" (
	"customer_key" text PRIMARY KEY NOT NULL,
	"phone" varchar(30),
	"email" varchar(255),
	"name" varchar(255) DEFAULT '' NOT NULL,
	"marketing_opt_in" boolean DEFAULT false NOT NULL,
	"consent_source" text,
	"consent_at" timestamp with time zone,
	"referral_code" varchar(30) NOT NULL,
	"last_login_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "growth_accounts_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
CREATE TABLE "growth_campaign_recipients" (
	"id" uuid PRIMARY KEY NOT NULL,
	"campaign_id" uuid NOT NULL,
	"customer_key" text NOT NULL,
	"phone" varchar(30) NOT NULL,
	"name" varchar(255) DEFAULT '' NOT NULL,
	"status" varchar(25) DEFAULT 'queued' NOT NULL,
	"provider_id" text,
	"error_code" varchar(100),
	"claimed_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "growth_campaign_recipients_provider_id_unique" UNIQUE("provider_id")
);
--> statement-breakpoint
CREATE TABLE "growth_campaigns" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" varchar(150) NOT NULL,
	"body" varchar(1000) NOT NULL,
	"link" varchar(2048) NOT NULL,
	"status" varchar(25) DEFAULT 'draft' NOT NULL,
	"template_name" varchar(255) NOT NULL,
	"language" varchar(20) DEFAULT 'en' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_coin_ledger" (
	"id" uuid PRIMARY KEY NOT NULL,
	"customer_key" text NOT NULL,
	"delta" integer NOT NULL,
	"source" text NOT NULL,
	"order_id" varchar(255),
	"kind" varchar(40) NOT NULL,
	"note" varchar(500) DEFAULT '' NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"voided" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "growth_coin_ledger_source_unique" UNIQUE("source")
);
--> statement-breakpoint
CREATE TABLE "growth_coin_reservations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"customer_key" text NOT NULL,
	"coins" integer NOT NULL,
	"order_id" varchar(255),
	"status" varchar(20) DEFAULT 'reserved' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revision" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "growth_coin_reservations_order_id_unique" UNIQUE("order_id")
);
--> statement-breakpoint
CREATE TABLE "growth_coupon_uses" (
	"order_id" varchar(255) PRIMARY KEY NOT NULL,
	"coupon_id" varchar(255) NOT NULL,
	"customer_key" text,
	"status" varchar(20) DEFAULT 'reserved' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_order_benefits" (
	"order_id" varchar(255) PRIMARY KEY NOT NULL,
	"customer_key" text,
	"reservation_id" uuid,
	"coins" integer DEFAULT 0 NOT NULL,
	"referral_code" varchar(30),
	"referral_discount" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_referrals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"referrer_key" text NOT NULL,
	"referred_key" text NOT NULL,
	"order_id" varchar(255) NOT NULL,
	"coins" integer NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "growth_referrals_referred_key_unique" UNIQUE("referred_key"),
	CONSTRAINT "growth_referrals_order_id_unique" UNIQUE("order_id")
);
--> statement-breakpoint
CREATE TABLE "growth_saved_segments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"filters" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_corrections" ADD CONSTRAINT "invoice_corrections_invoice_id_issued_invoices_invoice_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."issued_invoices"("invoice_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_customer_links" ADD CONSTRAINT "invoice_customer_links_invoice_id_saved_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."saved_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_customer_links" ADD CONSTRAINT "invoice_customer_links_customer_id_invoice_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."invoice_customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_revisions" ADD CONSTRAINT "invoice_revisions_invoice_id_saved_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."saved_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_invoices" ADD CONSTRAINT "issued_invoices_invoice_id_saved_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."saved_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_chat_messages" ADD CONSTRAINT "live_chat_messages_session_id_live_chat_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."live_chat_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_edit_audits" ADD CONSTRAINT "order_edit_audits_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_scan_events" ADD CONSTRAINT "qr_scan_events_campaign_id_qr_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."qr_campaigns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "growth_campaign_recipients" ADD CONSTRAINT "growth_campaign_recipients_campaign_id_growth_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."growth_campaigns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "growth_coin_ledger" ADD CONSTRAINT "growth_coin_ledger_customer_key_growth_accounts_customer_key_fk" FOREIGN KEY ("customer_key") REFERENCES "public"."growth_accounts"("customer_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "growth_coin_reservations" ADD CONSTRAINT "growth_coin_reservations_customer_key_growth_accounts_customer_key_fk" FOREIGN KEY ("customer_key") REFERENCES "public"."growth_accounts"("customer_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "growth_referrals" ADD CONSTRAINT "growth_referrals_referrer_key_growth_accounts_customer_key_fk" FOREIGN KEY ("referrer_key") REFERENCES "public"."growth_accounts"("customer_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_analytics_reports_status_created_idx" ON "ai_analytics_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "behavioral_events_created_idx" ON "behavioral_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "behavioral_events_session_created_idx" ON "behavioral_events" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "behavioral_events_visitor_created_idx" ON "behavioral_events" USING btree (("payload"->>'visitorId'),"created_at") WHERE "behavioral_events"."payload"->>'v' = '2';--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_categories_name_unique" ON "catalog_categories" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "google_backup_one_running" ON "google_backup_runs" USING btree ((true)) WHERE "google_backup_runs"."status" = 'running';--> statement-breakpoint
CREATE UNIQUE INDEX "google_backup_occurrence" ON "google_backup_runs" USING btree ("google_sub","scheduled_for") WHERE "google_backup_runs"."trigger" = 'scheduled';--> statement-breakpoint
CREATE INDEX "google_backup_runs_started" ON "google_backup_runs" USING btree ("started_at","id");--> statement-breakpoint
CREATE INDEX "invoice_revisions_invoice_idx" ON "invoice_revisions" USING btree ("invoice_id","created_at");--> statement-breakpoint
CREATE INDEX "live_chat_messages_session_created_idx" ON "live_chat_messages" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "live_chat_messages_telegram_idx" ON "live_chat_messages" USING btree ("telegram_message_id");--> statement-breakpoint
CREATE INDEX "live_chat_sessions_updated_idx" ON "live_chat_sessions" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "order_edit_audits_order_created_idx" ON "order_edit_audits" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "product_categories_product_category_unique" ON "product_categories" USING btree ("product_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "qr_scan_visitor_bucket" ON "qr_scan_events" USING btree ("campaign_id","visitor_id","bucket");--> statement-breakpoint
CREATE INDEX "qr_scan_campaign_time" ON "qr_scan_events" USING btree ("campaign_id","scanned_at");--> statement-breakpoint
CREATE INDEX "qr_scan_time" ON "qr_scan_events" USING btree ("scanned_at");--> statement-breakpoint
CREATE UNIQUE INDEX "growth_campaign_recipient_unique" ON "growth_campaign_recipients" USING btree ("campaign_id","customer_key");--> statement-breakpoint
CREATE INDEX "growth_campaign_queue" ON "growth_campaign_recipients" USING btree ("campaign_id","status");--> statement-breakpoint
CREATE INDEX "growth_ledger_customer" ON "growth_coin_ledger" USING btree ("customer_key","available_at");--> statement-breakpoint
CREATE INDEX "growth_reservation_customer" ON "growth_coin_reservations" USING btree ("customer_key","status");--> statement-breakpoint
CREATE INDEX "growth_coupon_usage" ON "growth_coupon_uses" USING btree ("coupon_id","customer_key","status");