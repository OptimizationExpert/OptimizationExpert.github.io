---
title: "Operating Room Scheduling Optimization with CP-SAT"
description: "Operating room scheduling with CP-SAT in Python: build a hospital's daily surgery schedule with no overlapping cases and minimal idle room time."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./operating-room-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of an operating room with a surgical table and scialytic light"
image: "./operating-room-scheduling.webp"
imageAlt: "Scheduling three hospital operating rooms on a daily Gantt chart"
tags: ["Healthcare Optimization", "Scheduling", "Operating Room", "OR-Tools", "CP-SAT", "Hospital Management"]
---

Every morning, a hospital's operating-room manager has to decide which surgery starts in which room and at what time. The decision looks simple. But any mistake in it either leaves an expensive operating room idle, or delays a patient's surgery by hours. Operating room scheduling is the core of hospital operations scheduling, because almost every other plan in the hospital depends on it.

## Why Operating Room Scheduling Is So Critical

The operating room is a hospital's most expensive physical resource. Every minute it sits empty carries a real, calculable cost — from the surgical team's wages to equipment depreciation. On the other hand, every surgery that starts later than planned pushes back the rest of the day, and can even force the next surgery to be cancelled.

What makes the problem genuinely hard is that surgery duration isn't fixed. A simple appendectomy might take 45 minutes, but the same surgery on a different patient, because of an unexpected complication, can take twice as long. On top of that, each surgeon can only be in one room at a time, and some specialized equipment only exists in certain rooms.

## The Mathematical Model for OR Scheduling

To solve this problem rigorously, it has to become a precise mathematical model. Suppose $n$ surgeries must be assigned across $m$ operating rooms over the course of a working day.

### Decision Variables

For each surgery $i$, the variable $x_{i,r}$ equals one if that surgery is assigned to room $r$. The continuous variable $s_i$ represents the actual start time of surgery $i$. The duration of each surgery is given by the parameter $d_i$.

### Objective Function

The main objective is to minimize the weighted sum of room idle time and surgical-team overtime beyond official working hours:

$$
\min \; Z = \sum_{r} w_1 \cdot \text{Idle}_r + \sum_{i} w_2 \cdot \text{Overtime}_i
$$

### Key Constraints

Each surgery must be assigned to exactly one room:

$$
\sum_{r} x_{i,r} = 1 \qquad \forall i
$$

Two surgeries assigned to the same room must not overlap in time:

$$
s_i + d_i \le s_j \quad \text{or} \quad s_j + d_j \le s_i \qquad \forall i,j \text{ in the same room}
$$

And if the two surgeries share a surgeon, that same non-overlap constraint must hold between them even if they're in two different rooms. This is exactly where the problem stops being a simple schedule and becomes a genuine combinatorial problem.

## Why This Matters

Operating-room scheduling is one of the costliest operational decisions across the entire healthcare delivery chain. Large health systems like the Cleveland Clinic have invested for years in mathematical models for OR scheduling, aiming both to reduce room idle time and to shorten patients' wait for surgery.

Multiple studies have shown that even a 10% improvement in OR utilization has a large effect — equivalent to adding a whole new operating room, without any construction cost. That makes scheduling optimization, economically speaking, sometimes the cheapest way to add treatment capacity to a hospital. For a related problem elsewhere in the hospital, the note on [surgical instrument sterilization scheduling](/en/notes/surgical-instrument-sterilization-scheduling/) is a good complement to this one.

If you'd like to learn this kind of modeling in a structured way, the course on <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">healthcare systems optimization and decision-making with Python</a> is a good option, designed exactly for this purpose.

![Traditional operating-room schedule versus a schedule optimized with a math model](./operating-room-scheduling-mid.webp)

## Room for Academic and Research Work

Operating-room scheduling is one of the most frequent topics in healthcare operations research papers, and it still has plenty of open research directions.

One active direction is stochastic modeling of surgery duration — using a probability distribution drawn from a surgeon's historical data instead of assuming a fixed duration. Another is dynamic rescheduling during the day, when an emergency surgery suddenly enters the plan. Combining both approaches with nursing-resource and post-op recovery-bed constraints still leaves plenty of open research space, well suited to academic work.

## Implementation in Python

The good news is that solving this problem doesn't require expensive commercial software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library, and specifically its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, is a good fit for this task. This solver has a ready-made structure called an interval variable, built exactly for this kind of problem.

The model's input is a list of surgeries along with an estimated duration and the surgeon responsible for each. This list is usually read from an Excel or CSV file. The initial model skeleton with interval variables in CP-SAT looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 480  # working day length in minutes

# define one interval variable per surgery, per candidate room
intervals_per_room = {r: [] for r in rooms}
for i, surgery in enumerate(surgeries):
    start = model.NewIntVar(0, horizon, f"start_{i}")
    room = model.NewIntVarFromDomain(
        cp_model.Domain.FromValues(rooms), f"room_{i}"
    )
    interval = model.NewFixedSizeIntervalVar(start, surgery.duration, f"iv_{i}")
```

The rest of the non-overlap constraints are defined with the `AddNoOverlap` function, and the weighted objective is built the same way. For problems where surgery duration isn't fixed, the [NumPy](https://numpy.org/) library is useful for simulating different duration scenarios.

If you need [help with an optimization project](/en/services/) for your hospital or clinic, the services page is a good place to start.

## Frequently Asked Questions

<h3>Does this model only apply to large hospitals?</h3>
<p>No. Even a small outpatient surgery center with two or three operating rooms can benefit from a simplified version of the same model. The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">healthcare systems optimization and decision-making with Python</a> covers this with practical examples.</p>

<h3>How are emergency surgeries handled in this model?</h3>
<p>A common approach is reserving one or two empty time blocks as emergency buffer capacity in each room, which is itself an added constraint in the optimization model, not an exception handled outside it.</p>

<h3>What should I do to implement a custom version of this model at my own hospital?</h3>
<p>Because real data and constraints differ from one hospital to another, it's best to tailor the model to actual conditions. You can request <a href="/en/services/" style="color:#2563EB; font-weight:bold;">a consultation</a> for that.</p>
