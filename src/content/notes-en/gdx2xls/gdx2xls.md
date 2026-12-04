---
title: "GDX2XLS: Sending GAMS Data to Excel"
description: "A complete walkthrough of the GDX2XLS tool for converting GAMS GDX files to Excel sheets, covering AutoFilter, the INI settings file, and practical examples."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./gdx2xls_mini.webp"
minimalImageAlt: "Minimal view of converting a GDX file into an Excel sheet"
image: "./gdx2xls.webp"
imageAlt: "Flow of converting a GAMS GDX file into multiple Excel sheets with the GDX2XLS tool"
tags: ["GAMS", "Excel", "Mathematical Modeling"]
---

When we solve a GAMS model, the result is saved as a GDX file. This file is very useful to GAMS itself, but it isn't readable by a project manager or a non-technical colleague. This is where the GDX2XLS tool comes in. It converts the entire content of a GDX file into an Excel file. Every parameter, variable, or equation gets its own separate sheet.

The end result is an ordinary XLSX file that any colleague can open without installing GAMS. This feature has turned GDX2XLS into a simple but practical reporting tool. Below, we walk through the output structure, the customizable settings, and a few practical examples.

## Why Converting GDX to Excel Matters

Most industrial optimization models produce results that need to be explained to non-technical stakeholders. A company such as a power-distribution utility uses GAMS for production planning. The results of that planning are usually presented to senior managers in meetings, in Excel format. Manually preparing such a report from hundreds of variables and parameters is time-consuming and error-prone.

GDX2XLS automates this process. Instead of manually copying numbers, the entire symbol table is transferred to Excel with a single simple command. On top of that, a Table of Contents sheet is built automatically. This sheet, with its clickable links, gives quick access to every symbol.

## Output Structure and the Table of Contents Sheet

When GDX2XLS runs on a GDX file, the output is an XLSX or XLS file. The first sheet is always the table of contents; the names of every symbol are listed there in alphabetical order. Clicking a symbol's name opens the sheet for that symbol. The index columns also show their own domain labels. If domain information isn't available, generic names such as dim1 and dim2 are used instead.

Scalar values — that is, a parameter, variable, or equation with no index — are handled specially. By default, to reduce the number of sheets, these values are gathered into one shared sheet called scalar. This behavior can be turned off through the settings file.

![Flow of converting one GDX file into multiple Excel sheets with a table of contents](./gdx2xls-mid.webp)

## The AutoFilter Feature

By default, every table in Excel is built as an AutoFilter. This means a small arrow sits at the top of every column, enabling filtering and sorting. You can filter on several columns at once; for example, sorting first by one column, then adjusting the order by a second column.

This feature is very useful for quickly reviewing results. Suppose your model produces thousands of rows of shipment values between cities. With AutoFilter, you can view only the rows whose value exceeds a given threshold. If this feature isn't needed, it can be turned off in the settings file.

## Configuration via an INI File

GDX2XLS's behavior is controlled by a text file called gdx2xls.ini. This file must sit next to the executable, or be passed to the program with the separate argument @filename.ini. The settings file has two main sections: the settings section for general behavior, and the colors section for table coloring.

In the settings section, you can map GAMS-specific values such as INF, EPS, and NA to numeric or text values of your choosing. This mapping matters in cases where you want to write formulas in Excel over these numbers. Other options such as scalarsheet, autofilter, and freezeheader also control the output's appearance. The colors section specifies the background color of the table header, the table body, and the explanatory text.

## Custom Formats for Numeric Values

One of GDX2XLS's interesting features is defining a custom format for displaying numbers. The format is split into four parts: for positive values, negative values, zero, and text strings. For example, the format below shows positive numbers in blue. Negative numbers are shown in red with the same format:

```
[Blue]#.????;[Red]-#.????;[Green]0.????;[Magenta]
```

A simpler and very commonly used format is `valueformat=#.????`. This format aligns numbers on the decimal point and shows zeros with a dot, exactly like GAMS's listing output files.

## A Walkthrough of Practical Examples

To better understand GDX2XLS, let's go through six small GAMS examples together. Each example shows a different aspect of the tool. What they all have in common is the use of the equal sign before `execute` commands. This sign causes the call to run without going through the command line as an intermediary. If the program can't be found, the error is reported immediately; without this sign, such errors may be silently ignored.

### Example 1: Converting the trnsport Model

The simplest use of GDX2XLS is converting models from the GAMS library. In this example, the trnsport model is solved, the GDX output is built, and finally GDX2XLS converts it to Excel. The last command also opens the Excel file for viewing.

```gams
$onText
Test of GDX2XLS. Dumps all symbols of
trnsport.gms to trnsport.xlsx.
$offText

execute '=gamslib trnsport';
execute '=gams trnsport lo=3 gdx=trnsport';
execute '=gdx2xls trnsport.gdx';
executeTool 'win32.shellExecute trnsport.xlsx';
```

### Example 2: Converting the Larger indus89 Model

The same approach works for larger models too. The indus89 model has more symbols, so the resulting Excel file will also have more sheets. The command structure is exactly the same as the previous example.

```gams
$onText
Test of GDX2XLS. Dumps all symbols of
indus89.gms to indus89.xlsx. This takes
longer as there is a large number of symbols.
$offText

execute '=gamslib indus89';
execute '=gams indus89 lo=3 gdx=indus89';
execute '=gdx2xls indus89.gdx';
executeTool 'win32.shellExecute indus89.xlsx';
```

### Example 3: A Very Large Table

This example builds a synthetic parameter with a number of rows close to Excel's ceiling. The old XLS file format accepts a maximum of 65,536 rows, so index i is defined with up to 65,533 members. If the row count exceeds this ceiling, writing the XLS file stops with an error.

```gams
$onText
Test of GDX2XLS. Single symbol with 65536-3=65533 records.
Maximum rows that XLS can handle is 65536; an XLSX file allows for slightly more than a million rows.
$offText

Set i / i1*i65533 /;

Parameter p(i);
p(i) = uniform(-100,100);
execute_unload 'test.gdx', p;

execute '=gdx2xls test.gdx';
executeTool 'win32.shellExecute test.xlsx';
```

### Example 4: Mapping GAMS Special Values

Values such as INF, EPS, and NA in GAMS are special values, not ordinary numbers. To be able to write formulas over them in Excel, these values need to be mapped to a number or string of your choosing. This example builds a temporary INI file. The same parameter is then transferred to Excel once with default settings and once with a custom mapping.

```gams
$onText
Test of GDX2XLS.
Check special value mapping.
$offText

$onEcho > m.ini
[settings]
inf=1.0e100
mininf=-1.0e100
eps=0.0
na=#NA!
undf=#UNDF!
$offEcho

Parameter p(*) / i1 inf, i2 -inf, i3 eps, i4 na /;
p('i5') = 1/0;
display p;


* save parameter p in p.xlsx
* special values are translated to default values:
execute_unload "p.gdx", p;
execute '=gdx2xls p.gdx';
executeTool 'win32.shellExecute p.xlsx';

* save parameter p in q.xls using new mapping
* INF -> 1.0e100  (numeric)
* -INF -> -1.0e100  (numeric)
* EPS -> 0.0  (numeric)
* NA -> #NA! (string)
* UNDF -> #UNDF! (string)
*
execute_unload "q.gdx", p;
execute '=gdx2xls q.gdx @m.ini';
executeTool 'win32.shellExecute q.xlsx';
```

### Example 5: A Custom Format with Coloring

This example defines a custom format for numeric values. Positive values are shown in blue, negative values in red, zeros in green, and text in magenta. Numbers are also aligned on the decimal point.

```gams
$onText
GDX2XLS example: use of custom format
$offText

$onEcho > mexls.ini
[settings]
valueformat=[Blue]#.????;[Red]-#.????;[Green]0.????;[Magenta]
$offEcho

execute '=gamslib mexls';
execute '=gams mexls lo=3 gdx=mexls';
execute '=gdx2xls mexls.gdx @mexls.ini';
executeTool 'win32.shellExecute mexls.xlsx';
```

### Example 6: A Simple Aligned Format

This example also uses the same mexls model, but applies just a simpler format for aligning numbers. As mentioned in the previous section, this format resembles GAMS's listing output files.

```gams
$onText
GDX2XLS example: use of custom format
$offText

$onEcho > align.ini
[settings]
valueformat=#.????
$offEcho

execute '=gamslib mexls';
execute '=gams mexls lo=3 gdx=mexls';
execute '=gdx2xls mexls.gdx @align.ini';
executeTool 'win32.shellExecute align.xlsx';
```

## An Important Note: Deprecated Status

It should be said honestly that GDX2XLS no longer has active development and has become a deprecated tool as of newer GAMS releases. This tool only works on Windows and depends on Excel being installed on the same system. The officially suggested replacement is the ExcelWriter agent within [GAMS Connect](https://www.gams.com/latest/docs/UG_CONNECT.html).

The advantage of ExcelWriter is that it's part of a Python- and YAML-based workflow, rather than a separate executable. This means it can be combined with other tools such as [Pyomo](https://www.pyomo.org/) in an automated pipeline. For anyone starting a new project today, going straight to Connect is the recommended path. For maintaining older GAMS models, GDX2XLS remains usable. Those interested in the fundamentals of mathematical modeling can also check out the <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Mathematical Modeling and Optimization</a> course.

## Frequently Asked Questions

<h3>Does GDX2XLS also work on Linux or Mac?</h3>
<p>No. This tool only runs on Windows and requires Excel to be installed on the same system. For other operating systems, you should use the ExcelWriter agent in GAMS Connect.</p>

<h3>How many rows can GDX2XLS transfer to Excel?</h3>
<p>For the old XLS file, the ceiling is about 65,536 rows. The newer XLSX format raises this limit to more than a million rows. If your table exceeds this ceiling, you'll need to split it into several smaller parameters.</p>

<h3>What should I do to build a custom GAMS-to-Excel reporting workflow?</h3>
<p>Depending on your GAMS version and project needs, you can use the older GDX2XLS or the more modern ExcelWriter agent. For a careful design of this workflow tailored to your own data, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">the services page</a>.</p>
