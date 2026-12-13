---
title: "Sorting Disaster Relief Donations: Which Box Goes First?"
description: "When a relief warehouse is flooded with public donations, a simple CP-SAT model makes sure medicine and food reach people before surplus clothing does."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./disaster-relief-donation-sorting_mini.webp"
minimalImageAlt: "Minimal icon of sorting donation boxes and dispatching critical items"
image: "./disaster-relief-donation-sorting.webp"
imageAlt: "Donation sorting station dispatching critical items urgently to a disaster area"
tags: ["Humanitarian Logistics", "Disaster Management", "OR-Tools", "CP-SAT", "Python"]
---

After every major earthquake or flood, a second flood follows: a flood of public donations. Boxes of clothing, canned food, blankets and medicine pour into relief warehouses from across the country. Instead of helping, that volume sometimes becomes a problem of its own. Which box do we open first? Which do we send to the disaster area sooner? This note turns that everyday decision into a precise optimization model.

## What Is the Real Problem?

In many large disasters, the volume of public donations exceeds the capacity of relief warehouses. Some donations are truly critical, such as medicine, water and ready-to-eat food. Others, sent with the same good intentions, have lower priority, such as unsuitable clothing or extra toys. The trouble is that all these boxes arrive together, often without accurate labels.

Staff to open, inspect and categorize each box are always limited. If sorting is not managed well, the very medicine needed to save lives can wait in the warehouse queue for days. For a related problem in humanitarian logistics, see the note on [disaster debris management networks](/en/notes/disaster-debris-management-network/).

## Why This Matters

Sorting speed directly affects human lives. A delay of several days in delivering medicine or water cannot be undone in a crisis. At the same time, volunteers and warehouse space are always limited; not every box can be opened and inspected at once.

Logistics companies such as DHL face exactly this challenge in temporary airport warehouses as part of their disaster response programs. The central question is how to identify and dispatch critical items faster among a mass of incoming goods. A simple optimization model makes that daily decision systematic, replacing on-the-spot intuition with a transparent prioritization rule for the sorting stations.

![Flow of donated goods from intake through limited sorting capacity to two outputs](./disaster-relief-donation-sorting-mid.webp)

## Mathematical Formulation

We build a multi-product, multi-period optimization model. The core idea is simple: in each time period, each sorting station focuses on one category of donations. This avoids mixing items and contaminating batches during inspection.

The set $T$ is the time periods, $C$ the donation categories (such as medicine, food and clothing) and $S$ the sorting stations. The parameter $a_{c,t}$ is the incoming volume of category $c$ in period $t$, $\mu_s$ is the capacity of each station per period, and $w_c$ is the urgency weight of each category. The binary parameter $\delta_{s,c}$ indicates whether station $s$ is qualified for category $c$; for example, only trained volunteers may open boxes of medicine.

There are three decision variables. $x_{c,s,t}\ge 0$ is the amount of category $c$ sorted at station $s$ in period $t$. The binary $z_{s,c,t}$ equals one if station $s$ is assigned to category $c$ in period $t$. $b_{c,t}\ge 0$ is the unsorted backlog of category $c$ at the end of period $t$.

The objective minimizes the total weighted backlog; the more critical a category, the heavier the penalty for leaving it in the queue:

$$
\min \sum_{c \in C}\sum_{t \in T} w_c \, b_{c,t}

$$

The backlog of each category follows from an inflow–outflow balance:

$$

b_{c,t} = b_{c,t-1} + a_{c,t} - \sum_{s \in S} x_{c,s,t} \qquad \forall c \in C,\ t \in T

$$

A station's capacity is available only when it is assigned to that category:

$$

x_{c,s,t} \le \mu_s \, z_{s,c,t} \qquad \forall c \in C,\ s \in S,\ t \in T

$$

Each station takes at most one category per period and only works within its qualifications:

$$

\sum_{c \in C} z_{s,c,t} \le 1 \qquad \forall s \in S,\ t \in T \qquad\qquad z_{s,c,t} \le \delta_{s,c} \qquad \forall s,c,t

$$

## Research Potential

The problem opens several clear research directions. First, donation inflow is not deterministic in reality; volume and mix fluctuate from hour to hour. A stochastic or robust formulation can model that uncertainty better.

Second, there is a tension between efficiency and fairness. Should we pick only the fastest path for critical items, or make sure no region is ignored entirely? A bi-objective model can weigh both criteria at once.

Third, the sorting model can be connected to the next stage, distribution and outbound routing. Combining the two in one integrated model is an attractive direction for a thesis or paper. Finally, comparing CP-SAT with a classic MILP formulation on real data from a relief organization would make a good empirical study.

## Implementing It in Python

No expensive software is needed to solve this model; free, open-source Python tools handle it well. Because the model has binary assignment variables and integer backlogs, [OR-Tools](https://developers.google.com/optimization) and specifically its CP-SAT solver is a natural choice.

Below is the skeleton of the model: creating it, defining the station-to-category assignment variables, and the one-category-per-period constraint for each station.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
categories = ["medicine_food", "clothing", "other"]
stations = range(n_stations)
periods = range(horizon)

# z[s, c, t] = 1 if station s is assigned to category c in period t
z = {}
for s in stations:
    for c in categories:
        for t in periods:
            z[s, c, t] = model.NewBoolVar(f"z_{s}_{c}_{t}")

# Each station takes at most one category per period
for s in stations:
    for t in periods:
        model.Add(sum(z[s, c, t] for c in categories) <= 1)
```

The capacity constraints, the backlog balance and the objective are added the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for earthquakes and major disasters?</h3>
<p>No. The same structure works for any situation with irregular inflow and limited inspection capacity, such as donation drives for refugees or an ordinary charity warehouse when donations suddenly spike.</p>

<h3>Why use CP-SAT instead of a simple linear model?</h3>
<p>Because the core decision is a discrete assignment: which station handles which category in which period. Combinatorial decisions like this are usually handled better by constraint programming solvers. To learn more about this family of routing and assignment problems, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian).</p>

<h3>Can this model be applied to our own relief organization's data?</h3>
<p>Yes, but every organization has its own constraints and priorities: the number of stations, volunteer qualifications and even regional distribution policies. To tailor the model to your real data, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is recommended.</p>
