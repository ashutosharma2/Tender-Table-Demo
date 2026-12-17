# Data

`public/tenders.json.gz` is 50,000 real Polish public procurement notices from 2024. It is produced by `scripts/make_slice.py` from the
[Polish Public Tenders Dataset](https://github.com/atlasprzetargow/polish-tenders-dataset) (`data/tenders_2024.parquet`), licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: Atlas Przetargów.

Rebuild it with `pip install duckdb && python3 -I scripts/make_slice.py`. The script downloads the 75.9 MB Parquet file into `data/raw/` (git-ignored) and writes the same bytes every run.

## What the slice is

- Contract notices only (BZP `ContractNotice`, TED `cn-standard`), `is_duplicate = false`, currency `PLN`, with a title, a publication date and a submission deadline: 127,913 eligible notices.
- 50,000 of them, evenly spaced through the list sorted by publication date, so every month of 2024 is covered. It is not random.
- Titles, buyers and cities are Polish, as published.

## What differs from the dataset's own schema doc

- **`order_type` is empty in the 2024 file**, so the app's procurement type is *derived from the first CPV code*: division 45 = Works, 03-44 and 48 = Supplies, everything else = Services. That is a rule applied here, not a field the notices carry.
- **Province codes** in the file are TERYT voivodeship codes (`PL02`..`PL32`), not the NUTS-2 codes the schema doc lists. The script maps them to names; each code's most common city is that voivodeship's capital.
- **`estimated_value` is mostly missing**: 4,510 of the 50,000 rows (9.0%) have one. The rest show "—" and are left out of value filters and value sorting.
- **Deadlines are all in the past** (the latest is 2025-12-15), so the app filters against an "as of" date you choose.
