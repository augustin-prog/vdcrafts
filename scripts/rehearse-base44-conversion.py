#!/usr/bin/env python3
"""Offline rehearsal: Base44 CSV → typed migration records. Never writes records.

The synthetic account UUIDs are for inspection only, never for a real import.
This checks the known baseline schema, NOT PostgreSQL itself or the live Auth API.
"""
import argparse
import csv
from datetime import datetime, timezone
from decimal import Decimal
import json
from pathlib import Path
import re
import runpy
import uuid

HERE = Path(__file__).resolve().parent
helpers = runpy.run_path(str(HERE / "verify-base44-backups.py"))
read_csv = helpers["read_csv"]
email_key = helpers["email_key"]
validate_identities = helpers["validate_identities"]
referenced_files = helpers["referenced_files"]
ENTITIES = helpers["ENTITIES"]
TABLES = dict(zip(ENTITIES, (
    "projects", "personal_components", "learning_progress", "community_profiles",
    "community_templates", "community_reactions", "resources", "contact_messages",
    "platform_config", "subscriptions", "invoices", "usage_counters", "billing_events",
), strict=True))
SCHEMA = HERE.parent / "supabase/migrations/20261218000100_initial_schema.sql"

# Unique business keys in the initial SQL (in addition to each primary key).
UNIQUE = {
    "Project": (("share_token",),),
    "LearningProgress": (("user_id", "slug"),),
    "CommunityProfile": (("user_id",),),
    "CommunityTemplate": (("author_id", "source_project_id"),),
    "CommunityReaction": (("template_id", "user_id", "kind"),),
    "PlatformConfig": (("key",),),
    "Subscription": (("user_id",),),
    "BillingEvent": (("event_id",),),
}

def contracts(path=SCHEMA):
    # This intentionally recognizes the checked-in initial schema format only.
    # Fail closed if a column/type/constraint format is not understood.
    result = {}
    for table, body in re.findall(r"create table public\.(\w+) \(\n(.*?)\n\);", path.read_text(), re.S):
        fields = {}
        for raw in body.splitlines():
            line = raw.strip().removesuffix(",")
            if line.startswith(("unique (", "check (")):
                continue  # These multi-column constraints are checked separately.
            match = re.fullmatch(r'"?(\w+)"? (uuid|text|jsonb|bigint|numeric|boolean|timestamptz)\b(.*)', line)
            if not match:
                raise ValueError("Unrecognized baseline column")
            name, kind, constraints = match.groups()
            fields[name] = (kind, constraints)
        result[table] = fields
    if set(result) != ({"profiles"} | set(TABLES.values())):
        raise ValueError("Unexpected baseline tables")
    return result

def strict_json(value):
    def invalid(_):
        raise ValueError("Non-finite JSON value")
    return json.loads(value, parse_constant=invalid)

def typed_value(entity, name, value, kind, rules, ids, emails, assume_naive_utc=False):
    if value == "":
        if "not null" in rules or "primary key" in rules:
            if kind == "jsonb" and "default '[]'" in rules:
                return []
            raise ValueError("Missing required field")
        return None
    if kind == "uuid":
        return ids[value]
    if kind == "boolean":
        if value not in ("true", "false"):
            raise ValueError("Invalid boolean")
        return value == "true"
    if kind == "bigint":
        if not re.fullmatch(r"-?\d+", value):
            raise ValueError("Invalid bigint")
        parsed = int(value)
        if not -(2**63) <= parsed < 2**63:
            raise ValueError("Bigint out of range")
    elif kind == "numeric":
        parsed = Decimal(value)
        if not parsed.is_finite():
            raise ValueError("Non-finite numeric")
    elif kind == "timestamptz":
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.utcoffset() is None:
            if not assume_naive_utc:
                raise ValueError("Timestamp must include timezone")
            parsed = parsed.replace(tzinfo=timezone.utc)
    elif kind == "jsonb":
        parsed = strict_json(value)
        if " = 'object'" in rules and not isinstance(parsed, dict):
            raise ValueError("Expected object")
        if " = 'array'" in rules and not isinstance(parsed, list):
            raise ValueError("Expected array")
        if entity == "Project" and name == "share_viewers":
            if not all(isinstance(v, str) for v in parsed):
                raise ValueError("Invalid viewer")
            parsed = [ids[v] if v in ids else emails[email_key(v)] for v in parsed]
    else:
        parsed = value
    if ">= 0" in rules and parsed < 0:
        raise ValueError("Negative counter")
    enum = re.search(r"\bcheck \(.*? in \(([^)]+)\)\)", rules)
    if enum and parsed not in re.findall(r"'([^']*)'", enum.group(1)):
        raise ValueError("Unknown enum value")
    return parsed

def convert(entity, row, fields, ids, emails, assume_naive_utc=False):
    if set(row) != set(fields):
        raise ValueError("CSV columns differ from the baseline schema")
    row = dict(row)
    if entity == "Project":
        row["owner_id"] = row["owner_id"] or row["created_by_id"]
    if entity == "UsageCounter" and row["scope"] == "global":
        # Legacy global counter uses a sentinel, never a user UUID.
        row["user_id"] = ""
    result = {name: typed_value(entity, name, row[name], kind, rules, ids, emails, assume_naive_utc)
              for name, (kind, rules) in fields.items()}
    if entity == "UsageCounter" and (
        (result["scope"] == "user") != (result["user_id"] is not None)
    ):
        raise ValueError("Invalid counter scope")
    return result

def verify_unique(entity, rows):
    keys = list(UNIQUE.get(entity, ()))
    if entity == "UsageCounter":
        keys.append(("scope", "user_id", "period"))
    for parts in [("id",)] + keys:
        seen = set()
        for row in rows:
            key = tuple(row[k] for k in parts)
            # PostgreSQL UNIQUE permits NULL, except the separate global counter index.
            if None in key and not (entity == "UsageCounter" and row["scope"] == "global"):
                continue
            if key in seen:
                raise ValueError("Duplicate target key")
            seen.add(key)

def coalesce_identical_learning_progress(rows):
    groups = {}
    for row in rows:
        groups.setdefault((row["user_id"], row["slug"]), []).append(row)
    result = []
    audit_fields = {"id", "created_date", "updated_date"}
    for group in groups.values():
        first = min(group, key=lambda r: (r["created_date"], r["id"]))
        payload = {k: v for k, v in first.items() if k not in audit_fields}
        if any({k: v for k, v in row.items() if k not in audit_fields} != payload for row in group):
            raise ValueError("Non-identical learning progress requires explicit reconciliation")
        result.append(dict(first, updated_date=max(r["updated_date"] for r in group)))
    return result

def rehearse(directory, confirmed_empty, assume_naive_utc=False, coalesce_progress=False):
    validate_identities(directory)
    with (directory / "VDCrafts-identifiants-migration.json").open(encoding="utf-8-sig") as file:
        accounts = json.load(file)["accounts"]
    ids = {account["legacy_id"]: str(uuid.uuid4()) for account in accounts}
    emails = {email_key(account["email"]): ids[account["legacy_id"]] for account in accounts}
    schema = contracts()
    result = {}
    fallback = 0
    naive_dates = 0
    objectid_dates_match = 0
    source_rows = 0
    coalesced_progress = 0
    file_uris = set()
    for entity, table in TABLES.items():
        path = directory / (entity + "_export.csv")
        if not path.exists() and entity in confirmed_empty:
            result[entity] = []
            continue
        try:
            rows = read_csv(path)
            source_rows += len(rows)
            if len({r["id"] for r in rows}) != len(rows) or any(not r["id"] for r in rows):
                raise ValueError("Missing or duplicate source ID")
            if rows and entity in confirmed_empty:
                raise ValueError("Confirmed-empty entity contains records")
            if entity == "Project":
                fallback = sum(not r["owner_id"] for r in rows)
            for row in rows:
                for name, (kind, _) in schema[table].items():
                    if kind == "timestamptz" and row[name]:
                        parsed = datetime.fromisoformat(row[name].replace("Z", "+00:00"))
                        naive_dates += parsed.utcoffset() is None
            converted = [convert(entity, row, schema[table], ids, emails, assume_naive_utc) for row in rows]
            for record in converted:
                # A useful independent heuristic, not authoritative proof of UTC.
                if re.fullmatch(r"[a-fA-F0-9]{24}", record["id"]):
                    if abs(record["created_date"].timestamp() - int(record["id"][:8], 16)) < 2:
                        objectid_dates_match += 1
            if entity == "LearningProgress" and coalesce_progress:
                before = len(converted)
                converted = coalesce_identical_learning_progress(converted)
                coalesced_progress = before - len(converted)
            verify_unique(entity, converted)
            for record in converted:
                file_uris.update(referenced_files(record))
            result[entity] = converted
        except (ValueError, KeyError, TypeError, ArithmeticError, csv.Error, OSError):
            # Do not leak row values or personal data in error output.
            raise ValueError("Rehearsal failed for " + entity) from None
    project_ids = {row["id"] for row in result["Project"]}
    template_ids = {row["id"] for row in result["CommunityTemplate"]}
    if any(r["source_project_id"] not in project_ids for r in result["CommunityTemplate"]):
        raise ValueError("Unresolved community project")
    if any(r["template_id"] not in template_ids for r in result["CommunityReaction"]):
        raise ValueError("Unresolved community template")
    # Return only counts, never rows, credentials, IDs, personal data or URLs.
    return {
        "accounts": len(ids),
        "rows_by_entity": {entity: len(rows) for entity, rows in result.items()},
        "source_business_rows": source_rows,
        "rehearsed_target_rows": sum(map(len, result.values())),
        "identical_learning_progress_coalesced": coalesced_progress,
        "owner_fallbacks": fallback,
        "shared_projects": sum(r["share_mode"] != "none" for r in result["Project"]),
        "trash_projects": sum(r["deleted_at"] is not None for r in result["Project"]),
        "sandbox_subscriptions": sum(r["sandbox"] is True for r in result["Subscription"]),
        "sandbox_invoices": sum(r["sandbox"] is True for r in result["Invoice"]),
        "file_references": len(file_uris),
        "naive_timestamp_values": naive_dates,
        "objectid_creation_time_matches_within_2_seconds": objectid_dates_match,
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--confirmed-empty", action="append", choices=ENTITIES, default=[])
    parser.add_argument("--assume-naive-utc", action="store_true",
                        help="Dry-run assumption only: naive CSV timestamps treated as UTC")
    parser.add_argument("--coalesce-identical-learning-progress", action="store_true",
                        help="Dry-run only: merge identical progress rows, preserve earliest ID and latest update")
    args = parser.parse_args()
    csv.field_size_limit(2**30)
    try:
        summary = rehearse(args.directory, set(args.confirmed_empty), args.assume_naive_utc, args.coalesce_identical_learning_progress)
    except (ValueError, KeyError, TypeError, ArithmeticError, OSError, csv.Error):
        print("FAIL: invalid identity, input, or target schema conversion. No data imported.")
        return 1
    print(json.dumps(summary, indent=2))
    if summary["naive_timestamp_values"]:
        print("WARNING: UTC was assumed for naive timestamps. Verify source timezone before real migration.")
    print("PASS: offline conversion; no records imported. Auth, file bytes, live billing and API tests remain required.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
