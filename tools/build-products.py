#!/usr/bin/env python3
"""Rebuild products.json from Modisoft Vendors Price Book exports.

Each export is an .xlsx file with a Data sheet. The columns used here are
Scan Code and Item Description. Both store books are merged into one map.

Rules:
- Keep a row only when Scan Code is 4 to 14 digits and Item Description is not empty.
- If the same scan code appears in both books with different names, keep the longer name.
- If the names are the same length, keep the name from the first file.

Example:
  python3 tools/build-products.py \\
    "Vendors Price Book (32).xlsx" \\
    "Vendors Price Book (33).xlsx" \\
    -o products.json
"""

from __future__ import print_function

import argparse
import json
import re
import sys

try:
    import openpyxl
except ImportError:
    sys.stderr.write("Install openpyxl first: python3 -m pip install openpyxl\n")
    sys.exit(1)

CODE_RE = re.compile(r"^\d{4,14}$")


def read_book(path):
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    if "Data" not in book.sheetnames:
        book.close()
        raise SystemExit("%s has no Data sheet" % path)
    sheet = book["Data"]
    rows = sheet.iter_rows(values_only=True)
    header = next(rows, None)
    if not header:
        book.close()
        raise SystemExit("%s is empty" % path)
    labels = [str(cell).strip() if cell is not None else "" for cell in header]
    try:
        code_at = labels.index("Scan Code")
        name_at = labels.index("Item Description")
    except ValueError:
        book.close()
        raise SystemExit("%s needs Scan Code and Item Description columns" % path)
    items = {}
    for row in rows:
        if not row:
            continue
        code = "" if code_at >= len(row) or row[code_at] is None else str(row[code_at]).strip()
        name = "" if name_at >= len(row) or row[name_at] is None else str(row[name_at]).strip()
        if CODE_RE.match(code) and name:
            items[code] = name
    book.close()
    return items


def merge_books(paths):
    merged = {}
    for path in paths:
        for code, name in read_book(path).items():
            current = merged.get(code)
            if current is None or len(name) > len(current):
                merged[code] = name
    return merged


def main():
    parser = argparse.ArgumentParser(description="Build products.json from Modisoft price books.")
    parser.add_argument("books", nargs="+", help="Vendors Price Book .xlsx files")
    parser.add_argument("-o", "--output", default="products.json", help="Output JSON path")
    args = parser.parse_args()
    merged = merge_books(args.books)
    with open(args.output, "w") as handle:
        json.dump(merged, handle, separators=(",", ":"), ensure_ascii=True)
        handle.write("\n")
    print("Wrote %s items to %s" % (len(merged), args.output))


if __name__ == "__main__":
    main()
