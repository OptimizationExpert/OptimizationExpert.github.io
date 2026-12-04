---
title: "Six Habits of Good GAMS Code"
description: "Six concrete habits for writing maintainable GAMS models: descriptive naming, disciplined commenting, raw over processed data, domain checking, smart set definitions, and consistent formatting — with before/after code examples."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./gams-good-coding-practices_mini.webp"
minimalImageAlt: "Minimal illustration of two code editor windows, one messy and one well-organized, on a desk"
image: "./gams-good-coding-practices.webp"
imageAlt: "Two side-by-side code windows, one with short unclear lines before applying good practices, one with clear colored structure after"
tags: ["Optimization", "GAMS", "Best Practices", "Modeling"]
---

A GAMS model that solves correctly today can become unreadable within a few months — even to the person who wrote it. Unlike general-purpose software, optimization models are rarely covered by test suites, and a subtle naming or structuring mistake can silently produce a wrong answer rather than a crash. This note collects six concrete, field-tested habits that keep a GAMS codebase maintainable, debuggable, and safe to hand off to a colleague.

![Two code windows before and after applying good coding practices](./gams-good-coding-practices.webp)

## 1. Descriptive Naming

Short, cryptic identifiers save a few keystrokes while writing, and cost far more time every time the model is read again later. Consider a furniture workshop's production-planning model.

**Before** — short, ambiguous names:

```gams
SET pr /desk, chair, table/;
SET res /wood, labor/;
PARAMETER q(pr,res);
PARAMETER u(res);
VARIABLE x(pr);
```

**After** — descriptive names that carry their own meaning:

```gams
SET product /desk, chair, table/;
SET resource /wood, labor/;
PARAMETER usage(product, resource)   'resource consumption per unit produced';
PARAMETER capacity(resource)          'available resource capacity';
VARIABLE production(product)          'units produced';
VARIABLE profit                       'total profit';
```

The second version reads almost like plain English even before the explanatory text after each declaration is read: `usage(product, resource)` tells you immediately what the parameter holds, where `q(pr,res)` tells you nothing without searching back to the declaration.

## 2. Disciplined Commenting

GAMS supports three comment styles, and each has a distinct, correct use:

- `*` at the start of a line — single-line comments, for brief explanatory notes.
- `$ontext` / `$offtext` — multi-line block comments, for longer explanations, assumptions, or changelogs.
- `$eolCom` / `$inLineCom` — defining a custom end-of-line comment marker, useful when integrating with external tools or templates.

```gams
$ontext
Capacity figures below are sourced from the internal workshop report,
Spring 2025. Labor capacity assumes a single 8-hour shift, 5 days a week.
$offtext

PARAMETER capacity(resource) /
   wood    400   * cubic meters available per month
   labor   200   * person-hours available per month
/;
```

A comment that explains *why* a number was chosen, and where it came from, is far more valuable long-term than a comment that merely restates the code.

## 3. Raw Data In, Processed Data Computed

It's tempting to hard-code a derived value directly rather than compute it from its source data. This is a mistake: when the source data changes, the hard-coded derived value silently goes stale.

**Before** — a derived total hard-coded directly:

```gams
PARAMETER totalResourceCost /15800/;
```

**After** — computed from the raw per-unit cost and usage data that actually define it:

```gams
PARAMETER resourceCost(resource) /wood 25, labor 40/;
PARAMETER totalResourceCost;
totalResourceCost = SUM(resource, resourceCost(resource) * capacity(resource));
```

Now, if a resource's cost or capacity changes, `totalResourceCost` updates automatically the next time the model runs, instead of silently drifting out of sync with its true value.

## 4. Domain Checking Catches Typos Before They Become Silent Bugs

This is perhaps the single highest-value habit on this list. Consider a parameter defined over the universal set `*` instead of a properly declared set:

```gams
PARAMETER res-value(*);
res-value('wood') = 25;
res-value('labr') = 40;
```

The typo `'labr'` instead of `'labor'` produces **no error at all**. GAMS silently creates a new, unintended element in the universal set, and any later reference to `res-value('labor')` quietly evaluates to zero rather than 40 — a bug that can go unnoticed for a long time, since nothing crashes.

![Comparing a typo against a properly domain-checked set: rejected versus silently accepted](./gams-good-coding-practices-mid.webp)

Now define the parameter over a proper, explicitly declared set instead:

```gams
SET miscItem /wood, labor/;
PARAMETER res-value(miscItem);
res-value('wood') = 25;
res-value('labr') = 40;   * GAMS now raises a domain violation error here
```

With the set declared, the same typo is caught immediately as a domain violation at compile time, instead of silently corrupting a result somewhere downstream.

## 5. Smart Set and Subset Definitions

Modeling real-world structure explicitly, rather than through implicit numeric coincidence, keeps a model both correct and easy to extend. Two common patterns:

**Valid pairs, not a full cross-product.** If only some combinations of oil grade and refining process yield meaningful output, define that as an explicit subset rather than looping over every possible pair and masking out the invalid ones with conditionals:

```gams
SET oilGrade /light, heavy/;
SET refineProc /distill, crack, reform/;
SET validPair(oilGrade, refineProc) /
   light.distill, light.reform
   heavy.distill, heavy.crack
/;
```

**Hierarchical subsets.** If cities are grouped under regional distribution hubs, define that relationship as a subset rather than relying on naming conventions or position in a list:

```gams
SET city /tehran, mashhad, isfahan, tabriz, shiraz, yazd/;
SET hub /tehran, mashhad/;
SET servedBy(hub, city) /
   tehran.(tehran, isfahan, yazd)
   mashhad.(mashhad, tabriz, shiraz)
/;
```

This makes the model's real-world structure visible directly in the data declarations, rather than buried in conditional logic scattered throughout the equations.

## 6. Consistent File Structure and Formatting

A model with deeply nested summations crammed onto a single line is far harder to debug than the same equation broken across clearly indented lines:

**Before** — compact but hard to parse at a glance:

```gams
EQUATION totalCost; totalCost.. cost =e= SUM(i, SUM(j, SUM(k, c(i,j,k)*x(i,j,k))));
```

**After** — same equation, structured for readability:

```gams
EQUATION totalCost 'total cost across all plants, products, and periods';
totalCost..
    cost =e= SUM((i,j,k),
        c(i,j,k) * x(i,j,k)
    );
```

Beyond individual equations, a consistent file structure — sets, then parameters, then variables, then equations, then the solve statement, always in the same order across every model file — makes it far faster to locate any given piece of a model, especially for a colleague opening the file for the first time.

**Other conventions worth adopting consistently:**

- A consistent case convention (for example, `camelCase` for sets and parameters, matching the examples above).
- Prefixing derived or calculated parameters (`d_`) separately from directly input, raw data parameters (`v_`), so it's visible at a glance which values come from a source file and which are computed.
- A changelog comment block at the top of the file, recording what changed and why, version by version.

## Are These GAMS-Only Habits?

Not at all. Every one of these six habits — descriptive naming, disciplined commenting, raw-over-processed data, explicit domain/type checking, smart data structures instead of implicit conventions, and consistent formatting — applies equally to Pyomo, OR-Tools, or any other modeling language. If you're curious about how these same ideas translate to Python's optimization ecosystem, see [why migrate from GAMS to Python](/en/notes/gams-to-python-why-switch/).

## Room for Academic/Research Work

An interesting, underexplored research question is measuring the actual productivity and error-rate impact of these habits empirically — for instance, comparing debugging time or defect rates between optimization models that follow a documented style guide and those that don't, across a cohort of students or practitioners. Another angle worth studying is which of these habits (naming, domain checking, structuring) contributes the most to maintainability, to help prioritize which to teach first.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Which of these six habits matters most if I can only adopt one?</h3>
<p>Domain checking (habit 4) tends to have the highest value-per-effort ratio, since it converts a class of silent, hard-to-find bugs — typos in set elements — into immediate, loud compile-time errors, for essentially zero ongoing cost once the sets are properly declared.</p>

<h3>Do these practices slow down model-building for quick, throwaway analyses?</h3>
<p>For a genuinely one-off, five-minute script, the overhead of full documentation and structuring may not be worth it. But any model that will be rerun, handed to a colleague, or revisited after a few weeks benefits quickly enough that the upfront cost is almost always worth paying.</p>

<h3>What should I do if I'm inheriting a large, poorly structured GAMS codebase?</h3>
<p>Rather than rewriting everything at once, start by adding domain checking to the sets most prone to typos and adding descriptive names only as you touch each section. If you'd like help auditing or restructuring an existing codebase, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
