import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../supabase/migrations/20261218000100_initial_schema.sql", import.meta.url), "utf8");
const entities = {
  "BillingEvent": "billing_events",
  "CommunityProfile": "community_profiles",
  "CommunityReaction": "community_reactions",
  "CommunityTemplate": "community_templates",
  "ContactMessage": "contact_messages",
  "Invoice": "invoices",
  "LearningProgress": "learning_progress",
  "PersonalComponent": "personal_components",
  "PlatformConfig": "platform_config",
  "Project": "projects",
  "Ressource": "resources",
  "Subscription": "subscriptions",
  "UsageCounter": "usage_counters"
};
const tables = ["profiles", ...Object.values(entities)];

test("initial schema covers all existing Base44 fields", () => {
  for (const [entity, table] of Object.entries(entities)) {
    const source = JSON.parse(readFileSync(new URL(`../base44/entities/${entity}.jsonc`, import.meta.url), "utf8"));
    const start = sql.indexOf(`create table public.${table} (\n`);
    assert.ok(start >= 0, table);
    const block = sql.slice(start, sql.indexOf("\n);", start));
    for (const field of Object.keys(source.properties)) {
      assert.ok(block.includes(`"${field}" `), `${entity}.${field}`);
    }
    for (const field of ["id", "created_date", "updated_date", "created_by_id", "is_sample"]) {
      assert.match(block, new RegExp(`^  ${field} `, "m"));
    }
  }
});

test("initial tables explicitly deny direct client access", () => {
  for (const table of tables) {
    assert.ok(sql.includes(`alter table public.${table} enable row level security;`));
    assert.ok(sql.includes(`revoke all privileges on table public.${table} from public, anon, authenticated, service_role;`));
    assert.ok(sql.includes(`grant select, insert, update, delete on table public.${table} to service_role;`));
  }
  assert.equal((sql.match(/^create table public\./gm) || []).length, tables.length);
  assert.doesNotMatch(sql, /^\s*create\s+policy\b/im);
  assert.doesNotMatch(sql, /^\s*insert\s+into\b/im);
});

test("account references use UUID profiles, object IDs remain text", () => {
  assert.match(sql, /id uuid primary key references auth\.users\(id\)/);
  assert.match(sql, /legacy_id text unique/);
  assert.match(sql, /"owner_id" uuid references public\.profiles\(id\) not null/);
  assert.match(sql, /id text primary key default gen_random_uuid\(\)::text/);
});
