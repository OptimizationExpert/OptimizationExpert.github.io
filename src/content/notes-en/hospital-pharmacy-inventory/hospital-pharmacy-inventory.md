---
title: "Hospital Drug Inventory: Less Shortage and Waste Through Optimization"
description: "Managing hospital pharmacy inventory with drug criticality, a shared limited budget, and drug substitution — a multi-objective linear model solved with open-source Python tools."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./hospital-pharmacy-inventory_mini.webp"
minimalImageAlt: "Simple icon of a drug shelf with several medication bottles and an inventory-level chart"
image: "./hospital-pharmacy-inventory.webp"
imageAlt: "A hospital pharmacy with drug shelves, critical and non-critical medication bottles, and an inventory-ordering chart"
tags: ["Healthcare Optimization", "Drug Inventory Control", "Pharmaceutical Supply Chain", "Linear Programming", "OR-Tools"]
---

Picture the pharmacy manager of a large hospital. Hundreds of drug items are lined up on their desk. Some are critical, like a cardiac-resuscitation drug. Others are less essential, like a simple painkiller. The pharmacy's budget is limited, and not everything can be stocked.

If a critical drug runs short, a patient's life is put at risk. If a less important drug is over-ordered, budget is wasted and some drugs end up expiring too. This is the same familiar inventory-management trade-off, but with one added layer of complexity: not all drugs are equally important.

### Why Is This Different From an Ordinary Inventory Model?

Classical inventory-control models, like the economic order quantity model, treat all items the same way. That assumption doesn't hold in a hospital pharmacy. Pharmacists commonly use a classification called VED. The letter V stands for Vital drugs, E for Essential, and D for Desirable.

A shortage of a vital drug can threaten a patient's life. A shortage of a desirable drug only causes minor inconvenience. So the required confidence level differs by group. A second difference is that the pharmacy's budget is shared across hundreds of drug items — ordering more of one drug reduces the budget available for another.

A third point is the possibility of drug substitution. Sometimes, if a particular drug becomes unavailable, the pharmacist can substitute a clinically equivalent one. This flexibility isn't captured at all in classical inventory models. A model that accounts for all three of these features gives a far more realistic decision than a simple EOQ formula.

### Mathematical Formulation

Let $J$ be the set of drugs and $T$ the planning time horizon (say, a week). The subset $J_V \subset J$ denotes vital drugs. The variable $x_{j,t} \ge 0$ is the order quantity of drug $j$ in period $t$. The variable $I_{j,t} \ge 0$ is end-of-period inventory, and $z_{j,t} \ge 0$ is unmet demand (shortage).

The inventory balance with lead time $L_j$ is written as:

$$
I_{j,t} - z_{j,t} = I_{j,t-1} + x_{j,t-L_j} - d_{j,t} \qquad \forall j \in J,\ t \in T
$$

The objective function sums purchasing and holding cost together with a shortage penalty. The shortage penalty is far larger for vital drugs:

$$
\min \sum_{t \in T} \sum_{j \in J} \left( c_j x_{j,t} + h_j I_{j,t} \right) + \sum_{t \in T} \sum_{j \in J} p_j \, z_{j,t}
$$

The budget in each period is a constraint shared across all drugs:

$$
\sum_{j \in J} c_j \, x_{j,t} \le B_t \qquad \forall t \in T
$$

For vital drugs, the service level must be guaranteed — that is, shortage cannot exceed a small share of demand:

$$
z_{j,t} \le (1 - \alpha_V) \, d_{j,t} \qquad \forall j \in J_V,\ t \in T
$$

To model drug substitution, a variable $u_{j,k,t} \ge 0$ can be added, representing the quantity of drug $k$ substituted in place of drug $j$. This variable is only defined for drug pairs that are clinically equivalent. It then enters the right-hand side of drug $j$'s inventory balance as an additional source.

### Why This Matters in the Real World

Drug shortages are no longer a rare event. In recent years, many hospitals have faced periodic shortages of critical drugs — sometimes due to production problems, sometimes due to disruption in the global supply chain. The hospital pharmacy is usually the last line of defense against these shortages.

Large drug-distribution companies like Cardinal Health play an important role in this supply chain. Such companies collect consumption data from thousands of hospitals. They try to forecast likely shortage patterns earlier. But the final decision about inventory level for each drug still rests with the hospital pharmacy itself.

A formal optimization model takes this decision out of the realm of pharmacist intuition. Instead of the rule of thumb "always keep three months of inventory," the model distributes the budget across drugs in proportion to their clinical importance. That means simultaneously reducing both the risk of a critical drug shortage and the waste cost of slower-moving drugs.

![Hospital drug shelf broken down into vital, essential, and desirable drugs, with the inventory-ordering flow](./hospital-pharmacy-inventory-mid.webp)

### Research and Academic Capacity

This field has plenty of research opportunity. One common direction is modeling stochastic demand for critical drugs. Demand for these drugs is often low and irregular, and a normal-distribution assumption is usually inadequate — rare-event discrete distributions give better accuracy.

A second direction is robust optimization against supply-chain disruption. Drug lead times aren't always constant and sometimes suddenly stretch out. Models that consider several lead-time scenarios simultaneously provide a more stable decision. A third direction is extending the model to two tiers: the hospital's central pharmacy and each ward's automated medication cabinets.

A fourth direction focuses on the drug-substitution network. If this network is viewed as a graph, an interesting question arises: which drugs should always be kept in stock to provide the greatest substitution flexibility for the whole network? This question sits at the boundary of inventory optimization and graph theory.

### Implementation in Python

This model is a simple mixed-integer linear program and doesn't need an expensive commercial solver. The open-source [OR-Tools](https://developers.google.com/optimization) library, through its `pywraplp` interface, connects to several free solvers like [CBC](https://github.com/coin-or/Cbc) and [HiGHS](https://highs.dev/). For larger models with multiple hospital wards, [Pyomo](http://www.pyomo.org/) offers more flexibility in managing nested sets.

Input data is typically read from an Excel file: each drug's weekly demand, unit price, lead time, and VED category. The code below shows the model's basic skeleton with OR-Tools:

```python
from ortools.linear_solver import pywraplp

solver = pywraplp.Solver.CreateSolver("CBC")

drugs = ["epinephrine", "insulin", "paracetamol"]
vital = {"epinephrine", "insulin"}
periods = range(4)

x = {(j, t): solver.NumVar(0, solver.infinity(), f"x_{j}_{t}")
     for j in drugs for t in periods}
inv = {(j, t): solver.NumVar(0, solver.infinity(), f"I_{j}_{t}")
       for j in drugs for t in periods}
shortage = {(j, t): solver.NumVar(0, solver.infinity(), f"z_{j}_{t}")
            for j in drugs for t in periods}

# per-period budget constraint
budget = 50000
for t in periods:
    solver.Add(solver.Sum(cost[j] * x[j, t] for j in drugs) <= budget)
```

The remaining constraints — inventory balance, the service level for vital drugs, and the final objective function — are defined the same way. The note on [blood bank inventory management](/en/notes/blood-bank-inventory-management/) shows a similar example of a perishable-inventory problem in healthcare. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health-System Optimization and Decision-Making with Python</a> course covers this type of problem alongside nineteen other healthcare projects.

If the model fails to find a feasible solution, the usual cause is that the vital-drug service-level constraint has become incompatible with the budget ceiling. In that case, either the budget should be increased or the list of vital drugs reviewed with the clinical team.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is this model different from the blood-bank inventory model?</h3>
<p>The blood-bank model focuses on bag age and rapid expiry. This model focuses on a drug's clinical-importance classification, a budget shared across items, and the possibility of drug substitution.</p>

<h3>Does this model apply to smaller pharmacies too?</h3>
<p>Yes — even with just a few dozen drug items, the VED classification and the shared-budget constraint prove their practical value. The model's scale is easy to adjust.</p>

<h3>Where should we start to learn this type of healthcare optimization problem in a project-driven way?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health-System Optimization and Decision-Making with Python</a> course covers exactly twenty sub-topics of this kind with open-source tools.</p>

<h3>What should we do to implement this model on our own pharmacy's real data?</h3>
<p>The list of vital drugs, prices, and clinical-substitution rules differ from one hospital to another. Through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page, you can share your own data and clinical requirements.</p>
