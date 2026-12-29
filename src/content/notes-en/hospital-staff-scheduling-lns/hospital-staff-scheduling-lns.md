---
title: "Scheduling an Entire Hospital's Workforce at Scale with LNS"
description: "Why scheduling nurse shifts across an entire large hospital pushes a CP-SAT solver into a wall, and how Large Neighborhood Search (LNS) breaks through it."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./hospital-staff-scheduling-lns_mini.webp"
minimalImageAlt: "Minimal icon of an ICU shift schedule with part of the plan destroyed and rebuilt"
image: "./hospital-staff-scheduling-lns.webp"
imageAlt: "Four hospital wards with nurse shift schedules and a destroy-and-rebuild icon over part of the ICU schedule"
tags: ["Healthcare Optimization", "Large Neighborhood Search", "Nurse Scheduling", "CP-SAT", "OR-Tools"]
---

Any head nurse running a single small ward knows how to put together a weekly shift schedule. Now stretch that same problem across an entire hospital. Emergency, surgery, general wards, and the ICU each come with their own rules and staffing needs. Hundreds of nurses and a one-month planning horizon add up to thousands of shift-assignment decisions. A model that solved in seconds for one small ward can now run for hours and still not find a good answer. This is exactly where Large Neighborhood Search (LNS) enters the picture.

## Why This Matters

Large hospitals face workforce scheduling at real scale every single day. Large hospital networks, such as the NHS in the United Kingdom, schedule tens of thousands of nurses across hundreds of hospitals. e-Rostering software has been used in networks like this for years. As the planning horizon stretches from two weeks to a full month, and the scope grows from a single ward to an entire hospital, the number of decision variables grows fast. An exact model that tries to solve all of these variables at once often fails to return an answer in reasonable time. A nursing director can't wait hours for a solver; they need an acceptable schedule in minutes. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Optimization and Decision-Making with Python</a> course covers exactly this category of real-world scheduling problem.

## Problem Formulation and the LNS Idea

The base model is the familiar nurse scheduling problem. The binary variable $x_{n,d,s}$ equals one if nurse $n$ works shift $s$ on day $d$. The objective minimizes total coverage shortfall plus nurse dissatisfaction.

$$
\min \sum_{d,s} \text{Shortfall}_{d,s} + \lambda \sum_{n} \text{Unfairness}_n

$$

Coverage constraints, legally required rest periods, and caps on consecutive shifts all stay exactly as they were in the small-ward model. The real difference is scale: now $n$ ranges over hundreds of nurses, and $d$ ranges over thirty or thirty-one days. The LNS idea is simple: build an initial solution for the entire hospital, even a weak one. Then free up only a small slice — say, one specific ward over a window of a few days.

$$

x_{n,d,s} = x^{k}_{n,d,s} \quad \forall (n,d,s) \notin D

$$

Every other variable stays fixed at its value in the current solution $x^{k}$. The exact solver only re-solves over the freed-up subset $D$. If the new solution is better, it replaces the current one; otherwise, a different subset is chosen next. This cycle repeats, over and over, across different parts of the hospital. For a fuller introduction to this technique, see [Large Neighborhood Search](/en/notes/large-neighborhood-search-guide/).

![Part of one hospital ward's weekly schedule is freed up and rebuilt exactly with an exact solver](./hospital-staff-scheduling-lns-mid.webp)

## Implementation in Python

This approach can be implemented directly with [OR-Tools](https://developers.google.com/optimization) and its CP-SAT module. First, a complete model is built for the entire hospital. An initial solution is then obtained under a short time limit. On each iteration, the variables for one ward or one time window are freed, while everything else stays locked.

```python
from ortools.sat.python import cp_model

# Assume: model already built with variables x[nurse][day][shift] for the whole hospital
current = solve_with_time_limit(model, seconds=30)  # an initial solution, even a weak one
wards = ["emergency", "surgery", "general", "icu"]

for iteration in range(max_iterations):
    target_ward = random.choice(wards)
    free_vars = [v for v in all_vars if belongs_to(v, target_ward)]
    for v in all_vars:
        if v not in free_vars:
            model.Add(v == current[v])  # lock every other ward in place

    # continue: solve the single-ward subproblem, compare cost, and update the
    # current solution the same way
```

There's no need to buy an expensive commercial solver for this. The same loop runs fine with open-source solvers like [CBC](https://github.com/coin-or/Cbc), though CP-SAT typically performs faster on this kind of combinatorial problem.

## Room for Academic and Research Work

This is an active research area. Intelligently choosing which ward or time window to free up, rather than picking one at random, is an important research direction. An adaptive version of LNS could learn which ward most needs revisiting. Combining this approach with machine learning to predict how much each subproblem is likely to improve is another direction. Fairness across nurses over time, when the schedule is solved piecemeal like this, is also an interesting challenge for a thesis.

If you need [help with an optimization project](/en/services/) for your own hospital's workforce scheduling, this page is a good place to start.

Staff rosters and room schedules are usually built together in practice; the note on [operating room scheduling](/en/notes/operating-room-scheduling/) shows the room side of hospital operations scheduling.

## Frequently Asked Questions

<h3>Is LNS necessary for smaller hospitals too?</h3>
<p>Not necessarily. For a single small ward with a handful of nurses, a solver usually returns an exact answer directly. LNS earns its keep once the problem's scale grows from one ward to an entire hospital.</p>

<h3>What course covers this kind of healthcare scheduling problem?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Optimization and Decision-Making with Python</a> course teaches exactly this category of real-world scheduling problem.</p>

<h3>Can this model be implemented for our own hospital or healthcare network?</h3>
<p>Yes. To design a scheduling model tailored to your ward structure and work rules, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
