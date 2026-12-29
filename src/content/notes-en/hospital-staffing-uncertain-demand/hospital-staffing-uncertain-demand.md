---
title: "Nurse Staffing Under Uncertain Patient Demand: A Model"
description: "How two-stage stochastic programming sets nurse staffing before tomorrow patient volume is known, balancing overtime cost against understaffing risk."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./hospital-staffing-uncertain-demand_mini.webp"
minimalImageAlt: "Minimal icon of a nurse with three branches for low, medium, and high patient demand"
image: "./hospital-staffing-uncertain-demand.webp"
imageAlt: "Hospital ward with today's nurse staffing decision and three scenarios for tomorrow's patient volume"
tags: ["Health Care Optimization", "Nurse Scheduling", "Stochastic Programming", "Uncertainty", "CP-SAT", "OR-Tools"]
relatedCourses: ["health-opt", "uncertainty-modeling"]
relatedNotes: ["employee-shift-scheduling-cp-sat", "hospital-staff-scheduling-lns", "icu-bed-admission-control"]
hubCluster: health
---

Every evening, the head nurse of a medical ward faces a hard call. Tomorrow's shift needs an exact nurse count, announced tonight. Yet nobody knows how many new patients will arrive tomorrow. Too few nurses, and the shift runs under pressure, with real risk to patient safety. Too many, and wages are wasted on idle capacity. This exact tension turns nurse staffing under uncertain demand into a genuine optimization problem.

## Why This Problem Matters

Large hospitals face sharp swings in patient volume every day. Emergency admissions change from day to day, even from shift to shift. Planning staff around average demand alone is a flawed decision. On high-demand days, the ward ends up short of nurses. On low-demand days, extra wage cost goes to waste.

A health system like Kaiser Permanente in the United States covers dozens of hospitals and millions of patients. For years, it has used demand-forecasting models to soften exactly this swing in workforce planning. The goal is not guessing tomorrow's exact patient count. The goal is a plan that performs well across several plausible scenarios. The [Health Care Optimization and Decision-Making with Python](/courses/health-opt/) course covers exactly this class of scheduling decisions under uncertainty.

## Framing the Problem

The root of this problem lies in a timing gap between two kinds of decisions. The nurse shift roster must be finalized and posted ahead of time, often a full day in advance. Yet the actual patient volume only becomes clear once the shift has already started. This timing gap is exactly the structure that operations research calls two-stage stochastic programming.

The first stage is a firm, nearly irreversible decision: the fixed nurse count hired and rostered for each shift. The second stage is a recourse decision, taken only after real demand is revealed — calling in overtime nurses or contracted agency staff. If even that recourse falls short, the ward runs understaffed. Such a gap carries both clinical risk and a cost in staff and patient dissatisfaction. A related problem under a certainty assumption appears in [shift scheduling with CP-SAT](/en/notes/employee-shift-scheduling-cp-sat/); the uncertainty here is the key difference.

## Mathematical Formulation

Let $s \in S$ denote the set of demand scenarios, each with probability $p_s$. Let $d \in D$ denote the set of shifts in the planning horizon. The parameter $r_{d,s}$ is the nurse count required for shift $d$ under scenario $s$, obtained from the forecast patient count times a standard nurse-to-patient ratio.

The variable $x_d$ is the first-stage decision: the fixed nurse count hired for shift $d$, set before the scenario is known. Variables $o_{d,s}$ and $u_{d,s}$ are second-stage decisions — overtime or agency nurses called in, and any remaining shortfall, for shift $d$ under scenario $s$.

The objective minimizes the sum of the first-stage cost and the expected second-stage cost:

$$
\min \sum_{d \in D} c_x\, x_d + \sum_{s \in S} p_s \sum_{d \in D} \left( c_o\, o_{d,s} + c_u\, u_{d,s} \right)

$$

The main constraint guarantees that each scenario's real need is covered:

$$

x_d + o_{d,s} + u_{d,s} \geq r_{d,s} \qquad \forall d \in D,\ s \in S

$$

Overtime or agency capacity is usually limited as well:

$$

o_{d,s} \leq O^{max}_{d} \qquad \forall d \in D,\ s \in S

$$

All variables are nonnegative integers: $x_d, o_{d,s}, u_{d,s} \in \mathbb{Z}_{\geq 0}$. The coefficient $c_u$ is normally set far above $c_o$. Shortfall carries patient-safety risk, not just a financial cost.

![Two-stage decision structure: today fixes the nurse count, tomorrow's scenario reveals demand and triggers recourse](./hospital-staffing-uncertain-demand-mid.webp)

## A Numerical Example

Consider a medical ward facing three demand scenarios for one shift: low, medium, and high. Their probabilities are 0.3, 0.5, and 0.2. Based on the nurse-to-patient ratio, the required nurse counts are 4, 5, and 7. A regular nurse shift costs 2 cost units. An overtime or agency nurse shift costs 4.5 units, and each unit of shortfall is penalized at 10 units. Agency capacity is capped at two nurses per shift.

| Fixed nurse count $x_d$ | Expected cost (units) |
|---|---|
| 4 | 14.05 |
| 5 | 11.80 |
| 6 | 12.90 |
| 7 | 14.00 |

The result is telling. The solver picks 5 nurses as the optimal first-stage answer — neither the simple scenario average nor the worst case. Under the high-demand scenario, two extra agency nurses are called in, and the ward never faces a real shortfall. This is the exact balance an experienced scheduler hunts for by trial and intuition. The mathematical model finds that same balance precisely and repeatably.

## Room for Academic Work

This problem offers rich research ground. One direction replaces the expected-value objective with risk-averse measures such as CVaR. That version controls not just average cost, but the tail of the worst scenarios too. Another direction is robust optimization, useful when even the scenario probabilities are not reliably known.

Extending the model to a rolling, multi-stage horizon is a further path. Combining it with fairness constraints across nurses, and generating scenarios from real hospital admission data via bootstrapping, are both active research threads. Pairing this model with [hospital-wide staff scheduling at scale via LNS](/en/notes/hospital-staff-scheduling-lns/) could make a paper of its own. That pairing matters most when both scale and demand uncertainty are large.

## Python Implementation

The good news: this model runs entirely on free, open-source Python tools, with no costly commercial solver required. The CP-SAT module from [OR-Tools](https://developers.google.com/optimization) fits well here, since every variable is integer and problem scale stays small to moderate.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
shifts = range(n_shifts)
scenarios = range(n_scenarios)

# First-stage variable: fixed nurse count per shift, set before the scenario is known
x = [model.NewIntVar(0, max_nurses, f"x_{d}") for d in shifts]

# Second-stage variables: overtime/agency nurses and shortfall, per scenario
o = {(d, s): model.NewIntVar(0, overtime_cap, f"o_{d}_{s}")
     for d in shifts for s in scenarios}
u = {(d, s): model.NewIntVar(0, max_nurses, f"u_{d}_{s}")
     for d in shifts for s in scenarios}

for d in shifts:
    for s in scenarios:
        model.Add(x[d] + o[(d, s)] + u[(d, s)] >= requirement[d][s])
```

The remaining agency-capacity constraints, and the objective weighted by scenario probability, follow the same pattern. The model's input is typically a simple spreadsheet listing demand scenarios, their probabilities, and the cost parameters.

## Conclusion

Nurse staffing under uncertain demand is not a single-number problem. Neither the average demand nor the worst case gives the right answer. A two-stage stochastic model correctly separates the two kinds of decisions. A firm commitment is made today, and a set of recourse decisions follows tomorrow, each tied to a specific scenario. The result is a plan with reasonable cost that still keeps understaffing risk under control.

## Frequently Asked Questions

<h3>Why not just staff nurses based on average patient demand?</h3>
<p>Because the cost of a shortfall and the cost of extra staff are not symmetric. A simple average ignores that asymmetry, and it usually leaves the ward short in high-demand scenarios. The two-stage model builds that asymmetry directly into the objective function.</p>

<h3>Where do the demand scenarios come from?</h3>
<p>The most common source is a hospital's historical admission data. A handful of seasonal and daily patterns are condensed into a few representative scenarios, each with a probability. The <a href="/courses/health-opt/" style="color:#2563EB; font-weight:bold;">Health Care Optimization and Decision-Making with Python</a> course also covers building these scenarios.</p>

<h3>Can this model be adapted for our own hospital or network?</h3>
<p>Yes. Cost parameters, agency capacity, and nurse-to-patient ratios differ across hospitals. To fit the model precisely to your own data, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/hospital-staffing-uncertain-demand/hospital-staffing-uncertain-demand.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
