---
title: "Blood Inventory: Optimizing When the Product Has an Expiry Date"
description: "An introduction to managing perishable-goods inventory in blood banks and how to solve it with open-source Python tools, to simultaneously reduce shortage and waste."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./blood-inventory-management_mini.webp"
minimalImageAlt: "Simple icon of a blood bag and an inventory-level chart"
image: "./blood-inventory-management.webp"
imageAlt: "Conceptual diagram of blood-bag inventory broken down by age, the flow from donation to hospital consumption, and the portion discarded at the end of its shelf life"
tags: ["Healthcare Optimization", "Inventory Control", "Perishable Inventory", "Healthcare Supply Chain", "PuLP"]
---

A blood bank wrestles with a strange contradiction every single day. On one hand, it worries about running short of O-negative bags for an emergency surgery. On the other, it has to discard bags that have hit their thirty-five-day shelf-life ceiling. Unlike a retail store's stockroom, where unsold inventory there just creates extra cost, in a blood bank every discarded unit means a voluntary donation gone to waste. And any shortage not met in time can directly threaten a patient's life. This combination of human urgency, a hard physical shelf-life limit, and severe uncertainty in both donation and demand rates is what sets blood-inventory management apart entirely from classical inventory-control problems.

What makes this problem especially interesting is the "age" dimension of the product. A unit of blood donated today is identical in quantity and quality to one that's twenty days old — but how much time remains until it expires is completely different between the two. The usual hospital policy for consumption is first-in-first-out by age (FIFO issuing), to minimize waste. But sometimes, due to a specific patient's needs (such as tissue compatibility), fresher units are used instead. The perishable-inventory-management model is designed exactly for this purpose: coordinating ordering, holding, and consumption policy under these conditions.

## Mathematical Formulation

We denote the time horizon by periods $t \in T$ (say, a day). We denote the maximum shelf life of a unit of blood by $m$ periods (for example, 35 days for packed red blood cells). The variable $I_{a,t}$ denotes the inventory of units of age $a$ at the end of period $t$ — meaning $a$ periods have passed since donation, with $a \in \{0, 1, \dots, m-1\}$.

The variable $R_t$ is the amount of fresh blood received (donated or ordered from a blood-transfusion center) in period $t$. The variable $D_t$ denotes the hospital's demand in that same period. In practice, $D_t$ is usually a random variable, but in the deterministic version of the model it's treated as an input parameter. Assuming a FIFO consumption policy, we denote the amount consumed from each age group by $U_{a,t}$. The objective function minimizes the sum of three costs: inventory holding cost, shortage penalty, and the cost of discarding expired units:

$$
\min \; \sum_{t \in T} \left( h \sum_{a=0}^{m-1} I_{a,t} \; + \; p \cdot S_t \; + \; w \cdot W_t \right)
$$

where $h$ is the holding cost per unit per period. $p$ is the penalty per unit of shortage $S_t$, and $w$ is the cost per unit of waste $W_t$. The inventory-conservation relationship for each age group accounts for every unit of blood aging by one period from one period to the next. It's written as:

$$
I_{a,t} = I_{a-1,\,t-1} - U_{a-1,\,t} \qquad \forall a \geq 1, \; t \in T
$$

$$
I_{0,t} = R_t - U_{0,t}
$$

And units that have reached the maximum shelf life $m$ but weren't consumed are forcibly discarded:

$$
W_t = I_{m-1,\,t-1} - U_{m-1,\,t}
$$

The demand-coverage constraint ensures that total consumption across all age groups fully meets demand — or, where that isn't possible, explicitly records the shortfall:

$$
\sum_{a=0}^{m-1} U_{a,t} + S_t = D_t \qquad \forall t \in T
$$

Finally, the FIFO policy is enforced with a simple priority constraint: units from a lower age group shouldn't be consumed until the higher age group (closer to expiry) is exhausted. In practice, many real implementations treat $D_t$ as stochastic. These models are extended with two-stage stochastic programming or simulation-optimization, with the goal of keeping the ordering policy robust against the hospital's actual day-to-day demand fluctuation.

## Why This Matters

Blood-inventory management directly affects two vital health-system metrics: the blood-waste rate and the shortage rate at the moment of need. Every donated unit of blood is the result of a voluntary, non-purchasable decision. Yet, according to reports from blood-transfusion organizations in many countries, a significant share of this donated blood gets discarded — purely due to weak inventory policies and time-based expiry.

On the other hand, a sudden shortage of a particular blood group at a hospital is a real problem. It can lead to delays in emergency surgeries or patient transfers to another facility. Both of these outcomes are costly and risky. Optimizing this balance — smarter ordering and distribution between the central blood bank and its affiliated hospitals — is the solution to this problem. This approach can simultaneously reduce waste and raise blood availability at critical moments, all without needing to increase the number of donors.

Beyond blood, this same perishable-inventory modeling framework applies to many other healthcare goods as well. Examples include vaccines that require a cold chain, and biologic drugs with a short shelf life. Donor organs for transplant face an even stricter time constraint. For this reason, learning this class of models extends its value to many other sub-areas of healthcare supply chains as well. For a deeper look at the fundamentals of blood-bank inventory management, [this note](/en/notes/blood-bank-inventory-management/) is a good resource.

![Conceptual diagram of blood-bag flow from donation to hospital consumption, and the portion discarded as expired](./blood-inventory-management-mid.webp)

## Research and Academic Capacity

Perishable-goods inventory management in healthcare is a growing research area at the intersection of operations research and health management. Even so, there's a significant gap between the theoretical models published in papers and the real systems actually used in hospitals. Open research directions include stochastically modeling donation and demand rates using real historical data. Another direction is designing multi-echelon ordering policies between a central blood bank and several hospitals simultaneously (similar to classical multi-echelon inventory problems). Combining inventory decisions with distribution and transport decisions between centers is another important direction — sometimes called perishable inventory-routing.

Lately, another area has drawn researchers' attention too: using machine learning to more accurately forecast each blood group's daily demand, with that forecast then feeding the inventory optimization model. This approach is sometimes called "forecast-aware optimization." Students looking for a topic with direct human impact find this field appealing. Data for this area is available from blood-transfusion centers, and results can be published in both operations-research journals and health-management journals. For all these reasons, this is a very strong choice.

## Implementation in Python

The good news is that modeling and solving this kind of perishable-inventory problem doesn't require expensive commercial solvers — even at the scale of one hospital or several. For the linear formulation above (a simple integer linear program), the open-source [PuLP](https://coin-or.github.io/pulp/) library is entirely sufficient. It can be paired with the free [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solver. If we want to model the FIFO policy's logical constraints or discrete demand scenarios more precisely, Google's [OR-Tools](https://developers.google.com/optimization) CP-SAT module is a good option.

The example below solves a simplified version with three age groups (fresh, mid-life, near-expiry) over a five-day horizon using [PuLP](https://coin-or.github.io/pulp/):

```python
import pulp

days = range(5)
ages = [0, 1, 2]  # 0 = fresh, 2 = near-expiry (discarded after this)
demand = {0: 20, 1: 25, 2: 18, 3: 30, 4: 22}
supply = {0: 22, 1: 20, 2: 20, 3: 25, 4: 20}  # daily donation
h, p, w = 1, 15, 8  # holding cost, shortage penalty, waste cost

model = pulp.LpProblem("Blood_Inventory", pulp.LpMinimize)

I = pulp.LpVariable.dicts("inv", (ages, days), lowBound=0)
U = pulp.LpVariable.dicts("use", (ages, days), lowBound=0)
S = pulp.LpVariable.dicts("shortage", days, lowBound=0)
W = pulp.LpVariable.dicts("waste", days, lowBound=0)

# Objective: holding cost + shortage penalty + waste cost
model += (
    pulp.lpSum(h * I[a][t] for a in ages for t in days)
    + pulp.lpSum(p * S[t] for t in days)
    + pulp.lpSum(w * W[t] for t in days)
)

for t in days:
    # demand coverage from all age groups, plus possible shortage
    model += pulp.lpSum(U[a][t] for a in ages) + S[t] == demand[t]
    if t == 0:
        model += I[0][t] == supply[t] - U[0][t]
    else:
        model += I[0][t] == supply[t] - U[0][t]
        for a in ages[1:]:
            model += I[a][t] == I[a - 1][t - 1] - U[a - 1][t]
        model += W[t] == I[ages[-1]][t - 1] - U[ages[-1]][t] if t > 0 else 0

model.solve(pulp.PULP_CBC_CMD(msg=False))
for t in days:
    print(f"Day {t}: shortage={S[t].value()}, waste={W[t].value()}")
```

This simplified model shows the core of the problem: the solver must simultaneously decide how much to consume from each age group. The goal is to minimize both the waste of units nearing expiry and the shortage on high-demand days. In real implementations, each day's demand is usually entered as multiple scenarios rather than a single deterministic number. This makes the final ordering policy more robust against the hospital's actual demand fluctuation.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why can't the blood-inventory problem be solved with classical EOQ formulas?</h3>
<p>Classical inventory-control formulas like EOQ assume the good never spoils and can be held indefinitely. But blood has a defined shelf life, after which it must be discarded. So the model must explicitly track the "age" of each unit of inventory — exactly what perishable-inventory models account for.</p>

<h3>Which of the site's courses is closest to this type of inventory modeling?</h3>
<p>The perishable-inventory problem sits in the same family as inventory-control and supply-chain problems. For that reason, the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing and Optimization with Python</a> course gives the foundation needed to model this type of problem with open-source Python tools. For the demand- and donation-uncertainty part, the uncertainty-modeling course is a good complement too.</p>

<h3>Can this model be extended to a network of several hospitals and a central blood bank?</h3>
<p>Yes — this is exactly one of the active research directions in this area. Ordering and distribution decisions between the central blood bank and several hospitals are optimized simultaneously. The goal is to reduce waste across the whole network while making sure no hospital faces a shortage. If you want to implement such a model for your own organization's real conditions, we can help through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
