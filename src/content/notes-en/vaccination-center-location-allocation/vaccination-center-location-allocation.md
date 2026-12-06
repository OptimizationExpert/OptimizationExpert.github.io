---
title: "Locating Temporary Vaccination Centers for Maximum Coverage"
description: "How an optimization model picks the best sites for temporary vaccination centers to cover the most people with the fewest centers, using CP-SAT in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./vaccination-center-location-allocation_mini.webp"
minimalImageAlt: "Icon of a vaccination center inside a population coverage radius"
image: "./vaccination-center-location-allocation.webp"
imageAlt: "Concept map of locating temporary vaccination centers with population coverage radii"
tags: ["Healthcare Optimization", "OR-Tools", "CP-SAT", "Facility Location", "Python"]
---

Suppose a pandemic has just begun and the city has to set up several temporary vaccination centers within days. The budget is limited, and so is staff, so you cannot open a center in every neighborhood. From a set of candidate sites, such as parking lots, sports halls and schools, you must pick exactly those that cover the largest population. That is the problem this note models and solves.

It is a practical version of the **Maximal Covering Location Problem** (MCLP) with one extra complication: each center has a limited daily capacity. So you cannot simply assign every population to its nearest center; the allocation of people to centers has to be optimized together with the choice of sites.

## What Is the Real Problem?

We split the city into several **demand zones**, each with a known population to vaccinate. On the other side, we have several candidate sites for temporary centers. Each candidate site only covers zones within a set radius, for example fifteen minutes' drive.

The decision has two parts. First, which candidate sites actually open? Second, which open center does each zone's population go to? The goal is to cover the largest possible population with a limited number of centers, without any center exceeding its daily capacity.

## Why This Matters

In public health crises, the speed and accuracy of location decisions directly affect a community's vaccination rate. A center in the wrong place means long queues in one spot and zero coverage in another. CVS Health, which set up hundreds of temporary vaccination sites in the United States, faced exactly this location and capacity allocation challenge.

The same logic applies to global health organizations. In polio or measles campaigns in underserved areas, mobile teams must guarantee maximum village coverage with the fewest stations. A precise optimization model makes that choice defensible and repeatable rather than intuitive.

Another important point is the link to **health equity**. If we only chase maximum total coverage, sparsely populated and deprived areas may be ignored. That is why more advanced versions of the model give extra weight to vulnerable zones so coverage is fairer.

## Research Potential

This is one of the most active research areas at the intersection of operations research and public health. The base version can be extended in more realistic directions. One is stochastic demand, uncertainty in how many people show up. Another is dynamic location over several periods. Queueing at each center can also be modeled instead of assuming fixed capacity.

Another angle combines location with routing mobile vaccination teams, which brings the problem close to vehicle routing; the note on [cold chain vaccine routing](/en/notes/cold-chain-vaccine-routing/) covers that side. Researchers interested in fairness in health resource allocation can also build equity measures directly into the objective or the constraints.

![Example of selected centers versus rejected candidate sites](./vaccination-center-location-allocation-mid.webp)

## Mathematical Formulation

Let $I$ be the set of demand zones and $J$ the set of candidate sites. The parameter $h_i$ is the population of zone $i$, and $a_{ij}$ equals one if zone $i$ is within the coverage radius of site $j$. The daily capacity of each candidate site is $cap_j$, and the maximum number of centers that can open is $p$.

There are two families of decision variables. $y_j$ equals one if center $j$ opens, and $x_{ij}$ equals one if zone $i$'s demand is assigned to center $j$.

$$
\max \sum_{i \in I} \sum_{j \in J} h_i \, a_{ij} \, x_{ij}
$$

$$
\text{s.t.} \quad \sum_{j \in J} x_{ij} \le 1 \qquad \forall i \in I
$$

$$
x_{ij} \le y_j \qquad \forall i \in I, j \in J
$$

$$
\sum_{i \in I} h_i \, x_{ij} \le cap_j \, y_j \qquad \forall j \in J
$$

$$
\sum_{j \in J} y_j \le p
$$

$$
x_{ij}, y_j \in \{0,1\}
$$

The objective maximizes total population covered. The first constraint says each zone is assigned to at most one center. The second forbids assignment to a closed center. The third respects each open center's daily capacity, and the fourth limits the number of centers that can open.

This is exactly the same logic as the [ambulance location MCLP](/en/notes/ambulance-location-mclp/); here, instead of emergency response time, what matters is the vaccination coverage radius and each center's daily capacity.

## Implementing It in Python

No expensive commercial software is needed. Open-source solvers such as Google's [OR-Tools](https://developers.google.com/optimization), especially the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) module, are very fast and free for binary covering problems like this.

Input data is usually a simple Excel or CSV file: one table with the coordinates and population of each demand zone, another with the coordinates and capacity of each candidate site. The distance between each zone and each candidate is computed from coordinates or a routing service.

The model skeleton in CP-SAT starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

# y[j] = 1 if candidate site j opens
y = {j: model.NewBoolVar(f"y_{j}") for j in candidate_sites}

# x[i, j] = 1 if zone i's demand is assigned to center j
x = {(i, j): model.NewBoolVar(f"x_{i}_{j}")
     for i in demand_zones for j in candidate_sites if coverage[i][j]}

# Each zone is assigned to at most one center
for i in demand_zones:
    model.Add(sum(x[i, j] for j in candidate_sites if (i, j) in x) <= 1)
```

The remaining constraints (assignment only to open centers, center capacity, maximum number of centers) and the objective are added the same way. For larger models with a few hundred demand zones, the same solver returns an optimal or near-optimal answer within seconds.

If you prefer to implement another version of the problem with Pyomo or PuLP, the model logic stays exactly the same; only the syntax for variables and constraints changes.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Summary

Locating temporary vaccination centers shows clearly how complex a seemingly simple decision can be. With a capacitated covering model, the best combination of sites and allocations can be found quantitatively instead of by guesswork. The same approach applies to locating emergency pharmacies, screening stations or any other temporary healthcare facility.

## Frequently Asked Questions

<h3>Is this model only for vaccination?</h3>
<p>No. The same capacitated covering structure can be used to locate temporary pharmacies, screening stations or even food aid distribution centers. You only need to redefine the population, coverage radius and capacity parameters for the new problem.</p>

<h3>How can fairness in population coverage be built into the model?</h3>
<p>A common way is to give the population of deprived zones a larger weight in the objective. Another is a minimum coverage percentage for each zone instead of focusing only on total coverage. These and similar topics are covered in more detail in the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian).</p>

<h3>What should I do to implement this model for my own city or organization?</h3>
<p>Every city's data is different: the number of zones, coverage radius and real center capacities. The model is best tuned and validated on that data. You can discuss your project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
