---
title: "Refugee Camp Location and Capacity Planning"
description: "A multi-period MILP for locating refugee camps and expanding their capacity during protracted crises, with the full formulation and a PuLP implementation."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./refugee-camp-location-planning_mini.webp"
minimalImageAlt: "Minimal icon of a refugee camp with tents and a route to crisis areas"
image: "./refugee-camp-location-planning.webp"
imageAlt: "Concept map of refugee camp location and allocation of displaced people from crisis areas to camps"
tags: ["Humanitarian Logistics", "Disaster Management", "Facility Location", "MILP", "PuLP"]
---

When a humanitarian crisis lasts more than a few weeks, a temporary tent is no longer enough. Displaced people may have to stay in one place for months or even years. That means the camp needs sustainable water, sanitation, education and healthcare. The core questions are: which location should we choose for the camp, with what capacity should we build it, and how should it grow over time? These are exactly the questions mathematical optimization is built for.

## Why This Differs From an Emergency Shelter

An emergency shelter usually opens for a few days or weeks. Its population is roughly known from the start and declines over time. A refugee camp is a different story. Its population starts small and grows over months and even years. Sometimes the camp must expand in several stages with gradual investment. A single fixed decision on day one is therefore not enough; planning has to span several consecutive periods.

That difference turns a simple [facility location problem](/en/notes/facility-location-problem/) into a multi-period problem with growth constraints. Locating emergency shelters before a disaster needs only a single-period decision. Here, in addition to the location, we must also decide how capacity grows over time.

## Model Components

The model needs a few sets and parameters. Let $I$ be the set of candidate camp locations, $J$ the set of origin areas of the displaced population, and $T$ the planning periods. Each candidate location has a physical capacity ceiling, because land and water resources are not unlimited.

The main parameters fall into four groups: the cost of moving each person from an origin to a camp, the fixed construction cost, the capacity expansion cost and the population demand of each origin. The decision variables fall into three groups: whether a camp is open, how much of each origin's population is allocated to each camp in each period, and how much capacity is added in each period.

## Mathematical Formulation

The objective minimizes the sum of transfer, construction and expansion costs:

$$
\min \sum_{i,j,t} c_{ij}\, x_{ijt} + \sum_{i,t} f_i\, y_{it} + \sum_{i,t} g_i\, e_{it}
$$

The first constraint ensures that each origin's demand is fully covered in every period:

$$
\sum_{i} x_{ijt} = d_{jt} \qquad \forall j, t
$$

The second respects each camp's current capacity:

$$
\sum_{j} x_{ijt} \le Cap_{it} \qquad \forall i, t
$$

Capacity in each period equals the previous period's capacity plus that period's expansion:

$$
Cap_{it} = Cap_{i,t-1} + e_{it}
$$

And since closing an active camp in the middle of a crisis is practically impossible, the following constraint keeps open camps open over time:

$$
y_{it} \ge y_{i,t-1}
$$

## Why This Matters

Displacement crises can last years, not weeks. The Syrian refugee crisis, for example, has continued for more than a decade. An organization such as the UN Refugee Agency (UNHCR) has to plan for the long term in such crises. Camps such as Zaatari in Jordan and Kutupalong in Bangladesh have grown from a few thousand to hundreds of thousands of people over several years.

A wrong choice of initial location makes later relocation extremely costly. Unlike moving a warehouse, moving hundreds of thousands of people is practically impossible. That is why the quality of the initial decision matters so much in this problem.

## Research Potential

The problem has a lot of research potential. Refugee arrival rates can be modeled as stochastic or robust instead of deterministic; in practice nobody knows exactly how many people tomorrow's crisis will displace. A second objective can also be added: fairness in the distance from each camp to the nearest health center or school.

Another research direction models the relationship between the host government and the relief organization as a two-level game, an idea similar to [bilevel optimization](/en/notes/bilevel-optimization-stackelberg/), with the government in place of an industrial leader.

## Implementing It in Python

A big advantage of this model is that it can be solved with entirely free, open-source Python tools; no expensive commercial solver is needed. [PuLP](https://coin-or.github.io/pulp/) builds the model as a mixed-integer program and solves it with open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/). For larger instances, HiGHS is usually faster than CBC.

The skeleton of the model in Python with PuLP looks like this:

```python
import pulp

model = pulp.LpProblem("Camp_Location_Planning", pulp.LpMinimize)

camps = ["A", "B", "C"]
origins = ["J1", "J2"]
periods = [1, 2, 3]

# Whether each camp is open in each period
y = pulp.LpVariable.dicts("open", (camps, periods), cat="Binary")

# Population allocated from each origin to each camp in each period
x = pulp.LpVariable.dicts("alloc", (camps, origins, periods), lowBound=0)

# Objective: minimize population transfer cost
model += pulp.lpSum(x[i][j][t] * 10 for i in camps for j in origins for t in periods)

# Fully cover each origin's demand in each period
for j in origins:
    for t in periods:
        model += pulp.lpSum(x[i][j][t] for i in camps) == 1000
```

Capacity, multi-stage expansion and construction cost constraints are added the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why not use an ordinary emergency shelter location model?</h3>
<p>Because that model is usually single-period and ignores population growth over time. A refugee camp model has to consider several time periods and gradual capacity expansion together.</p>

<h3>Can this model be run with data from a real crisis?</h3>
<p>Yes. Open data from humanitarian organizations can be used to estimate cost and demand parameters and run the model at real scale.</p>

<h3>Where should I start to build models like this myself?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good starting point. It teaches similar location and resource allocation problems from the ground up.</p>

<h3>What should I do to get a tailored implementation for my organization?</h3>
<p>To adapt this model to your organization's real data and constraints, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
