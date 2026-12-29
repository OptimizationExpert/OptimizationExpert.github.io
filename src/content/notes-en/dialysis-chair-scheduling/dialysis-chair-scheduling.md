---
title: "Dialysis Chair Scheduling: Weekly Plans for Patients"
description: "How optimization can best schedule the chairs, machines, and nurses of a hemodialysis center for patients who need treatment three times a week."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./dialysis-chair-scheduling_mini.webp"
minimalImageAlt: "Simple icon of a dialysis chair and a weekly calendar with three sessions a week"
image: "./dialysis-chair-scheduling.webp"
imageAlt: "Layout of a hemodialysis center with several dialysis machines, nurses, and a weekly patient appointment calendar"
tags: ["Healthcare Optimization", "Dialysis Scheduling", "Constraint Programming", "OR-Tools", "CP-SAT"]
---

For someone whose kidneys no longer function, dialysis becomes a fixed weekly appointment: three visits to the dialysis center every week, each lasting three to four hours, each one tied to a specific machine and a specific nurse. Unlike a surgery, this isn't a one-time appointment — and that same recurring, week-after-week pattern is what sets dialysis center scheduling apart from most similar problems.

The center manager has to make three decisions for every patient at once. First, which three fixed, non-consecutive days of the week belong to them — a pattern like Monday-Wednesday-Friday or Tuesday-Thursday-Saturday. Second, which daily shift, morning or afternoon, suits them. Third, which machine they sit at. Crucially, all three of these decisions need to stay fixed for weeks to come — a dialysis patient can't have their chair and time slot change every week. Keeping the schedule stable matters a great deal, both psychologically and for coordinating the rest of their daily life.

This feature sets dialysis scheduling apart from operating room scheduling, or even chemotherapy chair scheduling. In those two problems, each patient has only one or a few separate sessions. In dialysis, though, one decision has to stay stable for dozens of weeks going forward. On top of that, every dialysis machine needs disinfection and water-preparation time between two consecutive patients, and a nurse-to-patient ratio has to be respected on every shift — typically one nurse responsible for four to six patients at a time.

### Why This Matters

Chronic kidney disease is on the rise worldwide, and the number of patients who need dialysis keeps growing every year. Building a new dialysis center is expensive — the machines, the water-treatment system, and the sterile space are all costly. For this reason, making the best possible use of existing capacity matters a great deal.

Companies such as Fresenius Medical Care in Germany or DaVita Kidney Care in the United States run thousands of dialysis centers around the world, and they face exactly this challenge: how do you cover the largest number of patients with the fewest machines and nurses, without increasing wait times? Even a few percentage points of improvement in machine utilization rate, at the scale of a large network of dialysis centers, adds up to significant financial savings. On the other hand, poor scheduling can mean a patient stuck on a waiting list, or forced to switch shifts. Both outcomes are distressing for a dialysis patient.

![Layout of a hemodialysis center with several machines, nurses, and a weekly patient appointment calendar](./dialysis-chair-scheduling-mid.webp)

### Mathematical Formulation

For the model, we denote the set of patients by $p = 1, \dots, P$. Allowed weekly patterns are denoted $g \in G$, where each pattern consists of three fixed days of the week. Daily shifts are indexed by $t = 1, \dots, T$, and dialysis machines by $k = 1, \dots, K$. The binary decision variable $x_{p,g,t,k}$ equals one if patient $p$ is assigned to pattern $g$, shift $t$, and machine $k$. This assignment stays fixed across the entire planning horizon.

Every patient must have exactly one combination of pattern, shift, and machine:

$$
\sum_{g,t,k} x_{p,g,t,k} = 1 \quad \forall p

$$

Each machine, on each day and each shift, can only be assigned to one patient. If $D_g$ is the set of days belonging to pattern $g$, this constraint is written as:

$$

\sum_{p} \sum_{g:\, d \in D_g} x_{p,g,t,k} \le 1 \quad \forall d, t, k

$$

The nurse-to-patient ratio also needs to be respected on every day and shift. If $R$ is the maximum number of patients per nurse and $N_{d,t}$ is the number of nurses on duty on day $d$, shift $t$, we have:

$$

\sum_{p} \sum_{g:\, d \in D_g} \sum_{k} x_{p,g,t,k} \le R \cdot N_{d,t} \quad \forall d, t

$$

The objective can maximize how well patients' shift preferences are satisfied. If $w_{p,t}$ is patient $p$'s preference weight for shift $t$, we have:

$$

\max \sum_{p,g,t,k} w_{p,t}\, x_{p,g,t,k}

$$

In practice, a penalty term for the number of active machines or nurse overtime is usually added to the objective too. Because of its recurring weekly structure, this problem is effectively a special case of the generalized assignment problem with periodic constraints.

### Room for Academic and Research Work

Dialysis center scheduling has received less research attention than operating room scheduling or nurse scheduling, but there's considerable room to grow in this area. One active research direction is modeling uncertainty in session duration — some patients experience a drop in blood pressure or other complications during treatment, which can extend the session beyond its usual length. Approaches like stochastic programming or robust optimization can factor this uncertainty into the schedule.

Another direction is coordination across several dialysis centers within a city or region. When one center's capacity fills up, a new patient has to be referred to another center, which increases their travel cost. Jointly modeling several centers as a single network is an interesting research topic. Combining in-center dialysis with home dialysis is another emerging direction — the two modes can complement each other and ease the pressure on center capacity. These topics can form a solid basis for a thesis or a paper, right at the intersection of operations research and healthcare service management.

### Implementation in Python

Fortunately, solving this problem doesn't require expensive commercial software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library, and its CP-SAT module in particular, is a very good fit. Constraints like "at most one patient per machine per shift" can be modeled directly with cumulative constraints. For a deeper look at these CP-SAT modeling patterns, see the [comprehensive guide to scheduling with CP-SAT](/en/notes/cpsat-scheduling-guide/) on this site.

The input data includes a patient list, each patient's shift preference, the number of available machines, and the number of nurses on duty each day. This data can be read from an Excel or CSV file with columns for patient ID, shift preference, and allowed weekly pattern. For centers that prefer a more linear view of the problem, combining [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) with open-source solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) also works well. The key point is that even a small, independent dialysis clinic can use these same free tools to build a practical scheduling system for itself, without the cost of commercial software.

To illustrate the implementation, here's the initial skeleton of the model in CP-SAT:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
x = {}
for p in patients:
    for g in patterns:
        for t in shifts:
            for k in stations:
                x[p, g, t, k] = model.NewBoolVar(f"x_{p}_{g}_{t}_{k}")

# Each patient gets exactly one combination of pattern, shift, and machine
for p in patients:
    model.Add(
        sum(x[p, g, t, k] for g in patterns for t in shifts for k in stations) == 1
    )

# The per-machine capacity constraint for each day and shift, the nurse-to-patient
# ratio constraint, and the preference-based objective are completed the same way,
# tailored to each center's actual data.
```

This is just the model's initial core, not a complete, ready-to-run implementation. Filling in the capacity constraints and the objective depends on each dialysis center's specific data and rules.

For a closely related hospital operations scheduling problem with rooms instead of chairs, see [operating room scheduling with CP-SAT](/en/notes/operating-room-scheduling/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

### Frequently Asked Questions

<h3>What's the difference between dialysis scheduling and chemotherapy chair scheduling?</h3>
<p>In chemotherapy, each patient usually has one or a few separate sessions, and the main constraint is drug preparation time. In dialysis, a patient needs to sit on a fixed pattern of day, shift, and machine three times a week, for months at a time. This long-term stability turns dialysis into a periodic version of the assignment problem.</p>

<h3>Where should I start to learn how to model this kind of healthcare optimization problem?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Optimization and Decision-Making with Python</a> course covers exactly this kind of problem through a project-based approach with OR-Tools. It's a good place to start for learning scheduling and resource allocation in a clinical setting.</p>

<h3>What if my dialysis center needs a dedicated scheduling system?</h3>
<p>Every dialysis center has its own constraints around machine count, nurse count, and patients' weekly patterns. Modeling these constraints precisely requires looking at your specific case. You can raise the details of your problem through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
