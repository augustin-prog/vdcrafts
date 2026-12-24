#!/usr/bin/env python3
"""Read private backup locally; validate and rewrite project references in memory only."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import runpy
import subprocess
import sys

HERE = Path(__file__).resolve().parent
HELPERS = runpy.run_path(str(HERE / 'verify-base44-backups.py'))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory', type=Path)
    p.add_argument('--app-id', required=True)
    p.add_argument('--confirmed-empty', action='append', choices=HELPERS['ENTITIES'], default=[])
    args = p.parse_args()
    csv.field_size_limit(2**30)
    try:
        directory = args.directory.resolve(strict=True)
        manifest = json.loads((directory / 'manifest.json').read_text(encoding='utf-8'))
        files = {}
        for entry in manifest['files']:
            path = (directory / entry['path']).resolve(strict=True)
            if not path.is_relative_to(directory) or not path.is_file() or entry['path'] in files:
                raise ValueError('Unsafe manifest')
            if hashlib.sha256(path.read_bytes()).hexdigest() != entry['sha256'] or path.stat().st_size != entry['bytes']:
                raise ValueError('Manifest mismatch')
            files[entry['path']] = entry['sha256']
        HELPERS['validate_identities'](directory)
        rows = HELPERS['read_csv'](directory / 'Project_export.csv')
        if len({r['id'] for r in rows}) != len(rows):
            raise ValueError('Duplicate project')
        for row in rows:
            row['content'] = json.loads(row['content'])
        for entity in HELPERS['ENTITIES']:
            if entity == 'Project':
                continue
            path = directory / (entity + '_export.csv')
            if not path.exists() and entity in args.confirmed_empty:
                continue
            for row in HELPERS['read_csv'](path):
                for field in HELPERS['JSON_FIELDS'].get(entity, {}):
                    if row[field] and list(HELPERS['referenced_files'](json.loads(row[field]))):
                        raise ValueError('Non-project private references require reconciliation')
        payload = dict(projects=rows, appId=args.app_id, directory=str(directory), hashes=files)
        result = subprocess.run(['node', str(HERE / 'rehearse-project-media.mjs')], input=json.dumps(payload, ensure_ascii=False), text=True, capture_output=True, timeout=60, check=True)
        counts = json.loads(result.stdout)
        if counts['projects'] != len(rows):
            raise ValueError('Project count mismatch')
        print(json.dumps(counts, indent=2))
        return 0
    except (OSError, KeyError, ValueError, TypeError, csv.Error, subprocess.SubprocessError):
        print('FAIL: migration media rehearsal incomplete; no data was written.', file=sys.stderr)
        return 1

if __name__ == '__main__':
    sys.exit(main())
