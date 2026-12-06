---
title: "Post-Disaster Reconstruction Scheduling With Limited Crews"
description: "Scheduling reconstruction projects after a disaster with limited crews and budget: the RCPSP formulation and a CP-SAT implementation in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./post-disaster-reconstruction-scheduling_mini.webp"
minimalImageAlt: "Minimal illustration of a damaged house being rebuilt"
image: "./post-disaster-reconstruction-scheduling.webp"
imageAlt: "Reconstruction schedule for housing, a school and a clinic with two limited reconstruction crews"
tags: ["Humanitarian Logistics", "Disaster Management", "Project Scheduling", "CP-SAT", "OR-Tools"]
---

After every major earthquake or flood, dozens of reconstruction projects land on the table at once. Houses, schools, clinics and roads all have to be rebuilt. But construction crews, heavy equipment and budget are never enough. The core question is: with these limited resources, which project should start first? Which decision returns the affected community to normal fastest?

## Why This Problem Matters

Reconstruction delays have a direct human cost. A family waiting for its home to be rebuilt stays in temporary shelter for months. A school rebuilt late puts a whole school year at risk for the area's children. An organization such as [Habitat for Humanity](https://www.habitat.org), which rebuilds housing after disasters in many countries, faces exactly this challenge: dozens of construction sites at once, but always a limited number of skilled crews.

Manual decisions in these conditions usually go one of two ways. Either projects are prioritized by media attention, or by whatever came to the project manager's mind first. Mathematical modeling takes the decision out of guesswork and produces a transparent, defensible schedule, one that also reflects the community's real priorities, such as putting a clinic ahead of an office building.

This is a problem with a well-known name in the scientific literature: the **Resource-Constrained Project Scheduling Problem** (RCPSP). This note applies that structure to post-disaster reconstruction.

## Mathematical Formulation

Suppose there are $n$ reconstruction projects; each house, school or clinic is a separate project. Each project $i$ has a fixed duration of $d_i$ days and needs $r_i$ units of crew capacity on each day it runs. The total crew capacity available per day is $R$.

The main decision variable is the start time of each project:

$$
s_i \ge 0 \qquad \text{(start time of project } i\text{)}
$$

The end time follows directly from the start time and the duration:

$$
e_i = s_i + d_i
$$

Sometimes one project must finish before another begins. For example, an access road must be ready before materials can be delivered to a site. This precedence relation enters the model as:

$$
s_j \ge e_i \qquad \text{for every pair } (i,j) \text{ with precedence } i \prec j
$$

The main, hard constraint is the daily capacity of the reconstruction crews. On no day may the total demand of the active projects exceed the available capacity:

$$
\sum_{i:\, s_i \le t < e_i} r_i \le R \qquad \text{for every day } t
$$

The objective can be to minimize the finish time of the last project, the completion time of the whole area's reconstruction. Another option is to minimize the weighted sum of all project finish times, giving more critical projects such as clinics a larger weight:

$$
\min \; \sum_i w_i \, e_i
$$

These four relations form a complete RCPSP model for post-disaster reconstruction. As the number of projects and crews grows, the search space grows very quickly, and at that scale solving by hand becomes practically impossible.

## Research Potential

This is one of the richest research areas at the intersection of optimization and disaster management. The real duration of each reconstruction project is rarely certain; material supply delays or weather change it. That turns the problem into a stochastic or robust RCPSP. Several resource types can also be modeled at once, such as carpentry crews, electrical crews and material trucks, which moves the problem toward the multi-mode RCPSP.

Another direction is fairness in allocating reconstruction resources across areas. A good model maximizes the speed of rebuilding the whole region while making sure no neighborhood waits too long. Combining the model with locating material depots is another attractive topic. Scheduling crews that restore power infrastructure belongs to the same family, as discussed in the note on [power restoration crew scheduling](/en/notes/power-restoration-crew-scheduling/). Each of these directions could be a full thesis.

## Implementing It in Python

No expensive commercial software is needed. Google's open-source [OR-Tools](https://developers.google.com/optimization) library is built for exactly this kind of problem, and its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver is designed for resource-constrained scheduling.

The key concept in CP-SAT is the **interval variable**: each project is an interval with a start, a duration and an end. The daily crew capacity constraint is modeled directly with the built-in `AddCumulative` function. The note on [job shop scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/) explains these basic concepts in more detail.

The model skeleton in Python starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 40  # Planning horizon for reconstruction, in days

starts, ends, intervals, demands = {}, {}, [], []
for i, proj in enumerate(projects):
    starts[i] = model.NewIntVar(0, horizon, f"start_{i}")
    ends[i] = model.NewIntVar(0, horizon, f"end_{i}")
    iv = model.NewIntervalVar(starts[i], proj["duration"], ends[i], f"interval_{i}")
    intervals.append(iv)
    demands.append(proj["crew_demand"])

# Cumulative daily capacity of the reconstruction crews
model.AddCumulative(intervals, demands, crew_capacity)
```

Precedence constraints between projects and the weighted objective are added to the model the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Summary

Post-disaster reconstruction is a classic resource-constrained scheduling problem; the difference is that its human stakes are far higher than in an ordinary factory. Modeling the decision mathematically gives relief organizations a transparent, explainable schedule instead of intuition. That schedule can also be re-solved quickly when field conditions change, for example when a new crew arrives or an unexpected failure occurs.

## Frequently Asked Questions

<h3>Is this model only for large, national-scale disasters?</h3>
<p>No. The same mathematical structure works for a local fire with five projects and for a major earthquake with hundreds. Only the scale of the input data changes, not the structure of the model. To learn this kind of modeling from the ground up, the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good step.</p>

<h3>How is this different from ordinary project scheduling?</h3>
<p>The basic mathematical structure is the same. In post-disaster reconstruction, however, project durations are usually more uncertain and the pressure to start quickly is stronger. Weighting projects by human need is also something rarely seen in ordinary industrial project scheduling.</p>

<h3>What should I do to apply this model to my organization's real data?</h3>
<p>If you have real data on reconstruction projects, crew capacity and field priorities, the model can be tuned precisely to your situation. You can start with <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
