---
title: "The Knapsack Problem: Picking a Project Portfolio on a Fixed Budget"
description: "The multi-dimensional knapsack problem for picking the optimal project portfolio under budget and resource limits, with a mathematical formulation and an OR-Tools implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./knapsack-project-selection_mini.webp"
minimalImageAlt: "A backpack with project boxes and a budget tag"
image: "./knapsack-project-selection.webp"
imageAlt: "A backpack filling up with project boxes of different value and cost"
tags: ["Optimization", "Python", "OR-Tools", "CP-SAT", "Knapsack Problem", "Integer Programming"]
---

Every year, a company's investment committee faces a long list of proposed projects. The budget is limited, but the number of attractive projects isn't. Which projects should get approved to squeeze the most value out of the available budget? That's exactly the question the classic **Knapsack Problem** was designed to answer.

In its simplest form, the knapsack is a familiar story: you have a bag with a fixed weight capacity, and a set of items, each with its own weight and value. You need to pick a subset that maximizes total value without exceeding the weight limit. Just rename "weight" to "project cost" and "bag" to "annual budget," and the same problem applies to picking a project portfolio. The real-world twist is that budget usually isn't the only constraint — engineering headcount, project-management time, and the company's risk appetite are limited too. That's why the industrial version of this problem is called the **Multi-Dimensional Knapsack Problem**.

## Why This Matters

Choosing a project portfolio under a fixed budget shows up in nearly every industry. A product team has to decide which new features to build. A university has to choose among competing grant proposals. A company like Pfizer has dozens of drug-research projects in its pipeline, and each year has to decide which ones fit the R&D budget — the rest get shelved. This is a real, well-recognized challenge in innovation management, not just a classroom exercise.

The important point is that picking this portfolio by hand and intuition rarely produces the optimal result. Faced with dozens of options and several simultaneous constraints, the human mind struggles to find the best combination. A mathematical model, though, can pull the best possible portfolio out of millions of candidate combinations in a few seconds. That difference is exactly where this kind of modeling earns its real economic value.

## Mathematical Formulation

Suppose we have $n$ candidate projects. Project $i$ has a cost $c_i$ and expected value $v_i$. Total budget is $B$. The decision variable $x_i$ equals one if the project is selected, and zero otherwise. The base model is written as:

$$
\max \sum_{i=1}^{n} v_i x_i \quad \text{s.t.} \quad \sum_{i=1}^{n} c_i x_i \le B, \quad x_i \in \{0,1\}

$$

This is the one-dimensional knapsack. But in the real world we usually have more than one limited resource. Suppose we have $m$ types of resources — budget, engineering person-hours, and a risk ceiling, say. Project $i$ consumes $a_{ir}$ units of resource $r$. The multi-dimensional model generalizes to:

$$
\begin{aligned}
\max \sum_{i=1}^{n} v_i x_i\\
&\text{s.t.}\quad \sum_{i=1}^{n} a_{ir} x_i \le R_r \;\; \forall r \in \{1,\dots,m\}, \quad x_i \in \{0,1\}
\end{aligned}
$$

If projects have group dependencies, you can add further constraints. For example, project B only makes sense if project A is also selected. A simple logical constraint $x_b \le x_a$ captures exactly that dependency.

## Room for Academic and Research Work

The knapsack problem is one of the best-known NP-hard problems in computer science and operations research. The one-dimensional version solves in pseudo-polynomial time with dynamic programming. The multi-dimensional version is far harder, and for large scales needs a MILP or CP-SAT solver. That gap opens considerable research space.

Several active research directions exist in this area. One is the **Quadratic Knapsack**, which also accounts for synergy between pairs of projects. Another is the **stochastic knapsack**, where a project's true value stays unknown until it's finished. A bi-objective version also exists, which simultaneously maximizes value and minimizes portfolio risk; for this class of problem, the [epsilon-constraint method](/en/notes/epsilon-constraint-bi-objective/) is a standard tool for tracing out the Pareto frontier. For very large instances, combining knapsack formulations with large neighborhood search (LNS) has also been a focus of recent research in project-portfolio scheduling.

![A multi-resource knapsack model: budget, person-hours, and risk](./knapsack-project-selection-mid.webp)

## Implementation in Python

The good news is that you don't need expensive commercial software to solve this. Google's open-source [OR-Tools](https://developers.google.com/optimization) library, with its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, handles knapsack problems well, even at industrial scale. The model input is usually a simple Excel or CSV file — one row per project, with columns for cost, required person-hours, and expected value. That simple structure makes running the model entirely accessible for a finance team or a project-management office.

The CP-SAT modeling logic closely mirrors the math above. Define binary variables, then add the resource constraints. The initial model skeleton looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
n_projects = len(costs)

# one binary variable per project: selected or not
x = [model.NewBoolVar(f"x_{i}") for i in range(n_projects)]

# budget constraint: total cost of selected projects must not exceed the budget
model.Add(sum(costs[i] * x[i] for i in range(n_projects)) <= budget)
```

The remaining resource constraints (person-hours, risk) and the value-maximizing objective are defined the same way. If you haven't worked with combinatorial packing problems before, the note on [bin packing for truck loading](/en/notes/bin-packing-truck-loading/) is a good starting point for the CP-SAT modeling style.

## Frequently Asked Questions

<h3>What's the difference between simple and multi-dimensional knapsack?</h3>
<p>The simple version has just one limited resource, like budget. The multi-dimensional version has several resources limited at once, like budget and engineering person-hours. It's more realistic, but computationally heavier.</p>

<h3>Can project risk also be included in the model?</h3>
<p>Yes, by adding a second objective or a risk-ceiling constraint. A bi-objective model that maximizes value while minimizing portfolio risk is a common tool in investment-portfolio selection.</p>

<h3>Where do we start to apply this model to real company data?</h3>
<p>If project data (cost, person-hours, expected value) is ready, modeling and solving it usually takes no more than a few working days. For a custom implementation on your own company's data, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>

If you need [help with an optimization project](/en/services/) of your own, that's a good place to start.
