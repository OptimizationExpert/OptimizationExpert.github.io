---
title: "Reading and Writing Excel Data for Optimization Models in Python"
description: "A practical guide to moving data between Excel and Python optimization models: pandas vs. openpyxl vs. XlsxWriter, multi-sheet workflows, cell-level formatting, and common mistakes to avoid."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./excel-python-io_mini.webp"
minimalImageAlt: "Minimal icon of a green spreadsheet grid next to a blue code bracket icon"
image: "./excel-python-io.webp"
imageAlt: "Diagram showing data flowing between an Excel spreadsheet and Python code, with read and write arrows"
tags: ["Optimization", "Python", "Excel", "Data Preparation", "Pandas"]
---

Almost every real-world optimization project starts and ends with Excel. The input data — demand, capacity, costs — usually lives in a spreadsheet someone on the team maintains, and the results need to go back into a spreadsheet for people who will never open Python. This note is a practical guide to that round trip: getting data in, and getting results back out, cleanly.

![Data flowing between an Excel spreadsheet and Python code](./excel-python-io.webp)

## Three Libraries, Three Jobs

Python has several libraries for working with Excel files, and they aren't interchangeable — each is built for a different job:

- **pandas** — the right tool for reading tabular data into a DataFrame and writing a DataFrame back out. Fast, simple, and almost always the first choice.
- **openpyxl** — the right tool when you need cell-level control: formatting, colors, formulas, merged cells, or multiple sheets with different layouts in one workbook.
- **XlsxWriter** — similar to openpyxl for writing (not reading), with somewhat better performance for very large files and some additional charting features.

For most optimization workflows, pandas handles the data movement, and openpyxl is brought in only for the final formatting touches on an output report.

## Reading Input Data

A single sheet reads directly into a DataFrame:

```python
import pandas as pd

demand_df = pd.read_excel("input.xlsx", sheet_name="Demand")
```

When the input file has multiple sheets — say, one for demand and one for capacity — read them all at once into a dictionary of DataFrames:

```python
sheets = pd.read_excel("input.xlsx", sheet_name=None)
demand_df = sheets["Demand"]
capacity_df = sheets["Capacity"]
```

### From DataFrame to Model Parameters

Once the data is in a DataFrame, converting it to the dictionary form a Pyomo or OR-Tools model expects is a one-liner:

```python
demand = dict(zip(demand_df["Product"], demand_df["Amount"]))
```

This pattern — `dict(zip(keys_column, values_column))` — is the cleanest way to turn two spreadsheet columns into the parameter dictionary almost every modeling library expects.

## Writing Results Back Out

For a single output table, `to_excel` handles the common case directly:

```python
results_df.to_excel("output.xlsx", index=False)
```

`index=False` avoids writing pandas's own row index as a spurious extra column — a detail that's easy to forget and produces a messy, unwanted column in the output file otherwise.

For multiple output sheets in one workbook, use `pd.ExcelWriter` as a context manager:

```python
with pd.ExcelWriter("output.xlsx") as writer:
    results_df.to_excel(writer, sheet_name="Result", index=False)
    summary_df.to_excel(writer, sheet_name="Summary", index=False)
```

## Cell-Level Formatting with openpyxl

![An empty table with green headers: Product, Cost, Capacity](./excel-python-io-mid.webp)

When a report needs more than raw values — for instance, highlighting infeasible or over-capacity rows in red — reopen the file with openpyxl after pandas has written it, and apply formatting directly to cells:

```python
from openpyxl import load_workbook
from openpyxl.styles import PatternFill

wb = load_workbook("output.xlsx")
ws = wb["Result"]

red_fill = PatternFill(start_color="FFC7CE", end_color="FFC7CE", fill_type="solid")

for row in ws.iter_rows(min_row=2):
    utilization_cell = row[2]  # the "Capacity Utilization" column
    if utilization_cell.value and utilization_cell.value > 1.0:
        for cell in row:
            cell.fill = red_fill

wb.save("output.xlsx")
```

This two-step pattern — write the data with pandas, then reopen and format with openpyxl — is usually simpler than trying to do both in a single pass.

## Common Mistakes

A few mistakes come up often enough to call out directly:

- **Silent dtype mismatches.** A column that looks numeric in Excel can be read as text if even one cell in it contains a stray space or a non-numeric character. Always check `df.dtypes` after reading, and don't assume a column that "looks like numbers" actually is.
- **Fragile relative paths.** A script that works when run from one folder and fails when run from another is almost always a relative-path bug. Use `pathlib.Path(__file__).parent / "input.xlsx"` to build a path relative to the script's own location, rather than relying on the current working directory.
- **Blank rows producing NaN.** A single blank row left in the middle of a spreadsheet (common when someone was editing it manually) produces a row of `NaN` values when read into pandas, which then silently propagates into any downstream calculation unless it's explicitly dropped with `df.dropna()` first.

## Related Reading

For the broader picture of setting up Pyomo once your data is loaded and ready, see [getting started with Pyomo solvers](/en/notes/pyomo-solvers/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Should I use CSV instead of Excel for large datasets?</h3>
<p>For very large, single-table datasets, CSV is faster to read and write and avoids Excel's row-count limits. Excel is usually preferred when the data is maintained by non-programmers, needs multiple related sheets, or benefits from in-sheet formatting and formulas.</p>

<h3>How do I handle an Excel file with merged cells in the header?</h3>
<p>pandas doesn't understand merged cells natively and will leave most of the merged region as NaN when reading. The more reliable fix is to ask whoever maintains the source file to avoid merged headers, or to read the file with openpyxl directly and handle the header row manually.</p>

<h3>What should I do for a custom data pipeline connecting my company's Excel files to an optimization model?</h3>
<p>If you have an existing Excel-based workflow and want a robust, automated pipeline built around it, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
