---
title: "Physician On-Call Scheduling: Modeling the Rest Rule"
description: "Modeling on-call scheduling for physicians and residents while respecting safe-rest constraints and fairly distributing night shifts, implemented with CP-SAT in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./physician-on-call-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of an on-call calendar with a rest-hours symbol"
image: "./physician-on-call-scheduling.webp"
imageAlt: "Weekly on-call schedule for emergency department physicians with a mandatory rest-hours symbol between two shifts"
tags: ["Healthcare Optimization", "Scheduling", "Physician On-Call", "CP-SAT", "OR-Tools"]
---

Every hospital keeps an on-call calendar. Which physician covers which shift on which day? The question sounds simple. But hidden behind it is a very serious constraint: rest. A physician who worked a night shift cannot come back to work the same morning. Physician fatigue isn't just their own problem — it's directly tied to patient safety. In this note, we build a complete optimization model for this problem.

## What's the Real Problem?

Departments like the emergency room never close, day or night. Every shift needs a specific number of physicians. At the same time, several strict rules have to be respected. Between the end of one night shift and the start of the next shift, a minimum number of rest hours must separate them. The number of consecutive nights any one physician works is also capped. On top of that, heavy shifts must be distributed fairly across all the department's physicians.

These constraints aren't arbitrary. Many countries have codified them into medical labor law. In the European Union, the European Working Time Directive sets a weekly working-hour cap and a minimum rest period. In the US, the ACGME has similar rules for residents. The optimization model has to respect all of these constraints simultaneously — not just shift coverage.

## Why This Matters

When a physician is fatigued, the likelihood of a medical error rises. This isn't a purely theoretical concern. Organizations like the NHS in the UK have wrestled for years with the challenge of on-call scheduling while respecting working-hour caps. When hundreds of physicians and residents work across dozens of different departments, hand-built scheduling becomes nearly impossible — a schedule that must guarantee coverage while never violating the rest rule.

On the other hand, physician dissatisfaction with unequally distributed shifts is one of the leading causes of burnout in healthcare. A model that fairly distributes the night-shift load has a direct effect on retaining specialist staff. This is exactly the same problem that the note on [large-scale hospital workforce scheduling](/en/notes/hospital-staff-scheduling-lns/) addresses from a different angle.

![Illustration of the rest constraint between two consecutive physician shifts](./physician-on-call-scheduling-mid.webp)

## A Mistake That Happens Often in Practice

A lot of manual schedules only look at the "next shift." If a physician worked Saturday night, Sunday morning is blocked off for them. But that same physician might still be free Sunday evening, even though they haven't actually rested enough yet. The real rest constraint has to be defined using the exact end and start times of shifts, not just a "next day" label. This is a simple point, but overlooking it causes hidden violations of labor law.

## The Mathematical Model

The model's main decision variable is a binary variable. If physician $p$ works shift $s$ on day $d$, its value is one:

$$
x_{p,d,s} \in \{0,1\} \quad \forall p \in P,\, d \in D,\, s \in \{\text{morning}, \text{evening}, \text{night}\}

$$

The model's objective is to minimize staffing shortfalls and the inequality of night shifts across physicians:

$$

\min \sum_{d,s} u_{d,s} + \lambda \sum_{p} \left| N_p - \bar{N} \right|

$$

where $u_{d,s}$ is the staffing shortfall for shift $s$ on day $d$, and $N_p$ is the number of night shifts physician $p$ works. The first constraint guarantees coverage for every shift:

$$

\sum_{p} x_{p,d,s} + u_{d,s} \geq r_{d,s} \quad \forall d,s

$$

Each physician works at most one shift per day:

$$

\sum_{s} x_{p,d,s} \leq 1 \quad \forall p,d

$$

The model's most important constraint is the rest constraint. If a physician worked a night shift, they cannot be on call the morning or evening of the following day:

$$

x_{p,d,\text{night}} + x_{p,d+1,\text{morning}} \leq 1 \quad \forall p,d

$$

$$

x_{p,d,\text{night}} + x_{p,d+1,\text{evening}} \leq 1 \quad \forall p,d

$$

And finally, the number of consecutive nights any physician works within any three-day window is capped:

$$

\sum_{k=d}^{d+2} x_{p,k,\text{night}} \leq 2 \quad \forall p,d

$$

## Room for Academic/Research Work

This problem is a very rich field for healthcare operations research. The simple rest constraint can be converted into a continuous-time model that computes the exact hour-level gap rather than just forbidding the next shift. Another direction is stochastic modeling of emergency-department demand, since on high-incident days the actual need for physicians drifts away from the pre-set schedule.

A third angle is combining multi-criteria fairness. Fairness isn't just about the number of nights — weekend and holiday shifts also have to be accounted for. At large scale, the Large Neighborhood Search technique also helps, making faster solves possible in multi-department hospitals.

## Implementation in Python

The good news is that a model like this can be solved entirely with free, open-source Python tools — no expensive commercial solver needed. Google's [OR-Tools](https://developers.google.com/optimization) library, and specifically its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, is built exactly for this kind of scheduling problem.

The overall model structure in CP-SAT is simple. First, boolean variables are defined for each physician, day, and shift. Then the coverage constraint, the one-shift-per-day constraint, and the rest constraint are added:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
physicians = range(n_physicians)
days = range(n_days)
shifts = ["morning", "evening", "night"]

# decision variable: does physician p work shift s on day d?
x = {}
for p in physicians:
    for d in days:
        for s in shifts:
            x[p, d, s] = model.NewBoolVar(f"x_{p}_{d}_{s}")

# constraint: at most one shift per day per physician
for p in physicians:
    for d in days:
        model.Add(sum(x[p, d, s] for s in shifts) <= 1)

# rest constraint: after a night shift, next-day morning and evening are blocked
for p in physicians:
    for d in days[:-1]:
        model.Add(x[p, d, "night"] + x[p, d + 1, "morning"] <= 1)
        model.Add(x[p, d, "night"] + x[p, d + 1, "evening"] <= 1)

# the rest of the coverage constraints, the consecutive-night cap, and the
# objective function are defined the same way.
```

If a university or hospital wants to actually deploy a model like this, familiarity with <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> is a good prerequisite. The course on <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">healthcare systems optimization and decision-making with Python</a> also covers exactly this kind of problem with hands-on projects.

## Frequently Asked Questions

<h3>Why can't this schedule just be built in Excel?</h3>
<p>With a handful of physicians and days, Excel works fine. But with dozens of physicians, multiple departments, and simultaneous rest constraints, the solution space explodes quickly. The CP-SAT solver can check thousands of possibilities in a few seconds.</p>

<h3>Does this model also apply to residents?</h3>
<p>Yes. Rest rules for residents are usually even stricter than for attending physicians. You just need to match the minimum-rest and consecutive-night-cap parameters to the local rules.</p>

<h3>What if we want to implement this model at our own hospital?</h3>
<p>Every hospital has its own internal rules and specific contracts. To tailor the model precisely to those rules, it's best to get help from a specialized <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<h3>Where should I start to learn this area thoroughly?</h3>
<p>The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">healthcare systems optimization and decision-making with Python</a> covers a complete path from fundamentals to implementing real projects in this field.</p>
