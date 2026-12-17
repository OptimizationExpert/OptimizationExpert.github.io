---
title: "Shadow Prices and Dual Variables in Pyomo"
description: "Shadow prices reveal how much value one extra unit of a scarce resource creates; learn about dual variables and how to extract them in Pyomo."
pubDate: 2026-12-17
author: "Alireza Soroudi"
minimalImage: "./shadow-prices-dual-variables-pyomo_mini.webp"
minimalImageAlt: "Icon of a lambda symbol representing a dual variable"
image: "./shadow-prices-dual-variables-pyomo.webp"
imageAlt: "Diagram of the shadow prices of labor hours and raw material on a production line"
tags: ["Shadow Price", "Dual Variables", "Pyomo", "Linear Programming", "Sensitivity Analysis"]
---

When you solve an optimization problem, the final answer is not just one number. The solver also produces a hidden set of values alongside the optimal solution. These values are called "shadow prices," or "dual variables." A shadow price tells you how much profit changes when you add one more unit of capacity to a limited resource. This number comes straight out of the model itself, with no need to resolve the problem from scratch.

In this note, you'll learn what dual variables mean and how to extract them in [Pyomo](https://www.pyomo.org/). You'll also see how the primal and dual problems relate to each other, and how complementary slackness ties the two together.

## Why This Matters

Sensitivity analysis is one of the most useful outputs of any optimization model. Managers usually don't just want the optimal answer; they want to know which resource is actually the binding constraint. A shadow price answers exactly that question, in monetary terms, for the marginal value of each resource.

A company like Shell, planning refined-product output, has to decide where its next investment should go. If the shadow price on refining capacity is very high, expanding that capacity is more profitable than expanding storage capacity. Without dual variables, that decision would be a guess rather than a data-driven conclusion.

Shadow prices are also used to set internal transfer prices for resources shared between departments inside an organization. That is one reason duality has moved from a purely mathematical idea into a practical decision-making tool across many industries.

## Framing the Problem

Every linear program has an associated "dual" problem. The original problem is called the primal, and it is usually defined over decision variables such as production quantities. Every constraint in the primal problem has a corresponding dual variable in the dual problem.

The dual variable of a constraint is the rate of change of the optimal objective value with respect to a small change in that constraint's right-hand side. If the constraint represents labor hours, its dual variable tells you how much extra profit one more hour of labor would bring.

An important detail: a shadow price is nonzero only for constraints that are "binding," meaning they hold with equality at the optimum. If a resource is not fully used, its constraint is not binding, and its shadow price is zero, because one more unit of that resource adds no value. For a broader look at building models in Pyomo, see this [practical guide to Pyomo solvers](/en/notes/pyomo-solvers/).

## Mathematical Formulation

Consider the primal problem in this form:

$$
\max \; c^T x \quad \text{s.t.} \quad Ax \le b, \quad x \ge 0
$$

Its corresponding dual problem is written as:

$$
\min \; b^T y \quad \text{s.t.} \quad A^T y \ge c, \quad y \ge 0
$$

Here, the vector $y$ represents exactly the dual variables, or shadow prices. The strong duality theorem states that, at optimality, the primal objective value equals the dual objective value.

Complementary slackness makes the relationship between the two problems more precise:

$$
y_i \cdot (b_i - A_i x) = 0
$$

This says that if constraint $i$ is not binding, meaning it has positive slack, its dual variable must be zero. Conversely, if a dual variable is strictly positive, its constraint must be binding.

## A Numerical Example

A manufacturing plant produces two products, $x_1$ and $x_2$. The profit per unit is 40 for the first product and 30 for the second. Production faces two constraints: workers' labor hours and raw material usage.

$$
\max \; 40x_1 + 30x_2
$$

$$
2x_1 + x_2 \le 100 \quad (\text{labor hours})
$$

$$
x_1 + x_2 \le 80 \quad (\text{raw material})
$$

The optimal solution is $x_1=20$ and $x_2=60$, giving an optimal profit of 2600. Both constraints are binding at this point, meaning all available labor hours and all raw material are fully used.

Solving the dual problem gives a shadow price of 10 for labor hours and 20 for raw material. This means one extra hour of labor adds about 10 units of profit. One extra unit of raw material adds about 20 units of profit. If the plant manager had to invest in only one of these two resources, raw material would carry the higher marginal value.

![The value scale: duality in optimization](./shadow-prices-dual-variables-pyomo-mid.webp)

## Academic and Research Potential

Duality in optimization is one of the richest research areas in operations research. Theses that study shadow-price behavior in stochastic or multi-stage problems still leave plenty of open ground.

One promising research direction is studying how stable shadow prices remain under small perturbations of the input data. Another is using shadow prices to design internal pricing mechanisms for multi-echelon supply chains. In nonlinear problems, the link between shadow prices and Lagrange multipliers in the KKT conditions is another fertile area for research.

## Implementing It in Python

One major advantage of open-source Python tools is that computing shadow prices needs no expensive commercial software. [Pyomo](https://www.pyomo.org/), together with free solvers such as [GLPK](https://www.gnu.org/software/glpk/), [CBC](https://github.com/coin-or/Cbc), or [HiGHS](https://highs.dev/), makes this fully possible.

To read dual variables in Pyomo, you need to attach a `Suffix` object with `IMPORT` direction to the model. The solver stores each constraint's dual value inside this suffix while solving. One important detail: this feature generally only works for continuous linear problems, not for mixed-integer programs.

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.x1 = pyo.Var(domain=pyo.NonNegativeReals)
model.x2 = pyo.Var(domain=pyo.NonNegativeReals)

model.labor = pyo.Constraint(expr=2 * model.x1 + model.x2 <= 100)
model.material = pyo.Constraint(expr=model.x1 + model.x2 <= 80)

model.obj = pyo.Objective(expr=40 * model.x1 + 30 * model.x2, sense=pyo.maximize)

# attach a dual Suffix with IMPORT direction to read shadow prices later
model.dual = pyo.Suffix(direction=pyo.Suffix.IMPORT)
```

The rest of the code, calling the solver and reading each constraint's dual value, follows the same pattern.

## Summary

Shadow prices and dual variables open a window into the optimization model that goes well beyond a single optimal number. They show which resource is the real bottleneck and exactly how much value adding capacity to each one would create. With Pyomo and a simple dual `Suffix`, this information is available to you at essentially no extra cost.

## Frequently Asked Questions

### Why is the shadow price zero for some constraints?

<p>When a constraint is not binding at the optimum, it means that resource was not fully used. By complementary slackness, the dual variable of such a constraint is always zero.</p>

### Does a shadow price still mean anything in integer problems?

<p>In mixed-integer programs, interpreting shadow prices is more complicated, and you usually need to work with the problem's linear relaxation instead. The course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Mathematical Modeling in Optimization</a> covers these foundations in depth, with hands-on examples.</p>

### How can I apply this analysis to my own plant's real data?

<p>If you want to apply shadow-price analysis to your actual business model, it's worth getting help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">the services page</a> for a dedicated consultation.</p>

<!-- Paired with the Persian version: potential/shadow-prices-dual-variables-pyomo/shadow-prices-dual-variables-pyomo.md (same slug, Persian draft). This English file lives in potential-en/ as a courtesy translation, not part of the site's publishing schema. -->
