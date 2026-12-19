"""Synthetic-only tests for the offline Base44 migration rehearsal."""
from datetime import datetime, timezone
from pathlib import Path
import runpy
import unittest

S = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/rehearse-base44-conversion.py"))
typed = S["typed_value"]
coalesce = S["coalesce_identical_learning_progress"]
verify_unique = S["verify_unique"]

class ConversionTests(unittest.TestCase):
    def test_baseline_contract(self):
        tables = S["contracts"]()
        self.assertEqual(len(tables), 14)
        self.assertEqual(tables["projects"]["owner_id"][0], "uuid")

    def test_naive_timestamp_requires_opt_in(self):
        args = ("Project", "created_date", "2026-01-01T10:00:00", "timestamptz", "not null", {}, {})
        with self.assertRaises(ValueError):
            typed(*args)
        self.assertEqual(typed(*args, True), datetime(2026, 1, 1, 10, tzinfo=timezone.utc))

    def test_typed_values_fail_closed(self):
        cases = [
            ("not-a-boolean", "boolean", ""),
            ("1.5", "bigint", ""),
            ("-1", "bigint", 'check ("page_count" >= 0)'),
            ("NaN", "numeric", ""),
            ("[]", "jsonb", 'check (jsonb_typeof("content") = \'object\')'),
            ("{ \"x\": NaN }", "jsonb", ""),
            ("invalid", "text", "check (plan in ('free', 'plus'))"),
        ]
        for value, kind, constraints in cases:
            with self.subTest(kind=kind, value=value), self.assertRaises(ValueError):
                typed("Project", "field", value, kind, constraints, {}, {})

    def test_sharing_viewers_are_mapped_and_unknown_rejected(self):
        ids = {"account": "synthetic-uuid-1"}
        emails = {"tester@example.test": "synthetic-uuid-2"}
        rules = 'check (jsonb_typeof("share_viewers") = \'array\')'
        self.assertEqual(typed("Project", "share_viewers", '["account","Tester@Example.Test"]', "jsonb", rules, ids, emails), list(ids.values()) + list(emails.values()))
        with self.assertRaises(KeyError):
            typed("Project", "share_viewers", '["unknown"]', "jsonb", rules, ids, emails)

    def test_coalesce_only_identical_progress(self):
        early = datetime(2026, 1, 1, tzinfo=timezone.utc)
        late = datetime(2026, 1, 2, tzinfo=timezone.utc)
        row = dict(id="synthetic-row-a", user_id="synthetic-user", slug="topic",
                   favorite=None, visited=True, created_date=early, updated_date=early)
        duplicate = dict(row, id="synthetic-row-b", created_date=late, updated_date=late)
        with self.assertRaises(ValueError):
            verify_unique("LearningProgress", [row, duplicate])
        self.assertEqual(coalesce([duplicate, row]), [dict(row, updated_date=late)])
        self.assertEqual(row["updated_date"], early)  # Original is unchanged.
        with self.assertRaises(ValueError):
            coalesce([row, dict(duplicate, favorite=True)])

    def test_global_counter_duplicate_detected(self):
        row = {"id":"a", "scope":"global", "user_id":None, "period":"2026-01"}
        with self.assertRaises(ValueError):
            verify_unique("UsageCounter", [row, dict(row, id="b")])

if __name__ == "__main__":
    unittest.main()
