---
title: "Physician On-Call Scheduling: Modeling Rest Rules"
description: "Modeling on-call schedules for physicians and residents with safe rest constraints and fair night-shift distribution, solved with CP-SAT in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./physician-on-call-scheduling-en_mini.webp"
minimalImageAlt: "Minimal icon of an on-call physician calendar with a rest-clock symbol"
image: "./physician-on-call-scheduling-en.webp"
imageAlt: "Weekly on-call schedule for emergency department physicians, showing a mandatory rest-clock symbol between two shifts"
tags: ["Health Care Optimization", "Physician Scheduling", "On-Call Scheduling", "CP-SAT", "OR-Tools"]
---

Every hospital has an on-call calendar. Which physician covers which shift on which day? The question sounds simple. But behind it hides a serious constraint: rest. A physician who worked the night shift cannot start again the next morning. Physician fatigue isn't only the physician's own problem — it bears directly on patient safety. This note builds a complete optimization model for exactly this problem.

## The Real-World Problem

Departments like the emergency room never close, day or night. Every shift needs a specific number of physicians on duty. At the same time, several strict rules must hold simultaneously. Between the end of a night shift and the start of the next shift, a minimum rest period must pass. The number of consecutive nights a physician works is also capped. On top of that, heavy shifts must be distributed fairly across every physician in the department.

These restrictions aren't arbitrary. Many countries have written them into medical labor law. In the European Union, the European Working Time Directive sets a ceiling on weekly working hours and a minimum rest period. In the United States, the ACGME enforces similar rules for medical residents. An optimization model has to satisfy every one of these rules at once, not just shift coverage.

## Why This Matters

When a physician is fatigued, the risk of a medical error rises. This isn't a purely theoretical concern. Organizations like the NHS in the United Kingdom have wrestled for years with this challenge. Scheduling physician on-call duty while respecting working-hour ceilings is genuinely hard at scale. When hundreds of physicians and residents work across dozens of departments, building a schedule by hand becomes nearly impossible. That schedule must guarantee coverage and never violate the rest rule.

On top of that, dissatisfaction with unequal shifts is one of the leading causes of burnout in healthcare. A model that distributes the night-shift burden fairly has a direct effect on how long specialists stay in the field. This is exactly the angle that the note on [large-scale hospital workforce scheduling](/notes/hospital-staff-scheduling-lns/) tackles from a different direction.

![Illustration of the rest constraint between two consecutive physician shifts](./physician-on-call-scheduling-en-mid.webp)

## A Mistake That Keeps Happening in Practice

Many hand-built schedules only look at the "next shift." If a physician worked Saturday night, Sunday morning is blocked for them. But that same physician might still be listed as free Sunday evening, even though they haven't actually rested long enough. A real rest constraint must come from the exact end and start times of each shift. It shouldn't rely on just a "next day" label. It's a simple point, but ignoring it causes hidden violations of labor law.

## Mathematical Formulation

The model's main decision variable is binary. It equals one when physician $p$ works shift $s$ on day $d$:

$$x_{p,d,s} \in \{0,1\} \quad \forall p \in P,\, d \in D,\, s \in \{\text{morning}, \text{evening}, \text{night}\}$$

The objective minimizes staffing shortfall together with inequality in night shifts across physicians:

$$\min \sum_{d,s} u_{d,s} + \lambda \sum_{p} \left| N_p - \bar{N} \right|$$

where $u_{d,s}$ is the staffing shortfall for shift $s$ on day $d$, and $N_p$ is the number of night shifts worked by physician $p$. The first constraint guarantees coverage for every shift:

$$\sum_{p} x_{p,d,s} + u_{d,s} \geq r_{d,s} \quad \forall d,s$$

Every physician works at most one shift per day:

$$\sum_{s} x_{p,d,s} \leq 1 \quad \forall p,d$$

The model's most important constraint is the rest constraint. If a physician worked the night shift, they cannot be on duty the following morning or evening:

$$x_{p,d,\text{night}} + x_{p,d+1,\text{morning}} \leq 1 \quad \forall p,d$$

$$x_{p,d,\text{night}} + x_{p,d+1,\text{evening}} \leq 1 \quad \forall p,d$$

Finally, the number of consecutive nights any physician works is capped within every rolling three-day window:

$$\sum_{k=d}^{d+2} x_{p,k,\text{night}} \leq 2 \quad \forall p,d$$

## Room for Academic and Research Work

This problem is a rich field for health operations research. The simple rest constraint can be extended into a continuous-time model. Such a model computes the exact gap in hours, instead of merely forbidding the next shift. Another direction is stochastic modeling of emergency demand. On high-incident days, the actual need for physicians drifts away from the pre-set schedule.

A third angle combines multiple fairness criteria. Fairness isn't just about the count of nights; weekend shifts and public holidays need to be weighed too. At large scale, the Large Neighborhood Search technique also helps, enabling faster solutions for multi-department hospitals.

## Implementation in Python

The good news is that a model like this can be solved entirely with free, open-source Python tools. There's no need for an expensive commercial solver. Google's [OR-Tools](https://developers.google.com/optimization) library, and specifically its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, is built exactly for this kind of scheduling problem.

The overall model structure in CP-SAT is simple. Boolean variables are defined first for every physician, day, and shift. Then the coverage constraint, the one-shift-per-day constraint, and the rest constraint are added:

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

# constraint: at most one shift per day for each physician
for p in physicians:
    for d in days:
        model.Add(sum(x[p, d, s] for s in shifts) <= 1)

# rest constraint: after a night shift, the next morning and evening are forbidden
for p in physicians:
    for d in days[:-1]:
        model.Add(x[p, d, "night"] + x[p, d + 1, "morning"] <= 1)
        model.Add(x[p, d, "night"] + x[p, d + 1, "evening"] <= 1)

# the remaining coverage constraints, the consecutive-night cap, and the objective
# are defined the same way.
```

If a university or hospital wants to actually implement a model like this, familiarity with [mathematical modeling](/courses/optimization-modeling/) is a good prerequisite. The [Health Systems Optimization and Decision-Making with Python](/courses/health-opt/) course covers exactly this kind of problem with hands-on projects.

## Conclusion

A physician on-call schedule looks like a simple calendar. A safe one, though, must satisfy coverage, rest, and fairness all at once. A CP-SAT model captures every one of these rules explicitly, instead of leaving them to a scheduler's memory.

## FAQ

<h3>Why can't this schedule be built in Excel?</h3>
<p>With a handful of physicians and days, Excel works fine. But with dozens of physicians, several departments, and simultaneous rest constraints, the solution space explodes quickly. A CP-SAT solver can check thousands of possibilities in a few seconds.</p>

<h3>Does this model also apply to medical residents?</h3>
<p>Yes. Rest rules for residents are usually even stricter than for attending physicians. It's enough to match the minimum-rest and consecutive-night-cap parameters to local regulations.</p>

<h3>What should we do to implement this model for our own hospital?</h3>
<p>Every hospital has its own internal rules and specific contracts. For an exact fit between the model and those rules, it's best to get help through a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<h3>Where should I start to learn this area in full?</h3>
<p>The <a href="/courses/health-opt/" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course covers a complete path from fundamentals to real-world project implementation in this field.</p>

<!-- Paired with the Persian version: src/content/notes/physician-on-call-scheduling/physician-on-call-scheduling.md (already published; same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
