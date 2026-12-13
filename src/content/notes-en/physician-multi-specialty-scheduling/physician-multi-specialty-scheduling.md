---
title: "Scheduling Multi-Specialty Physicians: Smart Shifts"
description: "How can hospitals assign physicians who hold two specialties at once, across departments and shifts, without wasting their flexibility?"
pubDate: 2026-12-07
author: "dr-soroudi"
minimalImage: "./physician-multi-specialty-scheduling_mini.webp"
minimalImageAlt: "A physician icon linked to two hospital department badges"
image: "./physician-multi-specialty-scheduling.webp"
imageAlt: "Shift schedule across three hospital departments, with one dual-specialty physician shared between two"
tags: ["Healthcare Optimization", "Physician Scheduling", "Multi-Skill Allocation", "CP-SAT", "OR-Tools"]
relatedCourses: ["health-opt"]
relatedNotes: []
hubCluster: health
---

## Introduction

In many health systems, a physician does not hold just one specialty. Some physicians carry board certification in two fields at once. One doctor, for example, may be certified in both internal medicine and critical care.

These physicians create a valuable opportunity for a hospital. They can work across different departments depending on the day's need. But this flexibility creates a new scheduling problem of its own. Someone must decide which shift, in which department, each dual-specialty physician should cover.

## Why This Problem Matters

A hospital with many multi-specialty physicians holds a flexible workforce in reserve. If that workforce is not scheduled well, part of its value is lost. A group like Kaiser Permanente, a large multi-specialty physician organization in the US, faces exactly this challenge. Hundreds of physicians, each with a different mix of specialties, must be assigned across dozens of departments and clinics every week.

When one department falls temporarily short of staff, a dual-specialty physician can fill that gap. Finding this match automatically is exactly what an optimization model should do. Solving it by hand becomes nearly impossible once more than a few physicians are involved. The note on [on-call physician scheduling](/en/notes/physician-on-call-scheduling/) looks at a related angle of the same challenge: rest constraints.

## Problem Framework

Picture a hospital with several specialty departments. Each department needs a minimum number of physicians on every shift, every day. Some physicians hold only one specialty and can only be assigned to one department. Others hold two specialties and can work in either of the matching departments.

The model's goal is to assign each physician to one department and shift. That assignment must meet each department's coverage need. At the same time, it must never exceed what a physician is actually qualified to do. A physician can only be in one department per shift, since nobody can work two places at once.

There is one more detail worth capturing. When a dual-specialty physician covers their second specialty, they are usually somewhat less efficient there than in their primary one. A good model should account for this, not just for raw shift coverage.

![A staffing shortfall in one specialty is covered by the spare capacity of a dual-specialty physician from another](./physician-multi-specialty-scheduling-mid.webp)

## Mathematical Formulation

Model parameters:

- $P$: the set of physicians
- $K$: the set of specialties, such as internal medicine, cardiology, emergency
- $D$: the set of days in the planning horizon
- $S$: the set of shifts per day
- $Q_{p,k}$: one if physician $p$ is qualified in specialty $k$, zero otherwise
- $Q^{\text{primary}}_{p,k}$: one if specialty $k$ is physician $p$'s primary specialty
- $r_{k,d,s}$: the minimum number of physicians required for specialty $k$ on day $d$, shift $s$

The decision variable is $x_{p,k,d,s}$: one if physician $p$ is assigned to specialty $k$ on day $d$, shift $s$. An auxiliary variable $u_{k,d,s}$ captures the shortfall in that specialty and shift.

The qualification constraint rules out any assignment beyond a physician's training:

$$
x_{p,k,d,s} \le Q_{p,k} \qquad \forall p \in P,\, k \in K,\, d \in D,\, s \in S

$$

The one-assignment-per-shift constraint stops a physician from being in two departments at once:

$$

\sum_{k \in K} x_{p,k,d,s} \le 1 \qquad \forall p \in P,\, d \in D,\, s \in S

$$

The coverage constraint satisfies each specialty's requirement, with the shortfall variable as a release valve:

$$

\sum_{p \in P} x_{p,k,d,s} + u_{k,d,s} \ge r_{k,d,s} \qquad \forall k \in K,\, d \in D,\, s \in S

$$

The objective minimizes two things at once: coverage shortfall, and unnecessary use of a physician in their secondary specialty:

$$
\begin{aligned}
&
\min \sum_{k,d,s} w_k \, u_{k,d,s} \\\
&+\,\; \lambda \sum_{p,k,d,s} \left(1 - Q^{\text{primary}}_{p,k}\right) x_{p,k,d,s}

\end{aligned}
$$

The weight $w_k$ is usually set very large. This guarantees the model always clears coverage shortfalls first. The second term only matters once several solutions tie on shortfall.

## A Small Example

Picture a small hospital with three departments: internal medicine, cardiology, and emergency. Every morning shift, internal medicine needs five physicians, but only has four full-time specialists. At the same time, cardiology has one extra physician beyond its evening shift need.

If one cardiology physician also holds a secondary certification in internal medicine, the model can send them there in the morning. That same evening, they return to their primary department. The result is full coverage in both departments, with no extra hiring needed.

## Research and Academic Potential

This problem is a version of multi-skill workforce scheduling in the operations research literature. One natural extension is adding a distinct cost for every physician-specialty pairing, instead of one flat penalty for a secondary specialty.

Another direction models uncertainty in each department's demand. Emergency demand swings widely from day to day, while internal medicine demand is usually steadier. Pairing this model with a stochastic optimization approach makes for a strong thesis topic.

A third angle is learning historical assignment patterns. By analyzing past data, one can predict which dual-specialty physician usually helps which department more. That information could tune the weight $\lambda$ intelligently, rather than fixing it by hand.

## Python Implementation

This model can be solved entirely with free, open-source Python tools, without any expensive commercial solver. Since the variables are binary and the constraints are combinatorial, [OR-Tools](https://developers.google.com/optimization) and the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver are a strong fit.

A first skeleton of the model in Python starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

physicians = range(10)
specialties = ["internal", "cardiology", "emergency"]
days = range(7)
shifts = ["morning", "evening"]

# Decision variable: does physician p cover specialty k on day d, shift s?
x = {}
for p in physicians:
    for k in specialties:
        for d in days:
            for s in shifts:
                x[p, k, d, s] = model.NewBoolVar(f"x_{p}_{k}_{d}_{s}")

# Qualification constraint: only allow assignments the physician is trained for
# (qualified[p, k] is set in advance from each physician's credentials)
```

The one-assignment-per-shift constraint, the coverage constraint with its shortfall variable, and the objective are defined the same way. For complementary techniques on large-scale health-workforce scheduling, [this note](/en/notes/hospital-staff-scheduling-lns/) is also useful.

The course [Healthcare Optimization and Decision-Making with Python](/courses/health-opt/) covers this kind of assignment model alongside hands-on projects.

## Summary

Multi-specialty physicians are a hidden asset in many hospitals. Without the right model, that asset goes underused. A multi-skill assignment model is exactly the tool that turns this flexibility into real shift coverage.

## Frequently Asked Questions

<h3>Why is this harder than ordinary physician scheduling?</h3>
<p>Because every dual-specialty physician has several possible assignments, not just one fixed department. That sharply enlarges the solution space and makes manual scheduling difficult.</p>

<h3>Does this model only apply to large hospitals?</h3>
<p>No. Even a small clinic with two or three dual-specialty physicians can benefit. The CP-SAT solver handles models this size in a fraction of a second.</p>

<h3>What if I want to implement this for my own practice?</h3>
<p>Every practice has its own mix of specialties and internal rules. To fit the model precisely to your situation, a specialized <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> is the best starting point.</p>

<h3>Where should I start to learn this area in depth?</h3>
<p>The course <a href="/courses/health-opt/" style="color:#2563EB; font-weight:bold;">Healthcare Optimization and Decision-Making with Python</a> covers health-workforce scheduling models, including multi-skill assignment, with real projects.</p>

<!-- Paired with the Persian version: src/content/notes/physician-multi-specialty-scheduling/physician-multi-specialty-scheduling.md (already published on the live site; same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
