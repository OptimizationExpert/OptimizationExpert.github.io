---
title: "Fairness Constraints in Healthcare Staff Scheduling"
description: "Covering every shift is not enough: nurse and physician rosters need fairness constraints so night and weekend workload is shared equitably across staff."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./fairness-constraints-healthcare-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of a balanced scale with two equal pans for night shifts"
image: "./fairness-constraints-healthcare-scheduling.webp"
imageAlt: "A fairness scale for night shifts above, and five nurses with equal workload bars below"
tags: ["Health Care Optimization", "Nurse Scheduling", "Fairness in Scheduling", "CP-SAT", "OR-Tools", "Workforce Planning"]
relatedCourses: ["health-opt"]
relatedNotes: ["employee-shift-scheduling-cp-sat", "hospital-staff-scheduling-lns", "physician-on-call-scheduling"]
hubCluster: health
---

Scheduling nurses and physicians usually has one clear goal: cover every shift. A roster that only meets this goal can still be deeply unfair. One nurse might work most of the nights and weekends. Another might always draw the easier shifts. Over time, that imbalance builds burnout and resentment. Fairness constraints exist to close exactly this gap in scheduling models.

## Why This Problem Matters

Nurse shortages are among the most serious challenges facing health systems worldwide. When the available staff is also split unevenly, that crisis deepens further. Nurses who repeatedly draw night shifts suffer more chronic fatigue than their peers. That fatigue also raises the risk of clinical error. Nursing research has repeatedly linked uneven shift distribution to higher nurse turnover.

A health system such as the NHS in the United Kingdom schedules hundreds of thousands of nurses across its hospitals. For years, its workforce planning systems have tracked fairness metrics alongside shift coverage. The goal is not just filling the shift table. It is also keeping experienced staff within the organization. The [Health Care Optimization and Decision-Making with Python](/courses/health-opt/) course covers exactly this class of workforce scheduling decisions.

## Framing the Problem

A standard scheduling model carries several hard constraints. Each shift needs a specific nurse count. Each shift's skill mix must also be respected. A minimum rest period is required between two consecutive shifts. A roster meeting all of these is called feasible. Yet feasibility gives no guarantee at all about how workload is shared among staff.

This is exactly where fairness constraints enter. The core idea is simple: assign a difficulty weight to each shift type. A night shift usually carries a higher weight than a day shift. A weekend shift gets a weight somewhere between the two. Each nurse's workload is the weighted sum of their assigned shifts. A fairness constraint bounds the gap between the highest and lowest workload. This differs from the base model in [shift scheduling with CP-SAT](/en/notes/employee-shift-scheduling-cp-sat/), which targets only shift coverage.

## Mathematical Formulation

Let $i \in N$ denote the set of nurses, and $t \in T$ the set of shifts in the planning horizon. The decision variable $x_{i,t} \in \{0,1\}$ equals one if nurse $i$ works shift $t$. The parameter $w_t$ is shift $t$'s difficulty weight — for example, 2 for a night shift, 1.5 for a weekend shift, and 1 for a regular day shift.

Each nurse's weighted workload is defined as:

$$
L_i = \sum_{t \in T} w_t\, x_{i,t} \qquad \forall i \in N

$$

Two auxiliary variables, $z_{max}$ and $z_{min}$, track the highest and lowest workload across all nurses:

$$

z_{max} \geq L_i, \qquad z_{min} \leq L_i \qquad \forall i \in N

$$

The fairness constraint bounds the gap between these two by a management-chosen threshold $\Delta$:

$$

z_{max} - z_{min} \leq \Delta

$$

This constraint usually sits alongside the standard shift-coverage requirement:

$$

\sum_{i \in N} x_{i,t} = R_t \qquad \forall t \in T

$$

The objective function can take a few forms. One option directly minimizes $z_{max} - z_{min}$, shrinking the inequality as far as possible. A second option keeps cost or staff reassignment as the primary objective, with fairness held fixed at a bound $\Delta$. The choice between these two depends on hospital management policy.

![Comparing night-shift workload across five nurses, before and after a fairness constraint](./fairness-constraints-healthcare-scheduling-mid.webp)

## A Numerical Example

Consider a ward with five nurses over a two-week horizon. The total weighted workload the ward requires is 85 units. Without any fairness constraint, the solver only seeks feasibility and minimal staff reassignment. That produces the distribution below, where one nurse carries a far heavier load.

| Nurse | Workload without fairness | Workload with fairness ($\Delta \le 2$) |
|---|---|---|
| 1 | 24 | 18 |
| 2 | 20 | 17 |
| 3 | 18 | 17 |
| 4 | 14 | 17 |
| 5 | 9 | 16 |

Without the fairness constraint, the gap between the highest and lowest workload is 15 units. Nurse one works nearly three times as much as nurse five. Adding the $\Delta \le 2$ constraint spreads that same 85-unit total almost evenly across all five. Notably, the overall scheduling cost stays nearly unchanged. Only the distribution of workload shifts.

## Room for Academic Work

This problem carries considerable research potential. One active direction compares fairness metrics against each other. Range-bounding, the Jain fairness index, and the Rawlsian max-min criterion each behave quite differently. Another direction traces the trade-off frontier between total cost and the degree of inequality. That lets a hospital manager pick their own preferred point on that curve.

Dynamic fairness over rolling horizons is also an appealing area. It requires keeping memory of each nurse's past workload, not just the current horizon. Combining fairness constraints with individual nurse preferences, and extending the model to multi-department or multi-hospital scheduling, are both active research threads. Pairing this idea with [hospital-wide staff scheduling at scale via LNS](/en/notes/hospital-staff-scheduling-lns/) could turn into an applied paper of its own.

## Python Implementation

The good news is that this model runs entirely on free, open-source Python tools. No costly commercial solver is required. The CP-SAT module from [OR-Tools](https://developers.google.com/optimization) fits well here, since every decision variable is integer or binary, and max/min functions are simple to define within it.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
nurses = range(num_nurses)
shifts = range(num_shifts)

# Decision variable: does nurse i work shift t?
x = {(i, t): model.NewBoolVar(f"x_{i}_{t}") for i in nurses for t in shifts}

# Each nurse's weighted workload (night and weekend shifts carry more weight)
workload = [
    sum(shift_weight[t] * x[i, t] for t in shifts)
    for i in nurses
]

# Auxiliary variables for measuring fairness: the ward's highest and lowest workload
max_load = model.NewIntVar(0, horizon_weight, "max_load")
min_load = model.NewIntVar(0, horizon_weight, "min_load")
model.AddMaxEquality(max_load, workload)
model.AddMinEquality(min_load, workload)
```

The remaining shift-coverage constraints, the fairness bound $z_{max}-z_{min} \le \Delta$, and the final objective follow the same pattern. The model's input is typically a simple spreadsheet listing each shift's requirement and its difficulty weight.

## Conclusion

Covering every shift is a necessary condition for a good schedule, but it is not sufficient. Fairness constraints bring in the third, often-forgotten dimension of this problem. By adding a few variables and one simple constraint, workload distribution can be made far more balanced. That cost is usually far smaller than the real cost of nurse burnout and turnover.

## Frequently Asked Questions

<h3>Does adding a fairness constraint raise the total scheduling cost?</h3>
<p>Sometimes slightly, since the solver is no longer chasing only the cheapest feasible answer. In most real cases, though, the cost increase is quite small. The ward's total workload stays fixed; only its distribution across staff changes.</p>

<h3>Which fairness metric should be chosen: range-bounding or the Jain index?</h3>
<p>Range-bounding ($z_{max}-z_{min}$) is simpler and fits naturally into linear and CP-SAT models. The Jain index gives a fuller picture of dispersion but is harder to implement. The <a href="/courses/health-opt/" style="color:#2563EB; font-weight:bold;">Health Care Optimization and Decision-Making with Python</a> course covers both approaches with worked examples.</p>

<h3>Can this model be adapted for our own hospital or clinic?</h3>
<p>Yes. Each shift's difficulty weight and the desired fairness threshold differ across organizations. To fit the model precisely to your own data, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/fairness-constraints-healthcare-scheduling/fairness-constraints-healthcare-scheduling.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
