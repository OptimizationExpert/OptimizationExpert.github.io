---
title: "Wildfire Suppression: Allocating Aircraft and Crews"
description: "Assigning helicopters, air tankers and ground crews across wildfire fronts with CP-SAT: the mathematical model, Python code and an example."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./wildfire-suppression-resource-allocation_mini.webp"
minimalImageAlt: "Minimal icon of a firefighting helicopter above a forest"
image: "./wildfire-suppression-resource-allocation.webp"
imageAlt: "Assigning helicopters and ground crews to different wildfire fronts"
tags: ["Humanitarian Logistics", "Disaster Management", "Wildfire", "Resource Allocation", "OR-Tools", "CP-SAT"]
---

Every dry season, dozens of wildfires flare up at once in different places. The fire command center has minutes to decide which helicopter, which air tanker and which ground crew goes to which fire front. A wrong decision is the difference between containing a small fire and a regional disaster. This is exactly the kind of problem mathematical optimization was built to solve.

In this note we translate the **wildfire suppression resource allocation** problem into the language of optimization, write its mathematical model and implement a simple version in Python.

In practice, this decision is still made by hand in many command centers. An experienced coordinator looks at the map and sends resources to fronts based on instinct and experience. That works at small scale. But when ten fire fronts and twenty resources are on the table at once, the number of possible combinations exceeds what a human mind can weigh. That is exactly where a mathematical model finds the best combination in seconds.

## Why This Matters

Wildfires are getting larger and more costly every year. Climate change, drought and the spread of cities to the edge of forests have all intensified the trend. Firefighting resources, meanwhile, are always limited. A company such as Bridger Aerospace, which provides a fleet of large water-scooping aircraft for wildfire response, faces exactly this challenge: which aircraft, to which fire, at what hour? The right decision can stop a fire's growth in its first hours, a phase known in the literature as **initial attack**.

Every hour of delay in dispatching resources can multiply the burned area. On the other hand, sending an expensive resource early to a small fire makes it unavailable for a larger one. That is the trade-off the optimization must resolve: not every resource for every fire, but the best possible combination for the whole region.

## Defining the Problem Precisely

Suppose several fire fronts are active at the same time within one time period. Each front has an intensity and needs a certain amount of suppression capacity to be contained. Several resource types are available: light helicopters, heavy air tankers and ground crews. Each resource departs from a specific base and has a different arrival time at each front. The goal is to assign resources to fronts so that both total damage and arrival time are minimized.

To make it concrete, consider a small example. Three fire fronts are active: a small one near a road, a medium one on a hillside and a large one near a village. Three resources are available: a light helicopter, a heavy air tanker and a ground crew. The light helicopter is enough for the small front, but the large front near the village needs the heavy air tanker. The ground crew can reach the hillside front and stop it from spreading. Choosing that combination is exactly the output of the optimization model.

The problem is dynamic in practice too. As each time period passes, some fronts are contained and new ones appear. The model below is the basic single-period version, the model that is re-solved and updated in every period.

## Mathematical Model

Let $F$ be the set of active fire fronts and $R$ the set of available resources. The decision variable $x_{rf}$ equals one if resource $r$ is assigned to front $f$, and zero otherwise.

$$
x_{rf} \in \{0,1\} \quad \forall r \in R,\ f \in F
$$

Let $c_r$ be the suppression capacity of each resource and $d_f$ the need of each front. $s_f$ is the severity or priority weight of front $f$, and $t_{rf}$ is the arrival time of resource $r$ at front $f$. The auxiliary variable $u_f$ measures the coverage shortfall at front $f$.

$$
\min \sum_{f \in F} s_f \cdot u_f \;+\; \sum_{r \in R}\sum_{f \in F} t_{rf} \cdot x_{rf}
$$

The coverage constraint ensures that the total capacity assigned to each front, plus its shortfall, is at least its real need.

$$
\sum_{r \in R} c_r \cdot x_{rf} + u_f \;\geq\; d_f \quad \forall f \in F
$$

Each resource can be sent to only one front in a time period.

$$
\sum_{f \in F} x_{rf} \;\leq\; 1 \quad \forall r \in R
$$

In practice, a time limit should also be added: a resource whose arrival time exceeds the acceptable limit should not be considered for that front. The simplest way to enforce this is to remove the corresponding variable from the model.

## Research Potential

The problem offers a rich platform for research. Its dynamic, multi-period version, in which the fire grows over time, is still an active research area. Uncertainty in wind speed and the direction of spread justifies stochastic or robust modeling. Coordination among several agencies, each with its own resources, is a distributed, multi-objective optimization problem in itself. Combining the model with machine learning to forecast fire growth is another research direction that has grown in recent years.

## Implementing It in Python

The important point is that this model can be solved entirely with free, open-source Python tools; no expensive commercial solver is needed. Google's [OR-Tools](https://developers.google.com/optimization/), especially its CP-SAT module, is very well suited to discrete allocation problems like this. The model's input is usually a simple Excel or CSV table of fire fronts and available resources.

The skeleton of the CP-SAT model looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

fires = ["F1", "F2", "F3"]
resources = ["Helicopter-A", "Tanker-B", "GroundCrew-C"]

# x[r, f] = 1 if resource r is dispatched to fire front f
x = {}
for r in resources:
    for f in fires:
        x[r, f] = model.NewBoolVar(f"x_{r}_{f}")

# Each resource is sent to at most one front in this time period
for r in resources:
    model.Add(sum(x[r, f] for f in fires) <= 1)

# Coverage, shortfall and the objective are added the same way
```

The problem is very similar to [search and rescue team routing](/en/notes/search-rescue-team-routing/) after an earthquake. The main difference is that a fire front, unlike an earthquake zone, keeps getting bigger over time. That difference turns wildfire allocation into a dynamic, repeated problem.

A full model usually has three more parts not shown in the skeleton above. First, computing each resource's arrival time from distance and flight or ground speed. Second, fuel and crew fatigue limits, which cap how long a resource can stay in the field. Third, periodic updates with fresh fire-growth data, typically every fifteen to thirty minutes. Each of these can be added to the base model separately.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model also apply to urban firefighting?</h3>
<p>The basic structure applies to any emergency resource allocation with limited capacity, including urban firefighting. The main difference is how arrival time and incident severity are computed.</p>

<h3>Why solve this problem with Python rather than Excel?</h3>
<p>Once there are more than a few fire fronts and resources, the number of possible combinations becomes huge. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) shows how to solve such problems with OR-Tools in seconds.</p>

<h3>What if my organization's constraints differ from this simple model?</h3>
<p>Every emergency organization has its own constraints, from crew rotations to helicopter fuel limits. For a tailored implementation of this model on your organization's real data, you can request <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
