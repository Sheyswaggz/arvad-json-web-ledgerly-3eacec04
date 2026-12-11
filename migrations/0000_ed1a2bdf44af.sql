CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean NOT NULL,
	"image" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);

--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);

--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

--> statement-breakpoint
CREATE TABLE "shell_workspace" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "shell_workspace_slug_unique" UNIQUE("slug")
);

--> statement-breakpoint
CREATE TABLE "shell_member" (
	"workspace_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "shell_member_workspace_id_user_id_pk" PRIMARY KEY("workspace_id","user_id")
);

--> statement-breakpoint
CREATE TABLE "shell_preference" (
	"workspace_id" text NOT NULL,
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "shell_preference_workspace_id_user_id_key_pk" PRIMARY KEY("workspace_id","user_id","key")
);

--> statement-breakpoint
CREATE TABLE "shell_push_event" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"channel" text NOT NULL,
	"topic" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);

--> statement-breakpoint
CREATE TABLE "shell_outbox" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text,
	"adapter" text NOT NULL,
	"kind" text NOT NULL,
	"recipient" text,
	"payload" jsonb NOT NULL,
	"redacted" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone
);

--> statement-breakpoint
CREATE TABLE "shell_file" (
	"key" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"size" integer NOT NULL,
	"width" integer,
	"height" integer,
	"permission" text,
	"created_by" text,
	"created_at" timestamp with time zone NOT NULL
);

--> statement-breakpoint
CREATE TABLE "shell_notification" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"params" jsonb NOT NULL,
	"target" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL
);

--> statement-breakpoint
CREATE TABLE "invoices_item" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"unit_price" integer NOT NULL,
	"unit" text NOT NULL,
	"tax_rate_id" text,
	"archived" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_item_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "invoices_item_unit_check" CHECK ("invoices_item"."unit" in ('each', 'hour', 'day', 'month', 'project'))
);

--> statement-breakpoint
CREATE TABLE "invoices_invoice" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"number" text,
	"title" text NOT NULL,
	"customer_id" text NOT NULL,
	"owner" text,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"issued_at" timestamp with time zone,
	"due_at" timestamp with time zone,
	"discount_kind" text NOT NULL,
	"discount_value" integer NOT NULL,
	"subtotal" integer NOT NULL,
	"discount_total" integer NOT NULL,
	"tax_total" integer NOT NULL,
	"total" integer NOT NULL,
	"paid" integer NOT NULL,
	"credited" integer NOT NULL,
	"balance" integer NOT NULL,
	"aging" text NOT NULL,
	"notes" text,
	"sent_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"reminders" integer NOT NULL,
	"late_fee" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_invoice_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "invoices_invoice_status_check" CHECK ("invoices_invoice"."status" in ('draft', 'sent', 'partial', 'overdue', 'paid')),
	CONSTRAINT "invoices_invoice_discount_kind_check" CHECK ("invoices_invoice"."discount_kind" in ('none', 'percent', 'amount')),
	CONSTRAINT "invoices_invoice_aging_check" CHECK ("invoices_invoice"."aging" in ('notDue', 'd1to30', 'd31to60', 'd61to90', 'd90plus'))
);

--> statement-breakpoint
CREATE TABLE "invoices_estimate" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"number" text,
	"title" text NOT NULL,
	"customer_id" text NOT NULL,
	"owner" text,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"issued_at" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"discount_kind" text NOT NULL,
	"discount_value" integer NOT NULL,
	"subtotal" integer NOT NULL,
	"discount_total" integer NOT NULL,
	"tax_total" integer NOT NULL,
	"total" integer NOT NULL,
	"invoice_id" text,
	"notes" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_estimate_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "invoices_estimate_status_check" CHECK ("invoices_estimate"."status" in ('draft', 'sent', 'accepted', 'declined', 'converted')),
	CONSTRAINT "invoices_estimate_discount_kind_check" CHECK ("invoices_estimate"."discount_kind" in ('none', 'percent', 'amount'))
);

--> statement-breakpoint
CREATE TABLE "invoices_line" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"invoice_id" text,
	"estimate_id" text,
	"item_id" text,
	"kind" text NOT NULL,
	"description" text,
	"quantity" numeric(14, 2) NOT NULL,
	"unit_price" integer NOT NULL,
	"discount_bps" integer NOT NULL,
	"tax_rate_id" text,
	"tax_bps" integer NOT NULL,
	"amount" integer NOT NULL,
	"tax" integer NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_line_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "invoices_line_kind_check" CHECK ("invoices_line"."kind" in ('item', 'lateFee'))
);

--> statement-breakpoint
CREATE TABLE "invoices_allocation" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"payment_id" text NOT NULL,
	"amount" integer NOT NULL,
	"applied_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_allocation_workspace_id_key" UNIQUE("workspace_id","id")
);

--> statement-breakpoint
CREATE TABLE "accounting_tax_rate" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"name" text NOT NULL,
	"rate" integer NOT NULL,
	"region" text,
	"archived" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_tax_rate_workspace_id_key" UNIQUE("workspace_id","id")
);

--> statement-breakpoint
CREATE TABLE "accounting_customer" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"contact" text,
	"phone" text,
	"address" text,
	"tax_number" text,
	"currency" text NOT NULL,
	"terms" integer NOT NULL,
	"tax_rate_id" text,
	"notes" text,
	"archived" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_customer_workspace_id_key" UNIQUE("workspace_id","id")
);

--> statement-breakpoint
CREATE TABLE "accounting_payment" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"method" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_payment_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "accounting_payment_method_check" CHECK ("accounting_payment"."method" in ('bankTransfer', 'card', 'cash', 'check', 'other'))
);

--> statement-breakpoint
CREATE TABLE "accounting_posting" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"entry" text NOT NULL,
	"account" text NOT NULL,
	"debit" integer NOT NULL,
	"credit" integer NOT NULL,
	"currency" text NOT NULL,
	"memo" text NOT NULL,
	"document" text NOT NULL,
	"customer_id" text,
	"posted_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_posting_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "accounting_posting_account_check" CHECK ("accounting_posting"."account" in ('receivables', 'revenue', 'discounts', 'salesTax', 'lateFees', 'cash'))
);

--> statement-breakpoint
CREATE TABLE "reports_report" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"source" text NOT NULL,
	"measure" text NOT NULL,
	"group_by" text NOT NULL,
	"bucket" text NOT NULL,
	"split_by" text,
	"filters" jsonb NOT NULL,
	"range" text NOT NULL,
	"range_on" text,
	"chart" text NOT NULL,
	"sort" text NOT NULL,
	"pinned" boolean NOT NULL,
	"author" text,
	"result" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "reports_report_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "reports_report_bucket_check" CHECK ("reports_report"."bucket" in ('day', 'week', 'month', 'quarter', 'year')),
	CONSTRAINT "reports_report_range_check" CHECK ("reports_report"."range" in ('all', 'last7', 'last30', 'last90', 'last365', 'thisMonth', 'thisQuarter', 'thisYear')),
	CONSTRAINT "reports_report_chart_check" CHECK ("reports_report"."chart" in ('bar', 'line', 'table')),
	CONSTRAINT "reports_report_sort_check" CHECK ("reports_report"."sort" in ('natural', 'valueDesc', 'valueAsc'))
);

--> statement-breakpoint
CREATE TABLE "reports_schedule" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"report_id" text NOT NULL,
	"frequency" text NOT NULL,
	"weekday" integer NOT NULL,
	"month_day" integer NOT NULL,
	"hour" integer NOT NULL,
	"recipients" jsonb NOT NULL,
	"status" text NOT NULL,
	"last_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "reports_schedule_workspace_id_key" UNIQUE("workspace_id","id"),
	CONSTRAINT "reports_schedule_frequency_check" CHECK ("reports_schedule"."frequency" in ('daily', 'weekly', 'monthly')),
	CONSTRAINT "reports_schedule_status_check" CHECK ("reports_schedule"."status" in ('active', 'paused'))
);

--> statement-breakpoint
CREATE TABLE "shell_hook_event" (
	"hook_id" text NOT NULL,
	"event_id" text NOT NULL,
	"workspace_id" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	CONSTRAINT "shell_hook_event_hook_id_event_id_pk" PRIMARY KEY("hook_id","event_id")
);

--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_member" ADD CONSTRAINT "shell_member_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_member" ADD CONSTRAINT "shell_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_preference" ADD CONSTRAINT "shell_preference_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_file" ADD CONSTRAINT "shell_file_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_file" ADD CONSTRAINT "shell_file_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_notification" ADD CONSTRAINT "shell_notification_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_notification" ADD CONSTRAINT "shell_notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_item" ADD CONSTRAINT "invoices_item_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_item" ADD CONSTRAINT "invoices_item_tax_rate_id_fk" FOREIGN KEY ("workspace_id","tax_rate_id") REFERENCES "accounting_tax_rate"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_invoice" ADD CONSTRAINT "invoices_invoice_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_invoice" ADD CONSTRAINT "invoices_invoice_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_invoice" ADD CONSTRAINT "invoices_invoice_customer_id_fk" FOREIGN KEY ("workspace_id","customer_id") REFERENCES "accounting_customer"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_estimate" ADD CONSTRAINT "invoices_estimate_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_estimate" ADD CONSTRAINT "invoices_estimate_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_estimate" ADD CONSTRAINT "invoices_estimate_customer_id_fk" FOREIGN KEY ("workspace_id","customer_id") REFERENCES "accounting_customer"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_estimate" ADD CONSTRAINT "invoices_estimate_invoice_id_fk" FOREIGN KEY ("workspace_id","invoice_id") REFERENCES "invoices_invoice"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_line" ADD CONSTRAINT "invoices_line_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_line" ADD CONSTRAINT "invoices_line_invoice_id_fk" FOREIGN KEY ("workspace_id","invoice_id") REFERENCES "invoices_invoice"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_line" ADD CONSTRAINT "invoices_line_estimate_id_fk" FOREIGN KEY ("workspace_id","estimate_id") REFERENCES "invoices_estimate"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_line" ADD CONSTRAINT "invoices_line_item_id_fk" FOREIGN KEY ("workspace_id","item_id") REFERENCES "invoices_item"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_line" ADD CONSTRAINT "invoices_line_tax_rate_id_fk" FOREIGN KEY ("workspace_id","tax_rate_id") REFERENCES "accounting_tax_rate"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_allocation" ADD CONSTRAINT "invoices_allocation_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_allocation" ADD CONSTRAINT "invoices_allocation_invoice_id_fk" FOREIGN KEY ("workspace_id","invoice_id") REFERENCES "invoices_invoice"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices_allocation" ADD CONSTRAINT "invoices_allocation_payment_id_fk" FOREIGN KEY ("workspace_id","payment_id") REFERENCES "accounting_payment"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_tax_rate" ADD CONSTRAINT "accounting_tax_rate_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_customer" ADD CONSTRAINT "accounting_customer_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_customer" ADD CONSTRAINT "accounting_customer_tax_rate_id_fk" FOREIGN KEY ("workspace_id","tax_rate_id") REFERENCES "accounting_tax_rate"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_payment" ADD CONSTRAINT "accounting_payment_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_payment" ADD CONSTRAINT "accounting_payment_customer_id_fk" FOREIGN KEY ("workspace_id","customer_id") REFERENCES "accounting_customer"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_posting" ADD CONSTRAINT "accounting_posting_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "accounting_posting" ADD CONSTRAINT "accounting_posting_customer_id_fk" FOREIGN KEY ("workspace_id","customer_id") REFERENCES "accounting_customer"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reports_report" ADD CONSTRAINT "reports_report_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reports_report" ADD CONSTRAINT "reports_report_author_user_id_fk" FOREIGN KEY ("author") REFERENCES "user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reports_schedule" ADD CONSTRAINT "reports_schedule_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reports_schedule" ADD CONSTRAINT "reports_schedule_report_id_fk" FOREIGN KEY ("workspace_id","report_id") REFERENCES "reports_report"("workspace_id","id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shell_hook_event" ADD CONSTRAINT "shell_hook_event_workspace_id_shell_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "shell_workspace"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "shell_member_user_idx" ON "shell_member" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "shell_push_event_channel_idx" ON "shell_push_event" USING btree ("channel","id");
--> statement-breakpoint
CREATE INDEX "shell_outbox_created_idx" ON "shell_outbox" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX "shell_file_workspace_idx" ON "shell_file" USING btree ("workspace_id");
--> statement-breakpoint
CREATE INDEX "shell_notification_user_idx" ON "shell_notification" USING btree ("workspace_id","user_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_item_owner_idx" ON "invoices_item" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_invoice_owner_idx" ON "invoices_invoice" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_invoice_status_idx" ON "invoices_invoice" USING btree ("workspace_id","status");
--> statement-breakpoint
CREATE INDEX "invoices_invoice_customer_id_idx" ON "invoices_invoice" USING btree ("workspace_id","customer_id");
--> statement-breakpoint
CREATE INDEX "invoices_estimate_owner_idx" ON "invoices_estimate" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_estimate_status_idx" ON "invoices_estimate" USING btree ("workspace_id","status");
--> statement-breakpoint
CREATE INDEX "invoices_line_owner_idx" ON "invoices_line" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_line_invoice_id_idx" ON "invoices_line" USING btree ("workspace_id","invoice_id");
--> statement-breakpoint
CREATE INDEX "invoices_line_estimate_id_idx" ON "invoices_line" USING btree ("workspace_id","estimate_id");
--> statement-breakpoint
CREATE INDEX "invoices_allocation_owner_idx" ON "invoices_allocation" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "invoices_allocation_invoice_id_idx" ON "invoices_allocation" USING btree ("workspace_id","invoice_id");
--> statement-breakpoint
CREATE INDEX "invoices_allocation_payment_id_idx" ON "invoices_allocation" USING btree ("workspace_id","payment_id");
--> statement-breakpoint
CREATE INDEX "accounting_tax_rate_owner_idx" ON "accounting_tax_rate" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "accounting_customer_owner_idx" ON "accounting_customer" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "accounting_customer_archived_idx" ON "accounting_customer" USING btree ("workspace_id","archived");
--> statement-breakpoint
CREATE INDEX "accounting_payment_owner_idx" ON "accounting_payment" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "accounting_payment_customer_id_idx" ON "accounting_payment" USING btree ("workspace_id","customer_id");
--> statement-breakpoint
CREATE INDEX "accounting_posting_owner_idx" ON "accounting_posting" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "accounting_posting_entry_idx" ON "accounting_posting" USING btree ("workspace_id","entry");
--> statement-breakpoint
CREATE INDEX "accounting_posting_account_idx" ON "accounting_posting" USING btree ("workspace_id","account");
--> statement-breakpoint
CREATE INDEX "reports_report_owner_idx" ON "reports_report" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "reports_report_source_idx" ON "reports_report" USING btree ("workspace_id","source");
--> statement-breakpoint
CREATE INDEX "reports_schedule_owner_idx" ON "reports_schedule" USING btree ("workspace_id","created_at");
--> statement-breakpoint
CREATE INDEX "reports_schedule_report_id_idx" ON "reports_schedule" USING btree ("workspace_id","report_id");
--> statement-breakpoint
CREATE INDEX "reports_schedule_status_idx" ON "reports_schedule" USING btree ("workspace_id","status");
--> statement-breakpoint
CREATE INDEX "shell_hook_event_workspace_idx" ON "shell_hook_event" USING btree ("workspace_id","received_at");
