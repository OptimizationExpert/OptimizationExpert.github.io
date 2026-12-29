---
title: "Optional Interval Variables: Advanced CP-SAT Patterns"
description: "A practical guide to advanced optional interval variables in CP-SAT, for modeling alternative machines and outsourcing, with math and a worked example."
pubDate: 2026-12-12
author: "dr-soroudi"
minimalImage: "./cp-sat-optional-interval-variables-advanced_mini.webp"
minimalImageAlt: "Minimal icon of one solid time bar beside two dashed alternative bars"
image: "./cp-sat-optional-interval-variables-advanced.webp"
imageAlt: "A task that can run on machine one, machine two, or be outsourced"
tags: ["CP-SAT", "OR-Tools", "Scheduling", "Constraint Programming", "Production Optimization"]
relatedCourses: ["vrp-python"]
relatedNotes: ["job-shop-scheduling-cp-sat", "cp-sat-sequence-dependent-setup-times", "cpsat-scheduling-guide"]
hubCluster: techniques
---

In many real scheduling problems, a task doesn't always belong to one fixed machine. Often, a task can run on several different machines. Sometimes it can even be skipped entirely, or outsourced. Google's CP-SAT solver has a powerful tool for exactly this: the optional interval variable. This note shows how to use it for modeling alternative machines and optional tasks together.

## Why this matters

In real factories, flexibility in assigning work to machines is a serious competitive edge. A company like Bosch, across its automotive component lines, often runs several parallel machines at different speeds. A given task can run on any of them, but at a different time and cost. Sometimes it's even cheaper to send that task to an outside contractor instead. Modeling this flexibility correctly is the difference between an efficient production plan and a costly one.

If we write a separate schedule for each machine, the assignment decision gets lost in the process. An optional interval variable merges two decisions into one structure: where a task runs, and when it runs. That combination is exactly what makes it so valuable for advanced scheduling problems.

## Framing the problem

Suppose we have $n$ tasks, and each task $i$ can run on any machine in a set $M_i$. The processing time of task $i$ on machine $m$ is $p_{im}$, and this time differs across machines. On top of that, task $i$ can be fully outsourced at a cost of $c_i$.

For every pair (i, m), we define one optional interval. This interval is only present in the schedule if task i actually runs on machine m. Exactly one of these intervals, or the outsourcing option, must be active. On each machine, the intervals that are present must never overlap.

## Mathematical formulation

Binary variable $y_{im}$ equals one if task $i$ runs on machine $m$. Variable $y_{i0}$ represents outsourcing task $i$ instead. Exactly one of these variables must equal one:

$$
\sum_{m \in M_i} y_{im} + y_{i0} = 1 \qquad \forall i

$$

Each task's completion time follows from its start time and processing time:

$$

C_i \ge S_i + \sum_{m \in M_i} p_{im}\, y_{im} \qquad \forall i

$$

Avoiding overlap on a shared machine needs a pairwise ordering constraint. Binary variable $z_{ij}$ marks which task runs first:

$$

S_j \ge C_i - M\big(1 - z_{ij}\big) - M\big(2 - y_{im} - y_{jm}\big)

$$

In CP-SAT, none of this Big-M bookkeeping needs to be written by hand. The built-in NoOverlap constraint handles this logic directly, with no large constant M at all. The objective is usually a blend of makespan and total outsourcing cost:

$$

\min\; C_{\max} + \sum_i c_i\, y_{i0}

$$

## A numeric example

Consider three tasks, two candidate machines, and an outsourcing option. Processing times on machine 1 are 4, 3, and 5. On machine 2 they are 5, 2, and 3. Outsourcing costs for the three tasks are 20, 8, and 15 respectively.

If all three tasks stay in-house, here's the best split. Task one goes to machine 1, tasks two and three go to machine 2. Machine 1's load is 4, and machine 2's load is $2+3=5$. So Cmax equals 5, with zero outsourcing cost.

Now suppose machine 2 becomes unavailable. The solver must then choose between running task three on machine 1, or outsourcing it instead. Running it in-house pushes Cmax up to $4+5=9$. Outsourcing at a cost of 15 is often the better call, since it avoids that sharp jump in Cmax. This is exactly the kind of trade-off an optional interval variable is built to capture.

![A task with three alternative optional intervals across two machines and an outsourcing path](./cp-sat-optional-interval-variables-advanced-mid.webp)

## Academic and research potential

Combining machine assignment with scheduling is one of the most active research areas in the field. This problem is known in the literature as unrelated parallel machine scheduling. One promising direction adds periodic maintenance constraints on the machines themselves.

Another direction pairs outsourcing with a capacity limit on the outside contractor. In that setting, the number of tasks that can be outsourced is also bounded. A third direction extends the model to a multi-objective form: minimizing Cmax and total outsourcing cost at once. Each of these paths offers solid material for a master's or doctoral thesis.

## Implementing it in Python

The good news is that this whole model can be built with free, open-source tools. [OR-Tools](https://developers.google.com/optimization) and the CP-SAT solver support optional interval variables natively, with no commercial solver required. For the basics of CP-SAT scheduling, the note on [job shop scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/) is a useful starting point.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 20
durations = {(0, 1): 4, (0, 2): 5, (1, 1): 3, (1, 2): 2, (2, 1): 5, (2, 2): 3}
outsource_cost = [20, 8, 15]

intervals_per_machine = {1: [], 2: []}
for task in range(3):
    choices = []
    for machine in (1, 2):
        is_present = model.new_bool_var(f'y_{task}_{machine}')
        start = model.new_int_var(0, horizon, f's_{task}_{machine}')
        interval = model.new_optional_interval_var(
            start, durations[(task, machine)], start + durations[(task, machine)],
            is_present, f'iv_{task}_{machine}')
        intervals_per_machine[machine].append(interval)
        choices.append(is_present)
    # the outsourcing option and the exactly-one constraint follow the same pattern
```

The key point here: each machine needs only one NoOverlap constraint over its own optional intervals. The solver itself guarantees that absent intervals are simply ignored in that overlap check.

## Summary

The optional interval variable is one of CP-SAT's most powerful tools for combined assignment and scheduling problems. It merges the "where" decision and the "when" decision into a single structure. From alternative machines to outsourcing, all of it can be modeled with this one simple idea.

## FAQ

<h3>What's the difference between a regular and an optional interval variable in CP-SAT?</h3>
<p>A regular interval is always present in the schedule. An optional interval is only present when a boolean literal named is_present equals true. Otherwise, the solver simply ignores it in every overlap constraint.</p>

<h3>Can this approach scale beyond two machines?</h3>
<p>Yes. There's no limit on the number of machines. Each additional machine just needs one more optional interval per task and one new NoOverlap constraint.</p>

<h3>Where should I start to go deeper into CP-SAT modeling?</h3>
<p>The <a href="/courses/production-planning-scheduling/" style="color:#2563EB; font-weight:bold;">Production Planning and Scheduling with Python</a> course applies these same CP-SAT techniques to real scheduling and assignment problems.</p>

<h3>What if my problem also has other limited resources?</h3>
<p>In that case, combining optional intervals with a Cumulative constraint is the way to go, and it needs more careful design. For help analyzing your own data and building a model that fits it, you can request a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<!-- Paired with the Persian version: potential/cp-sat-optional-interval-variables-advanced/cp-sat-optional-interval-variables-advanced.md (same slug, English in potential-en/). This English file is a courtesy translation, not part of the site's publishing schema. -->
