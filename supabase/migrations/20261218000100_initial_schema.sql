-- VDCrafts: proposed initial Supabase database. Apply only to an empty staging project.
-- No real accounts, secrets, production records or file URLs in this migration.
-- All application tables are server-only at this stage: browser access denied.
-- Recreate users with Supabase Auth before importing identity-linked rows.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id),
  legacy_id text unique,
  full_name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  legacy_status text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

-- Keep historical object IDs as text so existing project URLs can remain stable.
-- The old created_by_id is retained as audit metadata; it is not an authorization field.

create table public.projects (
  id text primary key default gen_random_uuid()::text,
  "title" text,
  "description" text,
  "subject" text,
  "level" text,
  "chapter" text,
  "folder" text,
  "content" jsonb not null default '{}'::jsonb check (jsonb_typeof("content") = 'object'),
  "page_count" bigint check ("page_count" >= 0),
  "cover_color" text,
  "share_mode" text not null default 'none' check ("share_mode" in ('none', 'view', 'present', 'edit')),
  "share_token" text,
  "allow_copy" boolean,
  "favorite" boolean,
  "tags" jsonb not null default '[]'::jsonb check (jsonb_typeof("tags") = 'array'),
  "deleted_at" timestamptz,
  "share_expires_at" timestamptz,
  "share_viewers" jsonb not null default '[]'::jsonb check (jsonb_typeof("share_viewers") = 'array'),
  "owner_id" uuid references public.profiles(id) not null,
  "content_bytes" bigint check ("content_bytes" >= 0),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false
);

create table public.personal_components (
  id text primary key default gen_random_uuid()::text,
  "owner_id" uuid references public.profiles(id) not null,
  "title" text not null,
  "content" jsonb not null check (jsonb_typeof("content") = 'object'),
  "object_count" bigint not null check ("object_count" >= 0),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false
);

create table public.learning_progress (
  id text primary key default gen_random_uuid()::text,
  "user_id" uuid references public.profiles(id) not null,
  "slug" text not null,
  "favorite" boolean,
  "visited" boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (user_id, slug)
);

create table public.community_profiles (
  id text primary key default gen_random_uuid()::text,
  "user_id" uuid references public.profiles(id) not null,
  "alias" text not null,
  "enabled" boolean not null,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (user_id)
);

create table public.community_templates (
  id text primary key default gen_random_uuid()::text,
  "author_id" uuid references public.profiles(id) not null,
  "source_project_id" text references public.projects(id) not null,
  "title" text not null,
  "description" text,
  "category" text not null,
  "content" jsonb not null check (jsonb_typeof("content") = 'object'),
  "published" boolean not null,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (author_id, source_project_id)
);

create table public.community_reactions (
  id text primary key default gen_random_uuid()::text,
  "template_id" text references public.community_templates(id) not null,
  "user_id" uuid references public.profiles(id) not null,
  "kind" text not null check ("kind" in ('like', 'use')),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (template_id, user_id, kind)
);

create table public.resources (
  id text primary key default gen_random_uuid()::text,
  "title" text not null,
  "description" text not null,
  "subject" text,
  "level" text,
  "url" text,
  "order" bigint,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false
);

create table public.contact_messages (
  id text primary key default gen_random_uuid()::text,
  "name" text,
  "email" text not null,
  "topic" text check ("topic" in ('Question', 'Signaler un bug', 'Suggestion', 'Données personnelles')),
  "message" text not null,
  "description" text,
  "status" text default 'nouveau' check ("status" in ('nouveau', 'traite')),
  "handled_at" timestamptz,
  "handled_by" text,
  "notified_at" timestamptz,
  "notify_error" text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false
);

create table public.platform_config (
  id text primary key default gen_random_uuid()::text,
  "key" text not null,
  "plans" jsonb check (jsonb_typeof("plans") = 'object'),
  "ai" jsonb check (jsonb_typeof("ai") = 'object'),
  "billing" jsonb check (jsonb_typeof("billing") = 'object'),
  "note" text,
  "updated_by" text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (key)
);

create table public.subscriptions (
  id text primary key default gen_random_uuid()::text,
  "user_id" uuid references public.profiles(id) not null,
  "plan" text default 'free' check ("plan" in ('free', 'plus')),
  "status" text default 'incomplete' check ("status" in ('active', 'trialing', 'past_due', 'canceled', 'refunded', 'incomplete')),
  "provider" text,
  "sandbox" boolean,
  "price_cents" bigint check ("price_cents" >= 0),
  "currency" text,
  "current_period_start" timestamptz,
  "current_period_end" timestamptz,
  "cancel_at_period_end" boolean,
  "started_at" timestamptz,
  "canceled_at" timestamptz,
  "checkout_id" text,
  "payment_method" jsonb check (jsonb_typeof("payment_method") = 'object'),
  "last_payment_status" text,
  "notes" text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (user_id)
);

create table public.invoices (
  id text primary key default gen_random_uuid()::text,
  "user_id" uuid references public.profiles(id) not null,
  "number" text,
  "description" text,
  "amount_cents" bigint not null check ("amount_cents" >= 0),
  "currency" text,
  "status" text default 'open' check ("status" in ('paid', 'failed', 'refunded', 'open')),
  "period_start" timestamptz,
  "period_end" timestamptz,
  "paid_at" timestamptz,
  "sandbox" boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false
);

create table public.usage_counters (
  id text primary key default gen_random_uuid()::text,
  "scope" text not null default 'user' check ("scope" in ('user', 'global')),
  "user_id" uuid references public.profiles(id),
  "period" text not null,
  "ai_generations" bigint check ("ai_generations" >= 0),
  "ai_credits" numeric check ("ai_credits" >= 0),
  "blocked" bigint check ("blocked" >= 0),
  "minute_key" text,
  "minute_count" bigint check ("minute_count" >= 0),
  "last_call_at" timestamptz,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  check ((scope = 'user' and user_id is not null) or (scope = 'global' and user_id is null))
);

create table public.billing_events (
  id text primary key default gen_random_uuid()::text,
  "event_id" text not null,
  "type" text not null,
  "status" text default 'received' check ("status" in ('received', 'processed', 'ignored', 'failed')),
  "user_id" uuid references public.profiles(id),
  "message" text,
  "payload" jsonb check (jsonb_typeof("payload") = 'object'),
  "received_at" timestamptz,
  "processed_at" timestamptz,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id text,
  is_sample boolean not null default false,
  unique (event_id)
);

-- Only non-empty legacy sharing tokens are unique; never expose tokens via public lists.
create unique index projects_share_token_unique on public.projects (share_token) where share_token is not null and share_token <> '';
create index projects_owner_updated_idx on public.projects (owner_id, updated_date desc);
create index projects_owner_deleted_idx on public.projects (owner_id, deleted_at);
create index personal_components_owner_idx on public.personal_components (owner_id);
create index learning_progress_user_idx on public.learning_progress (user_id);
create index community_templates_published_idx on public.community_templates (published, created_date desc);
create index community_reactions_template_idx on public.community_reactions (template_id);
create index invoices_user_created_idx on public.invoices (user_id, created_date desc);
create index billing_events_user_idx on public.billing_events (user_id);
create unique index usage_counters_user_period_unique on public.usage_counters (user_id, period) where scope = 'user';
create unique index usage_counters_global_period_unique on public.usage_counters (period) where scope = 'global';

-- Deliberately no anonymous/authenticated policies.
-- Server-side authorization must be implemented and integration-tested before enabling any client access.
alter table public.profiles enable row level security;
revoke all privileges on table public.profiles from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.profiles to service_role;
alter table public.projects enable row level security;
revoke all privileges on table public.projects from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.projects to service_role;
alter table public.personal_components enable row level security;
revoke all privileges on table public.personal_components from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.personal_components to service_role;
alter table public.learning_progress enable row level security;
revoke all privileges on table public.learning_progress from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.learning_progress to service_role;
alter table public.community_profiles enable row level security;
revoke all privileges on table public.community_profiles from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.community_profiles to service_role;
alter table public.community_templates enable row level security;
revoke all privileges on table public.community_templates from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.community_templates to service_role;
alter table public.community_reactions enable row level security;
revoke all privileges on table public.community_reactions from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.community_reactions to service_role;
alter table public.resources enable row level security;
revoke all privileges on table public.resources from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.resources to service_role;
alter table public.contact_messages enable row level security;
revoke all privileges on table public.contact_messages from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.contact_messages to service_role;
alter table public.platform_config enable row level security;
revoke all privileges on table public.platform_config from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.platform_config to service_role;
alter table public.subscriptions enable row level security;
revoke all privileges on table public.subscriptions from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.subscriptions to service_role;
alter table public.invoices enable row level security;
revoke all privileges on table public.invoices from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.invoices to service_role;
alter table public.usage_counters enable row level security;
revoke all privileges on table public.usage_counters from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.usage_counters to service_role;
alter table public.billing_events enable row level security;
revoke all privileges on table public.billing_events from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.billing_events to service_role;

commit;
