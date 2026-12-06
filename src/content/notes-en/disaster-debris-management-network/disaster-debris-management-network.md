---
title: "Disaster Debris Management: Where to Open Temporary Sites"
description: "A MILP model for siting temporary debris sites after an earthquake or flood and splitting debris between recycling and landfill, in Pyomo."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./disaster-debris-management-network_mini.webp"
minimalImageAlt: "Minimal icon of debris moving from a damaged area to a temporary site"
image: "./disaster-debris-management-network.webp"
imageAlt: "Disaster debris management network from damaged areas to recycling or final landfill"
tags: ["Humanitarian Logistics", "Disaster Management", "Facility Location", "Pyomo", "MILP"]
---

A few hours after a major earthquake, the city is full of blocked streets. Not because of traffic, but because of mountains of debris: collapsed walls, crushed concrete, scrap metal and household items piled on the asphalt. Before any relief or reconstruction, this debris has to be collected and moved. But collection is only half the problem. The other half is: where should all that debris go?

That question shapes this note. **Disaster debris management** is a classic problem in humanitarian logistics. We have to decide which temporary debris storage and reduction sites (TDSRS) to open, which site each damaged area sends its debris to, and finally how much of the debris is recycled and how much goes to an approved landfill.

## What Is the Real Challenge?

Right after a major earthquake or flood, estimating debris volume is hard. Municipal engineers have to estimate quickly how many tons each damaged area has produced. That debris should go first to a temporary site, not straight to the landfill. Why? Because the temporary site provides space for sorting: metal, concrete, wood and hazardous waste are separated. Part of the sorted debris is recyclable and has economic value; the rest is moved to an approved final disposal site.

This three-layer chain can be seen exactly as a facility location problem. The first layer is the damaged areas that generate debris. The second is the temporary storage and processing sites. The third is the final destinations: a recycling plant or an approved landfill. The main difference from the [classic facility location problem](/en/notes/facility-location-problem/) is urgency. Every day of delay in opening a temporary site costs money and pushes reconstruction back.

The problem is fundamentally different from everyday municipal waste management. The debris from one disaster can be dozens of times a city's normal daily waste, and ordinary processing facilities are not designed for that volume. That is why temporary sites and a dedicated decision model are needed.

## Why This Matters

Debris management after a major disaster can cost billions of dollars. After large hurricanes in the United States, debris volume sometimes exceeds a state's entire annual waste. Companies such as AshBritt Environmental, a long-standing prime contractor for post-hurricane debris removal in the US, face exactly this decision. Within days they must decide which plots of land become temporary sites. A wrong decision means longer truck routes, higher fuel costs and delays in reopening roads.

The decision is legally sensitive too. Construction debris sometimes contains hazardous materials such as asbestos, and environmental regulations usually route hazardous debris separately from ordinary debris. A good optimization model must include these legal and capacity limits. Otherwise the decision looks good on paper but cannot be carried out.

![Nodes and flow variables in the disaster debris management model](./disaster-debris-management-network-mid.webp)

## Mathematical Formulation

The problem can be written as a MILP. There are three sets of nodes: damaged areas $i$, candidate temporary sites $j$, and final destinations $k$ (recycling or landfill). We need to decide how much debris moves between each pair of nodes and which temporary sites open.

The variable $x_{ij}$ is the debris sent from area $i$ to temporary site $j$. The variable $z_{jk}$ is the debris sent from site $j$ to final destination $k$. The binary variable $y_j$ equals one if site $j$ is opened and zero otherwise.

The objective minimizes the sum of three costs: the fixed cost of opening each temporary site, the cost of hauling debris from damaged areas to temporary sites, and the cost of hauling from temporary sites to final destinations.

$$
\min \; \sum_{j} f_j y_j \;+\; \sum_{i,j} c^{1}_{ij}\, x_{ij} \;+\; \sum_{j,k} c^{2}_{jk}\, z_{jk}
$$

The first constraint ensures all debris from each area is shipped. The second keeps inflow and outflow balanced at each site, so debris does not pile up there. The third respects each temporary site's capacity and lets debris in only when $y_j=1$. The fourth limits the capacity of each final destination.

$$
\sum_{j} x_{ij} = d_i \qquad \forall i
$$

$$
\sum_{i} x_{ij} = \sum_{k} z_{jk} \qquad \forall j
$$

$$
\sum_{i} x_{ij} \le \text{Cap}_j \cdot y_j \qquad \forall j
$$

$$
\sum_{j} z_{jk} \le \text{Cap}_k \qquad \forall k
$$

$$
x_{ij},\, z_{jk} \ge 0, \qquad y_j \in \{0,1\}
$$

## A Small Numerical Example

To make the model concrete, consider two damaged areas: area 1 with 200 tons of debris and area 2 with 150 tons. There are two candidate temporary sites: site 1 with a capacity of 250 tons and site 2 with 150 tons. If site 1 is cheaper to open, the model may try to use it alone, but its 250 tons cannot absorb the combined 350 tons. The model therefore opens site 2 as well and splits the flows so that neither capacity is exceeded, for example sending all of area 1 and 50 tons of area 2 to site 1, and the remaining 100 tons to site 2.

## Research Potential

The problem offers many research directions. The first is uncertainty in debris volume estimates; initial estimates after a disaster are usually full of error. A two-stage stochastic model can consider several debris-volume scenarios at once. The second combines location with truck routing: instead of assuming a fixed hauling cost, the actual truck routes are optimized too. The third adds a time objective: the sooner a temporary site opens, the sooner roads reopen.

A fourth direction is fairness across areas. If only cost is minimized, one area may wait a long time for clearance. Adding a fairness constraint or objective can reduce that inequality. This could be the basis of a full paper or thesis in humanitarian logistics.

## Implementing It in Python

No expensive commercial solver is needed. The model can be written in [Pyomo](https://www.pyomo.org/) and solved with the free [HiGHS](https://highs.dev/) solver. For larger instances, the open-source [CBC](https://github.com/coin-or/Cbc) solver is also a good option. What matters is that small relief teams with no software budget can run the model too.

```python
from pyomo.environ import *

model = ConcreteModel()

# Sets (to be read from real data)
model.I = Set()   # Damaged areas
model.J = Set()   # Candidate temporary sites
model.K = Set()   # Final destinations (recycling / landfill)

# Key decision variables
model.x = Var(model.I, model.J, domain=NonNegativeReals)
model.z = Var(model.J, model.K, domain=NonNegativeReals)
model.y = Var(model.J, domain=Binary)

# Temporary site capacity (debris may enter only if the site is open)
def site_capacity_rule(model, j):
    return sum(model.x[i, j] for i in model.I) <= model.Cap[j] * model.y[j]
model.site_capacity = Constraint(model.J, rule=site_capacity_rule)

# Flow balance, final destination capacity and the objective follow the same pattern
```

Once the constraints and objective are complete, call the HiGHS solver and it returns the best combination of sites and debris flows. Before the debris can be hauled at all, though, the roads must be passable; the note on [debris clearance as arc routing](/en/notes/debris-clearance-arc-routing/) covers that step.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why should debris go to a temporary site first, rather than straight to the landfill?</h3>
<p>Because the temporary site makes it possible to separate recyclable debris from hazardous or worthless material. That separation lowers final disposal costs and protects the environment.</p>

<h3>Is this model only for earthquakes?</h3>
<p>No. The same structure works for floods, hurricanes and even ordinary urban construction debris. Only the volume and capacity parameters change, not the model structure. To learn this kind of modeling for routing problems too, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian).</p>

<h3>If we have real data for our city or organization, can you implement the model for us?</h3>
<p>Yes, that is exactly what <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is for. The model is tuned to your real data and you receive results you can act on.</p>
