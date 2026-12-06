---
title: "Parcel Locker Location: Capacitated Maximal Covering"
description: "A model for locating and allocating parcel lockers in e-commerce, formulated as a capacitated maximal covering MILP and implemented in Pyomo."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./parcel-locker-location-allocation_mini.webp"
minimalImageAlt: "Minimal icon of a parcel locker with several compartments and a parcel being delivered"
image: "./parcel-locker-location-allocation.webp"
imageAlt: "Concept map of several parcel lockers across a city and the customer zones they cover"
tags: ["Supply Chain", "Facility Location", "Logistics", "E-commerce", "Pyomo", "MILP"]
---

When you order from an online store, you have probably seen the "deliver to a locker" option. It looks convenient, but there is a real optimization problem behind it: where should lockers be installed, and which neighborhood's demand should go to which locker?

## Why Is Locker Location an Optimization Problem?

Home delivery is expensive for every logistics company. The driver has to stop at every address, wait for an answer and sometimes take the parcel back. Parcel lockers change the pattern: the driver visits a locker once and unloads dozens of parcels at the same time.

But the savings are only real if the lockers are in the right places. A locker installed too far from customers goes unused. A locker in the right place but with too little capacity fills up every day and disappoints customers. This is the same tension the general [facility location problem](/en/notes/facility-location-problem/) faces, which explains the shared foundation of this family of models.

The difference between a locker and a warehouse or factory is that the main goal is not minimizing transport cost. It is covering the largest number of customers within an acceptable walking radius, while respecting each locker's physical capacity. That brings the problem closer to the **maximal covering** family than to the classic cost-minimizing location problem.

## Why It Matters for E-commerce and Last-Mile Logistics

The **last mile** is the most expensive part of the delivery chain. By common industry estimates, sometimes more than half of a parcel's total shipping cost is spent on those last few kilometers. InPost in Poland built its core business around exactly this idea: instead of home delivery for every order, it installed thousands of automated lockers across cities. Amazon follows a similar path with its own locker network.

When the number of lockers reaches thousands, choosing sites by hand is no longer possible. Deciding where the next locker goes should not be guesswork; it should be based on real data on order density, walking distance and installation budget. That is where an optimization model comes in: instead of trial and error, the problem becomes a mathematical model and the solver finds the best combination of sites.

The problem is not only for large logistics companies. Retail chains adding a "deliver to a pickup point" option face exactly this kind of decision, and so do universities and residential complexes that want one shared locker for several buildings.

## Mathematical Formulation: Capacitated Maximal Covering

If you are new to the components of an optimization model, the note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a good starting point.

Let $J$ be the set of candidate locker sites and $I$ the set of customer demand zones. Zone $i$ has an approximate daily demand $d_i$ (parcels per day), and candidate site $j$ has a daily capacity $c_j$ (number of locker compartments). The parameter $a_{ij}$ equals 1 if the walking distance between zone $i$ and site $j$ is within the allowed radius (for example 400 meters), and 0 otherwise. The budget allows at most $p$ lockers.

We define two families of decision variables:

$$
y_j \in \{0,1\} \quad \text{(install a locker at site } j\text{?)}
$$

$$
x_{ij} \in \{0,1\} \quad \text{(assign zone } i \text{'s demand to locker } j\text{?)}
$$

The objective maximizes total demand covered:

$$
\max \; \sum_{i \in I} \sum_{j \in J} d_i \, x_{ij}
$$

The constraints are as follows. First, assignment is only allowed if the locker is open and the distance is within range:

$$
x_{ij} \le a_{ij} \, y_j \qquad \forall i \in I, \; j \in J
$$

Second, each zone is assigned to at most one locker (demand is not split):

$$
\sum_{j \in J} x_{ij} \le 1 \qquad \forall i \in I
$$

Third, the total demand assigned to each locker must not exceed its capacity:

$$
\sum_{i \in I} d_i \, x_{ij} \le c_j \, y_j \qquad \forall j \in J
$$

Fourth, the number of installed lockers must not exceed the budget $p$:

$$
\sum_{j \in J} y_j \le p
$$

This model is the capacitated version of the well-known **Maximum Covering Location Problem**. Its difference from the classic version is the third constraint, capacity, and that single constraint makes it a more realistic and harder MILP.

![Concept diagram of parcel lockers and customer zones within their coverage radius](./parcel-locker-location-allocation-mid.webp)

## A Simple Step-by-Step Example

Imagine a small town with five candidate locker sites: a metro station, a shopping center, a university, a neighborhood parking lot and a supermarket. Eight residential zones are spread around these sites, each with a daily demand between 10 and 30 parcels.

Suppose the budget allows only three lockers, each with a daily capacity of 40 parcels. Solving the model, the solver might pick the metro station, the shopping center and the supermarket as the best three sites, because the total demand of the zones near these three points gives the largest possible coverage within the capacity limits.

Interestingly, the university may not be chosen even though it has high demand on its own, because its surrounding zones overlap with those around the shopping center, and the shopping center alone gives better coverage. That kind of insight is exactly what a mathematical model offers the decision maker beyond human guesswork.

## Making the Simple Model More Realistic

The model above is a good starting point, but real companies add several more layers of complexity.

**Capacity that varies through the week.** Demand often multiplies around holidays, so a real model should consider several demand scenarios at once, not just a fixed average.

**Several parcel sizes.** Large and small parcels occupy different locker compartments, turning the capacity constraint from a single number into a multi-dimensional relation.

**Different fixed installation costs per site.** Installing a locker on municipal land is cheaper than in a shopping center's private parking lot. Adding those costs turns the problem into a combined cost-coverage model.

**Competition among the company's own lockers.** If two lockers open close together, they take customers from each other. More advanced models represent this demand overlap explicitly.

## Research Potential

For anyone looking for a thesis or paper topic, the problem offers rich research space. A stochastic version, where each zone's demand comes from a probability distribution rather than a fixed number, is a natural extension. A dynamic version is also attractive: deciding when and where to add new lockers gradually over several years.

Another direction combines locker location with vehicle routing, deciding at the same time where lockers go and which routes drivers take between them. A related combined decision appears in [omnichannel order fulfillment](/en/notes/omnichannel-order-fulfillment-allocation/). Comparing the model's behavior on real data from several cities with different population densities could also be the core of an independent applied paper.

## Implementing It in Python

No expensive software is needed to solve this model. It is a MILP with a fairly simple structure, and open-source solvers such as [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) easily handle instances with a few hundred candidate sites and a few thousand demand zones. The natural tool for this kind of model is [Pyomo](https://www.pyomo.org/), which expresses the model's algebraic structure (variables, objective and constraints) in code almost exactly as in the formulation above.

The model's input is usually read from an Excel or CSV file: one table for candidate sites and their capacity and one for demand zones, plus a distance table or function to compute $a_{ij}$. The model skeleton in Pyomo starts like this:

```python
from pyomo.environ import *

model = ConcreteModel()

model.J = Set()  # Candidate locker sites
model.I = Set()  # Demand zones

model.y = Var(model.J, within=Binary)
model.x = Var(model.I, model.J, within=Binary)

model.coverage = Objective(
    expr=sum(model.d[i] * model.x[i, j] for i in model.I for j in model.J),
    sense=maximize,
)

# Conditional assignment, capacity and budget constraints follow the same pattern.
```

After solving, the result is more than a list of selected sites. You can draw a map coloring each zone by the locker that covers it, and by varying the budget $p$ you can see how much each additional locker improves coverage. That sensitivity analysis is often what the project manager really needs, not just a final number.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why isn't this just a simple location problem?</h3>
<p>Because the main goal is not minimizing cost; it is maximizing demand coverage within a fixed radius under each locker's physical capacity. Those two constraints bring the problem close to the capacitated maximal covering family rather than classic cost-minimizing location.</p>

<h3>Can this model also be implemented with OR-Tools?</h3>
<p>Yes. Since all variables are binary, the same model can be written with the CP-SAT solver in OR-Tools. The choice between Pyomo and OR-Tools depends more on the development team's preferences and the project's other tools than on the problem itself.</p>

<h3>Where should I start learning this kind of model?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers location and allocation problems from this family through projects.</p>

<h3>If I have my company's real data, how can I implement this model?</h3>
<p>For a tailored implementation on your network's real data, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is faster than starting from scratch.</p>

## Summary

Locating parcel lockers is a real, everyday optimization problem in last-mile logistics, not an abstract exercise. This note showed why the problem is closer to capacitated maximal covering than to classic cost-minimizing location, wrote its full formulation with binary variables, walked through a simple example and showed how to implement it on real data with Pyomo and open-source solvers.
