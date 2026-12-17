"""Build the 50,000-row tender slice the app loads.

    python3 -I scripts/make_slice.py            # download if needed, write public/tenders.json.gz

Source: Polish Public Tenders Dataset (atlasprzetargow), CC BY 4.0,
https://github.com/atlasprzetargow/polish-tenders-dataset

Rules, in order:
  1. contract notices only (BZP `ContractNotice`, TED `cn-standard`)
  2. drop is_duplicate = true
  3. keep currency = PLN, so value sorting never mixes currencies
  4. keep rows with a submission deadline and a title (the app filters on both)
  5. take exactly 50,000 rows, evenly spaced through the list sorted by
     publication date then id (no randomness, so the slice is reproducible)
"""

import gzip
import json
import sys
import urllib.request
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "tenders_2024.parquet"
OUT = ROOT / "public" / "tenders.json.gz"
URL = "https://raw.githubusercontent.com/atlasprzetargow/polish-tenders-dataset/main/data/tenders_2024.parquet"
ROWS = 50_000

# The 2024 file uses TERYT voivodeship codes (PL02..PL32), not the NUTS-2 codes
# schema/tenders.md lists. Checked against the data: each code's most common
# city is that voivodeship's capital.
PROVINCES = {
    "PL02": "Dolnośląskie", "PL04": "Kujawsko-Pomorskie", "PL06": "Lubelskie",
    "PL08": "Lubuskie", "PL10": "Łódzkie", "PL12": "Małopolskie",
    "PL14": "Mazowieckie", "PL16": "Opolskie", "PL18": "Podkarpackie",
    "PL20": "Podlaskie", "PL22": "Pomorskie", "PL24": "Śląskie",
    "PL26": "Świętokrzyskie", "PL28": "Warmińsko-Mazurskie",
    "PL30": "Wielkopolskie", "PL32": "Zachodniopomorskie",
}

# `order_type` is empty for every row in the 2024 file, so the procurement type
# is derived from the first CPV division: 45 = works, 03-44 and 48 = supplies,
# everything else = services.
QUERY = """
WITH base AS (
  SELECT
    id,
    regexp_replace(trim(title), '\\s+', ' ', 'g') AS title,
    regexp_replace(trim(buyer), '\\s+', ' ', 'g') AS buyer,
    city,
    province AS province_code,
    regexp_extract(cpv_code, '^(\\d{8})', 1) AS cpv,
    CAST(date AS VARCHAR) AS published,
    strftime(submitting_offers_date, '%Y-%m-%d') AS deadline,
    estimated_value AS value
  FROM read_parquet(?)
  WHERE notice_type IN ('ContractNotice', 'cn-standard')
    AND NOT is_duplicate
    AND currency = 'PLN'
    AND submitting_offers_date IS NOT NULL
    AND title IS NOT NULL
    AND date IS NOT NULL
  QUALIFY row_number() OVER (PARTITION BY id ORDER BY date) = 1
), numbered AS (
  SELECT *, row_number() OVER (ORDER BY published, id) AS n, count(*) OVER () AS total
  FROM base
)
SELECT id, title, buyer, city, province_code, cpv, published, deadline, value, total
FROM numbered
WHERE floor(n * ?::DOUBLE / total) > floor((n - 1) * ?::DOUBLE / total)
ORDER BY n
"""


def cpv_type(cpv: str) -> str | None:
    if not cpv:
        return None
    division = int(cpv[:2])
    if division == 45:
        return "Works"
    if 3 <= division <= 44 or division == 48:
        return "Supplies"
    return "Services"


def main() -> None:
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        print(f"downloading {URL}", file=sys.stderr)
        urllib.request.urlretrieve(URL, RAW)

    rows = duckdb.connect().execute(QUERY, [str(RAW), ROWS, ROWS]).fetchall()
    total = rows[0][-1]
    records = [
        {
            "id": r[0],
            "title": r[1],
            "buyer": r[2],
            "city": r[3],
            "province": PROVINCES.get(r[4]),
            "type": cpv_type(r[5]),
            "cpv": r[5] or None,
            "published": r[6],
            "deadline": r[7],
            "value": r[8],
        }
        for r in rows
    ]
    assert len(records) == ROWS, f"expected {ROWS} rows, got {len(records)}"
    assert len({r["id"] for r in records}) == ROWS, "duplicate ids in slice"

    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(records, ensure_ascii=False, separators=(",", ":")).encode()
    with gzip.GzipFile(OUT, "wb", mtime=0) as f:  # mtime=0: same bytes on every run
        f.write(payload)

    valued = sum(r["value"] is not None for r in records)
    print(f"eligible contract notices: {total:,}")
    print(f"rows written:              {len(records):,}")
    print(f"with an estimated value:   {valued:,} ({valued / len(records):.1%})")
    print(f"published:                 {records[0]['published']} .. {records[-1]['published']}")
    print(f"deadline range:            {min(r['deadline'] for r in records)} .. {max(r['deadline'] for r in records)}")
    print(f"json {len(payload) / 1e6:.1f} MB -> gzip {OUT.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
