---
title: "Multi-Specialty Physician Scheduling: Smart Assignment"
description: "How can physicians who hold more than one specialty be assigned, shift by shift, across a hospital's different departments in an optimal way?"
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./physician-multi-specialty-scheduling-en_mini.webp"
minimalImageAlt: "A physician icon with two specialty badges linked to two hospital departments"
image: "./physician-multi-specialty-scheduling-en.webp"
imageAlt: "A physician shift schedule across three specialty departments, with one multi-specialty physician shared between two of them"
tags: ["Health Care Optimization", "Physician Scheduling", "Multi-Skill Staffing", "CP-SAT", "OR-Tools"]
---

## Introduction

In many health systems, a physician doesn't hold just one specialty. Some physicians are certified in two specialties at once. One example is a physician trained in both internal medicine and critical care.

These physicians create a valuable opportunity for a hospital. Depending on the day's needs, they can work in different departments. But that same flexibility creates a new scheduling problem. Someone has to decide which shift, in which department, each multi-specialty physician should cover.

## Why it matters

A hospital with many multi-specialty physicians effectively holds a flexible workforce reserve. If that reserve isn't scheduled well, part of its value is lost. A multi-specialty medical group like Kaiser Permanente, a large one in the United States, faces exactly this challenge. Hundreds of physicians, each with a different mix of specialties, must be assigned across dozens of departments and clinics every week.

When one department is briefly short-staffed, a multi-specialty physician can fill that gap. This is exactly what an optimization model should find automatically. Solving this by hand, with more than a handful of physicians, becomes nearly impossible. The note on [on-call scheduling](/notes/physician-on-call-scheduling/) looks at a related angle of this same challenge: rest constraints.

## Problem framework

Consider a hospital with several specialty departments. Each department, on each day and shift, needs a minimum number of physicians. Some physicians hold only one specialty and can only be assigned to one department. Others are dual-qualified and can work in either of two related departments.

The model's goal is to assign every physician to a specific department and shift. That assignment must meet each department's coverage requirement. At the same time, it must never exceed a physician's actual qualifications. A physician can only be in one department per shift — never two at once.

One more subtlety matters here. When a multi-specialty physician covers their secondary specialty, they're typically a bit less efficient there. A good model should account for this too, not just raw shift coverage.

![A staffing shortfall in one specialty is covered by a surplus physician from another, cross-qualified specialty](./physician-multi-specialty-scheduling-en-mid.webp)

## Mathematical formulation

Parameters of the model:

- $P$: the set of physicians
- $K$: the set of specialties, e.g. internal medicine, cardiology, emergency
- $D$: the set of days in the planning horizon
- $S$: the set of shifts per day
- $Q_{p,k}$: one if physician $p$ is qualified in specialty $k$; zero otherwise
- $Q^{\text{primary}}_{p,k}$: one if specialty $k$ is physician $p$'s primary specialty
- $r_{k,d,s}$: the minimum number of physicians required for specialty $k$ on day $d$, shift $s$

The decision variable is $x_{p,k,d,s}$: one if physician $p$ is assigned to specialty $k$ on day $d$, shift $s$. An auxiliary variable $u_{k,d,s}$ captures the coverage shortfall for that specialty and shift.

The qualification constraint forbids assigning a physician outside their training:

$$ x_{p,k,d,s} \le Q_{p,k} \qquad \forall p \in P,\, k \in K,\, d \in D,\, s \in S $$

The one-assignment-per-shift constraint prevents a physician from being in two places at once:

$$ \sum_{k \in K} x_{p,k,d,s} \le 1 \qquad \forall p \in P,\, d \in D,\, s \in S $$

The coverage constraint meets each specialty's requirement, with help from the shortfall variable:

$$ \sum_{p \in P} x_{p,k,d,s} + u_{k,d,s} \ge r_{k,d,s} \qquad \forall k \in K,\, d \in D,\, s \in S $$

The objective minimizes two things at once: coverage shortfall, and unnecessary use of a physician's secondary specialty:

$$ \min \sum_{k,d,s} w_k \, u_{k,d,s} \;+\; \lambda \sum_{p,k,d,s} \left(1 - Q^{\text{primary}}_{p,k}\right) x_{p,k,d,s} $$

The weight $w_k$ is usually set very large. That guarantees the model clears any coverage shortfall first. The second term only matters when several solutions tie on shortfall.

## A small example

Consider a small hospital with three departments: internal medicine, cardiology, and emergency. Every morning shift, internal medicine needs five physicians, but only has four full-time specialists. At the same time, cardiology has one physician more than it needs on the evening shift.

Suppose one cardiology physician also holds a secondary qualification in internal medicine. The model can then send them to internal medicine in the morning. That same evening, they return to their primary department. The result is full coverage in both departments, with no extra hiring required.

## Room for academic and research work

This problem is a version of multi-skill workforce scheduling in the operations research literature. One natural extension adds a distinct cost for every physician-specialty pair, instead of a single flat penalty for a secondary specialty.

Another direction models demand uncertainty for each department. Emergency demand swings heavily from day to day, while internal medicine demand is usually steadier. Combining this model with a stochastic optimization approach is a strong thesis topic.

A third angle is learning from historical assignment patterns. By analyzing past data, one can estimate which multi-specialty physician tends to help which department most. That information could tune the weight $\lambda$ intelligently.

## Implementation in Python

This model can be solved entirely with free, open-source Python tools, with no need for an expensive commercial solver. Since the variables are binary and the constraints are combinatorial, [OR-Tools](https://developers.google.com/optimization) and its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver are an excellent fit.

A basic model skeleton in Python starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

physicians = range(10)
specialties = ["internal", "cardiology", "emergency"]
days = range(7)
shifts = ["morning", "evening"]

# decision variable: does physician p cover specialty k on day d, shift s?
x = {}
for p in physicians:
    for k in specialties:
        for d in days:
            for s in shifts:
                x[p, k, d, s] = model.NewBoolVar(f"x_{p}_{k}_{d}_{s}")

# qualification constraint: only assign a physician to a specialty they hold
# (qualified[p, k] is precomputed from each physician's credentials)
```

The one-assignment-per-shift constraint, the coverage constraint with its shortfall variable, and the objective are defined the same way. For a complementary technique on large-scale health workforce scheduling, [this note](/notes/hospital-staff-scheduling-lns/) is also useful.

The [Health Systems Optimization and Decision-Making with Python](/courses/health-opt/) course covers this kind of assignment model alongside hands-on projects.

## Conclusion

Multi-specialty physicians are a hidden asset in many hospitals. Without the right model, that asset doesn't get used well. The multi-skill assignment model is exactly the tool that turns this flexibility into real shift coverage.

## FAQ

<h3>Why is this harder than ordinary physician scheduling?</h3>
<p>Because every multi-specialty physician has several possible assignments, not one fixed department. This sharply enlarges the feasible solution space and makes manual scheduling difficult.</p>

<h3>Does this model only apply to large hospitals?</h3>
<p>No. Even a small clinic with two or three multi-specialty physicians can benefit from this model. The CP-SAT solver solves models this size in a fraction of a second.</p>

<h3>Where should I start if I want to implement this for my own practice?</h3>
<p>Every medical group has its own mix of specialties and internal rules. For a model tailored to those specifics, it's best to get help through a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<h3>Where can I learn this area in full?</h3>
<p>The <a href="/courses/health-opt/" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course covers health workforce scheduling models, including multi-skill assignment, with real projects.</p>

<!-- Paired with the Persian version: potential/physician-multi-specialty-scheduling/physician-multi-specialty-scheduling.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
