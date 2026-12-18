#!/usr/bin/env python3
"""Read-only, local verification of private Base44 backups. Prints aggregate counts only."""
import argparse
import csv
import json
from pathlib import Path

ENTITIES = (
    "Project", "PersonalComponent", "LearningProgress", "CommunityProfile",
    "CommunityTemplate", "CommunityReaction", "Ressource", "ContactMessage",
    "PlatformConfig", "Subscription", "Invoice", "UsageCounter", "BillingEvent",
)
JSON_FIELDS = {
    "Project": {"content": dict, "tags": list, "share_viewers": list},
    "PersonalComponent": {"content": dict},
    "CommunityTemplate": {"content": dict},
    "BillingEvent": {"payload": dict},
    "PlatformConfig": {"plans": dict, "ai": dict, "billing": dict},
    "Subscription": {"payment_method": dict},
}


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        rows = list(reader)
        if not reader.fieldnames or len(set(reader.fieldnames)) != len(reader.fieldnames):
            raise ValueError("Invalid CSV header")
        if any(None in row or any(v is None for v in row.values()) for row in rows):
            raise ValueError("Malformed CSV row")
        return rows


def email_key(value):
    return value.strip().casefold() if isinstance(value, str) else ""


def validate_identities(directory):
    users = read_csv(directory / "VDCrafts-users.csv")
    with (directory / "VDCrafts-identifiants-migration.json").open(encoding="utf-8-sig") as file:
        mapping = json.load(file)
    accounts = mapping["accounts"]
    if mapping["version"] != 1 or mapping["count"] != len(accounts):
        raise ValueError("Mapping envelope mismatch")
    ids = {account["legacy_id"] for account in accounts}
    mapped_emails = {email_key(account["email"]) for account in accounts}
    user_emails = {email_key(user["email"]) for user in users}
    if not accounts or any(not isinstance(i, str) or not i.strip() for i in ids):
        raise ValueError("Missing identity")
    if len(ids) != len(accounts) or len(mapped_emails) != len(accounts):
        raise ValueError("Duplicate identity")
    if "" in mapped_emails or len(user_emails) != len(users) or user_emails != mapped_emails:
        raise ValueError("Email mismatch")
    return ids, mapped_emails


def referenced_files(value):
    if isinstance(value, dict):
        for key, child in value.items():
            if key in ("fileUri", "file_uri") and isinstance(child, str) and child.strip():
                yield child
            yield from referenced_files(child)
    elif isinstance(value, list):
        for child in value:
            yield from referenced_files(child)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--confirmed-empty", action="append", choices=ENTITIES, default=[])
    args = parser.parse_args()
    csv.field_size_limit(2**30)
    failed = False
    data = {}
    files = set()
    try:
        user_ids, emails = validate_identities(args.directory)
        print(f"Identities: {len(user_ids)} matched accounts")
    except (OSError, ValueError, TypeError, KeyError, AttributeError, csv.Error):
        print("ERROR: identity exports are missing, malformed, duplicate or unmatched.")
        return 1

    for entity in ENTITIES:
        path = args.directory / (entity + "_export.csv")
        if not path.exists() and entity in args.confirmed_empty:
            data[entity] = []
            print(f"{entity}: 0 (manually confirmed empty)")
            continue
        try:
            rows = read_csv(path)
            row_ids = [row.get("id") for row in rows]
            if any(not i for i in row_ids) or len(set(row_ids)) != len(rows):
                raise ValueError("Missing or duplicate entity IDs")
            if rows and entity in args.confirmed_empty:
                raise ValueError("Table is not empty")
            for row in rows:
                for key, expected in JSON_FIELDS.get(entity, {}).items():
                    value = row.get(key)
                    if value:
                        parsed = json.loads(value)
                        if not isinstance(parsed, expected):
                            raise ValueError("Invalid JSON field type")
                        files.update(referenced_files(parsed))
                    elif key == "content":
                        raise ValueError("Missing content")
            data[entity] = rows
            print(f"{entity}: {len(rows)} rows; unique IDs; CSV/JSON checked")
        except (OSError, ValueError, TypeError, KeyError, csv.Error):
            print(f"ERROR: {entity}: file missing or invalid fields/IDs")
            failed = True

    if failed:
        return 1

    project_ids = {row["id"] for row in data["Project"]}
    template_ids = {row["id"] for row in data["CommunityTemplate"]}
    for entity, rows in data.items():
        missing = 0
        for row in rows:
            if entity == "Project":
                missing += (row.get("owner_id") or row.get("created_by_id")) not in user_ids
                viewers = json.loads(row.get("share_viewers") or "[]")
                missing += sum(
                    not isinstance(viewer, str)
                    or (viewer not in user_ids and email_key(viewer) not in emails)
                    for viewer in viewers
                )
            else:
                for key in ("user_id", "owner_id", "author_id"):
                    if entity == "UsageCounter" and key == "user_id" and row.get("scope") == "global":
                        continue
                    if row.get(key):
                        missing += row[key] not in user_ids
                    elif key in {
                        "Subscription": ("user_id",), "Invoice": ("user_id",),
                        "LearningProgress": ("user_id",), "PersonalComponent": ("owner_id",),
                        "CommunityProfile": ("user_id",), "CommunityTemplate": ("author_id",),
                        "CommunityReaction": ("user_id",), "UsageCounter": ("user_id",),
                    }.get(entity, ()):
                        missing += 1
            if entity == "CommunityTemplate":
                missing += row.get("source_project_id") not in project_ids
            if entity == "CommunityReaction":
                missing += row.get("template_id") not in template_ids
        if missing:
            print(f"ERROR: {entity}: {missing} unresolved required references")
            failed = True
    print(f"Referenced file URIs: {len(files)} (file contents NOT verified)")
    print("FAILED" if failed else "PASS: identity and required record references; no data imported")
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
