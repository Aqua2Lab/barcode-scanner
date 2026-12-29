#!/usr/bin/env python3
"""Rebuild products.json from the two store Modisoft price books.

Each export is an .xlsx file with a Data sheet. The columns used here are
Scan Code, Item Description, and Unit Retail.

Rules:
- Keep a row only when Scan Code is 4 to 14 digits and Item Description is not empty.
- If the same scan code appears in both books with different names, keep the longer name.
- If the names are the same length, keep the Chevron name.
- Store each book's Unit Retail separately as chevron and outrun.
- A missing or non-numeric Unit Retail is left out for that store.

Example:
  python3 tools/build-products.py \\
    --chevron Chevron_Price_Book.xlsx \\
    --outrun OutRun_Price_Book.xlsx \\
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


def parse_price(value):
    if value is None or value == "":
        return None
    try:
        price = float(value)
    except (TypeError, ValueError):
        return None
    if price != price:  # NaN
        return None
    return round(price, 2)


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
        price_at = labels.index("Unit Retail")
    except ValueError:
        book.close()
        raise SystemExit("%s needs Scan Code, Item Description, and Unit Retail columns" % path)
    items = {}
    for row in rows:
        if not row:
            continue
        code = "" if code_at >= len(row) or row[code_at] is None else str(row[code_at]).strip()
        name = "" if name_at >= len(row) or row[name_at] is None else str(row[name_at]).strip()
        price = parse_price(row[price_at] if price_at < len(row) else None)
        if CODE_RE.match(code) and name:
            items[code] = {"name": name, "price": price}
    book.close()
    return items


def merge_books(chevron_path, outrun_path):
    chevron = read_book(chevron_path)
    outrun = read_book(outrun_path)
    merged = {}
    for code in set(chevron) | set(outrun):
        left = chevron.get(code)
        right = outrun.get(code)
        name = ""
        if left and right:
            name = left["name"] if len(left["name"]) >= len(right["name"]) else right["name"]
        elif left:
            name = left["name"]
        else:
            name = right["name"]
        item = {"name": name}
        if left and left["price"] is not None:
            item["chevron"] = left["price"]
        if right and right["price"] is not None:
            item["outrun"] = right["price"]
        merged[code] = item
    return merged


def main():
    parser = argparse.ArgumentParser(description="Build products.json from the Chevron and Outrun price books.")
    parser.add_argument("--chevron", required=True, help="Chevron_Price_Book.xlsx")
    parser.add_argument("--outrun", required=True, help="OutRun_Price_Book.xlsx")
    parser.add_argument("-o", "--output", default="products.json", help="Output JSON path")
    args = parser.parse_args()
    merged = merge_books(args.chevron, args.outrun)
    with open(args.output, "w") as handle:
        json.dump(merged, handle, separators=(",", ":"), ensure_ascii=True, sort_keys=True)
        handle.write("\n")
    print("Wrote %s items to %s" % (len(merged), args.output))


if __name__ == "__main__":
    main()
