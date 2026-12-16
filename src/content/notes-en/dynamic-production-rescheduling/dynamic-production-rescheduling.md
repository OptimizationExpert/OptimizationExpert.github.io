---
title: "Dynamic Production Rescheduling After a Line Disruption"
description: "When a machine breaks down mid-schedule, how do you rebuild the production plan fast, changing as little as possible of what was already running?"
pubDate: 2026-12-16
author: "dr-soroudi"
minimalImage: "./dynamic-production-rescheduling_mini.webp"
minimalImageAlt: "Minimal icon of a production line with one broken machine and a small schedule patch"
image: "./dynamic-production-rescheduling.webp"
imageAlt: "Gantt chart of a production schedule before and after a machine breakdown, with only two operations shifted"
tags: ["Production Scheduling", "Rescheduling", "CP-SAT", "OR-Tools", "Supply Chain"]
relatedCourses: ["vrp-python"]
relatedNotes: ["job-shop-scheduling-cp-sat", "rolling-horizon-optimization-python", "nurse-rescheduling-optimization"]
hubCluster: scheduling
---

## Introduction

A production schedule is the output of hours of careful optimization. The order of operations on every machine is fixed well in advance. Real shop floors rarely stick to that plan.

A key machine breaks down without warning. Or a rush order with a tight deadline lands in the middle of the shift. The production supervisor has minutes to react, not hours.

The easy fix is to rebuild the whole schedule from scratch. That fix has a hidden cost. Every change has to be communicated to operators and downstream stations. This note shows a better path: dynamic rescheduling, with the smallest change that still works.

## Why this matters

Machine breakdowns and rush orders are a fact of life on any factory floor. An industry where companies like Toyota run tightly tuned assembly lines shows exactly how real this problem is. Lean manufacturing systems build in a fast-reaction step for precisely these moments.

When a machine goes down, every operation queued on it stalls. A slow reaction lets that delay spread through the whole line. An overreaction rebuilds the entire plan and confuses every operator who already knew their task order.

Smart rescheduling finds the middle ground between these two extremes. It absorbs the disruption quickly, while leaving the healthy part of the schedule untouched.

## Framing the problem

Assume a baseline production schedule already exists. It was solved exactly like the [job shop scheduling problem](/notes/job-shop-scheduling-cp-sat/): every order is a sequence of operations tied to specific machines.

At some point during execution, an unexpected event hits. Machine two, say, goes offline for an emergency repair. Operations that had already started or finished by that moment can no longer change.

A new schedule has to be found. It must account for the machine outage and re-sequence the remaining operations. The goal is not only a fast finish, but also the smallest possible drift from the original plan.

This problem goes by the name "reactive rescheduling" in the research literature. The difference with [rolling horizon optimization](/notes/rolling-horizon-optimization-python/) is clear. Rolling horizon re-solves periodically, as fresh demand data arrives. Here, a sudden event is what triggers the re-solve.

![Production schedule before and after a machine breakdown, with only two operations shifted](./dynamic-production-rescheduling-mid.webp)

## Mathematical formulation

Model parameters:

- $J$: the set of production orders
- $O_j$: the ordered sequence of operations for order $j$
- $p_{j,k}$: processing time of operation $k$ of order $j$
- $m_{j,k}$: the machine required by operation $k$ of order $j$
- $S^{0}_{j,k}$: the start time of that operation in the original, pre-disruption schedule
- $F$: the set of operations already started or finished at the moment of disruption
- $[b^{start}, b^{end}]$: the outage window on the affected machine

The decision variable is $S_{j,k}$: the new start time of each remaining operation. An auxiliary variable $\delta_{j,k}$ captures how far each operation moves from the original plan.

The objective blends overall completion time with the amount of disruption to the plan:

$$
\min \;\; \alpha \, C_{max} \;+\; \beta \sum_{(j,k) \notin F} \delta_{j,k}
$$

The deviation definition is written as a pair of linear constraints:

$$
\delta_{j,k} \ge S_{j,k} - S^{0}_{j,k}, \qquad \delta_{j,k} \ge S^{0}_{j,k} - S_{j,k} \qquad \forall (j,k) \notin F
$$

The precedence constraint keeps each order's own operation sequence intact:

$$
S_{j,k+1} \ge S_{j,k} + p_{j,k} \qquad \forall j \in J,\; k
$$

Frozen operations must stay exactly at their original time:

$$
S_{j,k} = S^{0}_{j,k} \qquad \forall (j,k) \in F
$$

Finally, the no-overlap constraint holds on every machine. The broken machine's outage is treated as a fixed, occupying operation of its own:

$$
S_{j,k} + p_{j,k} \le S_{j',k'} \;\;\vee\;\; S_{j',k'} + p_{j',k'} \le S_{j,k} \qquad \forall (j,k),(j',k') \text{ on the same machine}
$$

The weights $\alpha$ and $\beta$ tune the relative importance of speed versus stability. Picking these two weights is usually a matter of factory policy.

## A numerical example

Picture four production orders running across three machines. The baseline schedule was fixed for the whole day in advance. At minute ninety, machine two drops offline for a forty-minute emergency repair.

Two operations were scheduled right in that window on machine two. Both have to be pushed back. Every other operation, on machines one and three, can still run exactly as planned.

The rescheduling model runs the moment the breakdown is reported. Its result only moves those two operations. The remaining ten operations in the plan keep their original start times. The fourth order's due date slips by just fifteen minutes, a number that a full rebuild could easily have made much worse.

## Balancing stability and efficiency

One subtlety sits in the relationship between the two objective terms. Minimizing only $C_{max}$ can shuffle the entire plan to finish a few minutes sooner. That kind of sweeping change is costly in practice.

Minimizing only $\sum \delta_{j,k}$ keeps the plan very stable. Delivery delay, though, might then grow past what is acceptable. Neither extreme is the right answer on its own.

The usual approach is tracing a [Pareto frontier](/notes/pareto-frontier-generation-python/) between the two goals. A production supervisor looking at that frontier can pick the trade-off that fits the day. Some days tardiness matters more; other days, a calm, undisturbed line does.

## Room for academic and research work

Reactive production rescheduling is an active branch of scheduling research. The stability-versus-efficiency trade-off shows up in the literature under names like "match-up scheduling."

One research direction compares reaction policies: full rescheduling, partial rescheduling, or a simple right-shift of only the affected operations. Each policy trades solving speed against solution quality differently.

Another direction predicts disruptions before they happen. Maintenance data can estimate each machine's breakdown probability. With that estimate, the baseline schedule's time buffers can be placed more intelligently from the start. This mix of machine learning and scheduling optimization is a common thesis topic.

A third direction extends the model to flexible job shops, where each operation can run on several alternative machines. A disruption in that setting opens up even more rescheduling options.

## Python implementation

This model can be solved entirely with free, open-source tools. The problem is fundamentally a constraint program over time intervals. For that reason, [OR-Tools](https://developers.google.com/optimization) and the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver are a natural fit, the same tool used in [job shop scheduling](/notes/job-shop-scheduling-cp-sat/).

The key implementation detail is the split between "frozen" and "free" operations. Frozen operations are pinned with a simple equality constraint. The machine outage is added as a fixed, occupied interval on that machine's own interval list.

Here is the skeleton the model starts from in Python:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 480  # remaining horizon, in minutes

# each remaining operation gets a fresh interval variable
start = model.NewIntVar(0, horizon, "start_j1_k2")
interval = model.NewIntervalVar(start, duration_j1_k2, start + duration_j1_k2, "iv_j1_k2")

# a frozen operation (already started or finished) is pinned to its original time
model.Add(start_frozen_op == original_start_frozen_op)

# the machine outage is added as a fixed interval on that machine's list
breakdown_interval = model.NewIntervalVar(90, 40, 130, "machine2_breakdown")
```

The precedence constraints, the no-overlap constraint on every machine, and the blended objective are all defined the same way.

Anyone who wants a more realistic version of this model can check the [Routing and Optimization with Python](/courses/vrp-python/) course.

## Summary

A production line disruption is something that happens sooner or later. The right response is not a full rebuild from scratch; it is a quick, targeted fix. The dynamic rescheduling model does exactly that, in a matter of seconds, much like [nurse rescheduling](/notes/nurse-rescheduling-optimization/) does in healthcare.

## Frequently asked questions

<h3>How is this different from plain job shop scheduling?</h3>
<p>Plain scheduling builds a plan from a blank slate. Here, a plan already exists, and only the affected part gets fixed, with an extra objective that keeps the rest of the plan stable.</p>

<h3>Does this approach handle several simultaneous machine breakdowns?</h3>
<p>Yes. Each broken machine is simply added as one more fixed, occupied interval in the model. The number of outages doesn't change the model's structure; it only makes the model a bit larger.</p>

<h3>What would it take to implement this for my own factory's production line?</h3>
<p>A real implementation needs your factory's actual machine routings and shop-floor rules. For that kind of work, it's best to reach out through <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<h3>Which course covers production scheduling with Python in more depth?</h3>
<p>The <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Routing and Optimization with Python</a> course covers the constraint programming and OR-Tools foundation this model is built on.</p>

<!-- Paired with the Persian version: potential/dynamic-production-rescheduling/dynamic-production-rescheduling.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
