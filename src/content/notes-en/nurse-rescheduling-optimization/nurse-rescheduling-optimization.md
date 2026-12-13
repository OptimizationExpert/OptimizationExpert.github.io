---
title: "Nurse Rescheduling After an Unexpected Absence"
description: "When a nurse suddenly calls in sick, how can you rebuild shift coverage fast while changing as little as possible in the existing schedule?"
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./nurse-rescheduling-optimization_mini.webp"
minimalImageAlt: "Nurse icon with an absence mark and a replacement badge"
image: "./nurse-rescheduling-optimization.webp"
imageAlt: "A nurse shift schedule before and after an unexpected absence, with minimal reassignment"
tags: ["Health Care Optimization", "Nurse Scheduling", "CP-SAT", "OR-Tools", "Rescheduling"]
---

## Introduction

Every hospital has a pre-built schedule for nurse shifts, usually prepared several weeks in advance. But the real world rarely follows the plan.

A nurse calls in sick early in the morning. Her shift is suddenly uncovered. The nurse manager has to find a replacement within minutes — not hours.

The simple fix is to rebuild the entire schedule from scratch. But that approach has a real cost: a large-scale change confuses the whole staff, and everyone has to re-check their new shift. This article shows a better way — rescheduling with the smallest possible change.

## Why it matters

Unexpected nurse absences are one of the most common operational challenges hospitals face. Illness, emergency leave, or family issues always disrupt part of the schedule. When these absences aren't handled well, patient care quality suffers.

A hospital network like Cleveland Clinic, with thousands of nurses across multiple hospitals, deals with dozens of sudden absences every single day. The real challenge for such organizations isn't just "finding a replacement" — it's finding the replacement that disrupts the fewest other schedules.

This problem has a human side too. When a nurse's schedule keeps changing unpredictably, her job satisfaction drops. Smart rescheduling guarantees shift coverage while also preserving the stability of everyone else's schedule.

## Problem framework

Consider a baseline schedule that already exists. For every nurse and every shift, it specifies whether she works that shift or not — the result of weeks of careful planning.

Now one or more nurses suddenly become unavailable. Their shifts must be reassigned to other, available nurses. But every change has a cost: a nurse whose shift gets swapped has to be notified and re-coordinated.

The goal is to find a new schedule that covers every required shift, while staying as close as possible to the original one. In the research literature, this approach is called "minimal-disruption rescheduling."

![Nurse shift schedule before and after minimal-disruption rescheduling](./nurse-rescheduling-optimization-mid.webp)

## Mathematical formulation

Parameters of the model:

- $N$: the set of nurses
- $D$: the set of days in the planning horizon
- $S$: the set of shifts per day, e.g. morning, evening, night
- $x^{0}_{n,d,s}$: the baseline schedule value — one if nurse $n$ worked shift $(d,s)$
- $A_{n,d,s}$: one if nurse $n$ is available for shift $(d,s)$; zero for an absent nurse
- $r_{d,s}$: the minimum number of nurses required for shift $(d,s)$

The decision variable is $x_{n,d,s}$: one if nurse $n$ is assigned to shift $(d,s)$ in the new schedule.

The objective is to minimize the total number of changes from the baseline schedule:

$$
\begin{aligned}
&\min \sum_{(n,d,s):\, x^{0}_{n,d,s}=1} (1 - x_{n,d,s}) \\\
&+\,\; \sum_{(n,d,s):\, x^{0}_{n,d,s}=0} x_{n,d,s}

\end{aligned}
$$

The first term counts shifts taken away from a previously assigned nurse. The second counts new shifts given to a different nurse. Their sum is the total number of changes.

The coverage constraint must hold for every shift:

$$

\sum_{n \in N} x_{n,d,s} \ge r_{d,s} \qquad \forall d \in D, s \in S

$$

The availability constraint forbids assigning an absent nurse:

$$

x_{n,d,s} \le A_{n,d,s} \qquad \forall n,d,s

$$

And the one-shift-per-day constraint:

$$

\sum_{s \in S} x_{n,d,s} \le 1 \qquad \forall n \in N, d \in D

$$

Other constraints are usually added too: minimum rest between two shifts, a cap on consecutive shifts, and matching nurse skills to ward requirements. These are defined exactly the same way as in the original nurse-rostering model.

This is a binary integer program. Since the number of variables is usually limited — a handful of nurses, a few remaining days — a CP or MILP solver solves it in seconds.

## A small example

Suppose a ward has 12 nurses and a three-day horizon. The baseline schedule is already set for everyone. Early on day one, one nurse reports she can't make her night shift.

The rescheduling model runs immediately. The result is usually just one or two small changes: an available nurse takes the absent nurse's place. Maybe one more small change is needed to respect the rest constraint.

The rest of the schedule stays exactly as it was. The other ten nurses never even hear about the disruption — their schedules are unchanged.

## Fairness in distributing changes

A subtle issue shows up over time. If the objective is purely "minimize the number of changes," the model might keep picking the same nurse to fill gaps — simply because her schedule happens to fit open shifts more often than others.

Repeated over weeks, this becomes unfair. The fix is adding a soft penalty to the objective. Each nurse gets a counter — "number of changes received this past month" — and that counter is added into the objective, so the model spreads changes across different nurses.

The result is a two-objective model: minimizing total disruption, and distributing it fairly. The two can be combined with weights, or explored separately with an $\varepsilon$-constraint approach.

## Room for academic and research work

Minimal-disruption rescheduling is an active research area in workforce planning. The base version is the model shown above.

One extension adds priority weighting to changes — for example, changing the shift of a volunteer nurse might be treated as cheaper than changing another nurse's. Another models simultaneous absences of several nurses at once, which happens during crises such as a pandemic.

A third direction combines this model with absence prediction. If each nurse's absence probability is estimated in advance, the baseline schedule itself can be designed to be a bit more robust from the start. This combination is a strong thesis topic at the intersection of machine learning and optimization.

## Implementation in Python

This model can be solved entirely with free, open-source tools. Since it's a binary constraint program, [OR-Tools](https://developers.google.com/optimization) — and specifically the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver — is an excellent fit.

A basic model skeleton in Python starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

nurses = range(12)
days = range(3)
shifts = range(3)  # morning, evening, night

# decision variable: does nurse n work shift s on day d?
x = {}
for n in nurses:
    for d in days:
        for s in shifts:
            x[n, d, s] = model.NewBoolVar(f"x_{n}_{d}_{s}")

# constraint: the absent nurse (e.g. nurse 3, day 0, night shift) cannot be assigned
model.Add(x[3, 0, 2] == 0)
```

The remaining constraints and the minimal-disruption objective are defined the same way.

## Conclusion

An unexpected absence is an unavoidable part of nurse management. The right response isn't a full schedule rebuild — it's a small, targeted change. The minimal-disruption rescheduling model does exactly that, automatically and fast.

## FAQ

**Why minimize changes instead of just rebuilding the schedule from scratch?**
Because a wide-reaching change has a hidden cost. Every nurse whose shift changes has to be notified and has to re-check her own schedule. Minimizing changes keeps that cost as low as possible.

**Is this model fast enough for real-world use?**
Yes. The number of nurses and the remaining horizon are both limited. A modern CP-SAT solver typically solves this model in a fraction of a second to a few seconds — fast enough for a same-morning decision.

**Where should I start if I want to implement this for my own hospital's real system?**
A custom implementation needs your hospital's real work rules — contracts, skill requirements, and hour caps — so feel free to reach out for a consultation.
