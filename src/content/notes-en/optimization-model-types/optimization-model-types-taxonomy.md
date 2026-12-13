---
title: "Optimization Model Types: From LP to MPEC, with Examples"
description: "A map of optimization model types from LP and NLP to MIQCP, complementarity and MPEC, with one example per type and which solvers handle each."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./optimization-model-types-taxonomy_mini.webp"
minimalImageAlt: "Shelves of boxes labeled with optimization model types such as LP, MIP, NLP and MPEC"
image: "./optimization-model-types-taxonomy.webp"
imageAlt: "Ladder of optimization model types from simple LP at the bottom to MPEC at the top"
tags: ["Optimization", "Mathematical Modeling", "Nonlinear Programming", "Mixed Integer Programming", "Modeling Techniques", "Pyomo"]
---

Anyone new to optimization quickly meets a pile of acronyms: LP, NLP, MIP, MINLP, MPEC. They look intimidating, but they all do the same job: they describe what shape a mathematical model has. That shape decides which solver can solve the model and how long it will take. This note gives a simple map of all these types, independent of any particular software.

All the examples use one running story. Two production lines, L1 and L2, must together supply an order of 100 units. Each example shows only the model formulation, not its numerical solution. The goal is to recognize the shape of the problem, not to solve it by hand.

One important point before we start: whether a model is linear does not depend on the objective alone. If the objective is linear but even one constraint is nonlinear, the whole model is nonlinear. The reverse also holds: if every constraint is linear but the objective is nonlinear, the model is still nonlinear. For a model to be linear, the objective and every single constraint must be linear.

## Why This Classification Matters

When a company like Caterpillar builds a supply chain optimization model, its first decision is not which solver to buy; it is recognizing the type of model. An engineer who misclassifies a model may hand a nonlinear problem to a linear solver and get a meaningless answer. Or the reverse: solve a simple linear problem with a heavy nonlinear solver and waste a lot of time. Identifying the model type correctly is the first step toward choosing the right tool. The note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) covers how to build the model in the first place.

## Continuous Models: From Linear to Nonsmooth

### Linear Programming (LP)

The simplest type. The objective and all constraints are linear, and the variables can take any real value. Example: the cost per unit on L1 and L2 is fixed, and each line has a known capacity limit.

$$
\begin{aligned}
\min \; 20\,P_1 + 28\,P_2\\
&\text{s.t.}\quad P_1+P_2=100,\; 0\le P_1\le 70,\; 0\le P_2\le 60
\end{aligned}
$$

### Quadratically Constrained Program (QCP)

The objective or constraints may contain convex quadratic terms. When these terms are written in a particular form, the model is also called a Second-Order Cone Program (SOCP). Example: a shared limit on the raw materials used by the two lines, defined as a quadratic function of output.

$$
\begin{aligned}
&P_1^2+P_2^2 \le 7500\\
&\text{(shared equipment capacity of the two lines)}
\end{aligned}
$$

### Nonlinear Program (NLP)

When the objective or constraints are nonlinear but smooth and differentiable, the model is an NLP. Example: the production cost is quadratic, because the marginal cost of each extra unit rises as output grows.

$$
\begin{aligned}
&
\min \; (10+0.1P_1+0.002P_1^2)\\
&+\,(15+0.08P_2+0.003P_2^2)

\end{aligned}
$$

### Discontinuous Nonlinear Program (DNLP)

Sometimes the objective has a kink where it is not differentiable. Example: once output passes a threshold, the line has to move to an overtime shift, and that shift change adds a small nonsmooth jump to the cost.

$$
\begin{aligned}
&
\min \; \big(10+0.1P_1+0.002P_1^2+\big|e\,\sin(f\,(P_1^{\min}-P_1))\big|\big)\\
&+\,\dots

\end{aligned}
$$

![Comparison of the cost curve shape in four continuous model types](./optimization-model-types-taxonomy-mid.webp)

## Discrete Models: When On/Off Decisions Enter

### Mixed Integer Program (MIP)

Once a binary variable is added for whether a production line is open or closed, the model is no longer just linear, because that decision is discrete. Example: L2 may only produce if it is open, and if it is open it must respect a minimum output.

$$

P_2 \le 60\,y,\quad P_2 \ge 20\,y,\quad y\in\{0,1\}

$$

This is the same pattern examined in more detail in the note on [only_enforce_if versus Big-M](/en/notes/cpsat-only-enforce-if-vs-big-m/). The same family also includes semi-continuous variables, and Special Ordered Set type 2 (SOS2) constraints, which are used for stepwise or piecewise-linear cost curves.

### MIQCP and MINLP

When a discrete decision is combined with a quadratic constraint or objective, the model gets a new name: Mixed Integer Quadratically Constrained Program, or MIQCP. When the same discrete decision is combined with an arbitrary nonlinear function, the model is a Mixed Integer Nonlinear Program, or MINLP. Example: the same open/closed line L2, but this time with a realistic quadratic cost function instead of a fixed cost.

$$
\begin{aligned}
\min \; y\,(15+0.08P_2+0.003P_2^2)\\
&\text{s.t.}\quad P_2\le 60y,\; y\in\{0,1\}
\end{aligned}
$$

This class is usually the hardest to solve at scale, because it is both discrete and nonlinear.

## Relaxed Models

Every model above also has a relaxed version: temporarily drop the integrality requirement or the domain restrictions on the variables. These versions have their own acronyms too; for example, the relaxed version of a MIP is called RMIP (Relaxed MIP). In the MIP example above, the relaxation lets $y$ take any value between zero and one instead of being binary.

$$

0\le y\le 1 \quad \text{instead of} \quad y\in\{0,1\}

$$

The relaxation gives a fast lower bound on the true optimum and is used heavily in sensitivity analysis and branch-and-bound.

## Systems and Equilibrium: When There Is Nothing to Optimize

### Constrained Nonlinear System (CNS)

Some problems have no objective at all; a set of equations and inequalities just has to hold at the same time. Example: supply and demand balance in a competitive market, with no one trying to minimize cost. Each producer supplies a quantity that depends on the market price.

$$

P_1+P_2=100,\quad P_1=40+0.5\lambda,\quad P_2=30+0.3\lambda

$$

### Mixed Complementarity Problem (MCP)

This model describes a complementarity relation between two quantities: either a constraint holds exactly, or its paired variable is zero. Example: if the market price is above L1's marginal cost, L1 produces up to its capacity; otherwise it produces nothing.

$$

0\le P_1 \perp \big(20-\lambda\big)\ge 0

$$

### Mathematical Program with Equilibrium Constraints (MPEC)

This model represents a player who is optimizing something of its own, where one of its constraints is itself a market equilibrium. Example: producer L1 wants to maximize its own profit, knowing that the market price comes from the supply-demand equilibrium above.

$$
\begin{aligned}
\max_{P_1} \; \lambda P_1 - 20P_1\\
&\text{s.t.}\quad \text{(market equilibrium from the MCP above)}
\end{aligned}
$$

This type of model is widely used to analyze competitive markets and pricing strategy between producers. For the closely related leader-follower structure, see [bilevel optimization and Stackelberg games](/en/notes/bilevel-optimization-stackelberg/).

## Which Solver Handles Which Type?

No solver covers all of these types. Each solver is built for one or a few model types, and its input format is usually compatible with modeling languages such as AMPL or GAMS. The table below lists some well-known solvers for each type. It is not exhaustive, just a good starting point.

| Model type | Common solvers |
| --- | --- |
| LP | CPLEX, Gurobi, [HiGHS](https://highs.dev/), COPT, FICO Xpress, MOSEK, Clp, SCIP |
| MIP | CPLEX, Gurobi, [CBC](https://github.com/coin-or/Cbc), HiGHS, FICO Xpress, COPT, SCIP, SYMPHONY |
| QCP and SOCP | CPLEX, Gurobi, COPT, FICO Xpress, MOSEK |
| NLP | Ipopt, CONOPT, Knitro, MINOS, SNOPT, LOQO |
| MIQCP and MINLP | BARON, Couenne, ANTIGONE, Bonmin, SHOT, SCIP, Knitro |
| CNS | CONOPT, PATHNLP |
| MCP | PATH, MILES, Knitro, Gurobi |
| MPEC | filterMPEC, NLPEC, Knitro, Gurobi |

There is no dedicated solver for DNLP. The model is usually either rewritten as a smooth NLP or handed to a global solver such as BARON or Couenne, which work around the nonsmoothness by partitioning the search space. Google's [CP-SAT](https://developers.google.com/optimization) solver is strong on discrete and combinatorial models but is not comfortable with continuous nonlinear variables. Many of these solvers are commercial, but [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc), SCIP, Ipopt, Couenne and Bonmin are open source and free. The note on [three practical ways to use solvers in Pyomo](/en/notes/pyomo-solvers/) explains this choice in more detail.

## Research Potential

A common research path is converting a hard model such as an MPEC into a simpler one such as a MIP, by linearizing its optimality conditions. This is usually done with the Karush-Kuhn-Tucker (KKT) conditions and complementarity conditions. Another angle is comparing the quality of relaxation bounds across different formulations of the same problem, a point the note on [only_enforce_if versus Big-M](/en/notes/cpsat-only-enforce-if-vs-big-m/) also touches on.

## Implementing It in Python

You do not need paid tools to get started. The [Pyomo](https://www.pyomo.org/) library can solve these LP and NLP models with free solvers such as HiGHS and Ipopt; the [Pyomo optimization guide](/en/notes/pyomo-optimization-guide/) walks through the basics.

```python
from pyomo.environ import *

model = ConcreteModel()
model.P1 = Var(bounds=(0, 70))
model.P2 = Var(bounds=(0, 60))
model.demand = Constraint(expr=model.P1 + model.P2 == 100)

# A linear or nonlinear objective is added here, depending on the model type
```

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why do I need to identify the model type precisely?</h3>
<p>Because solver choice and solve time depend directly on the model type. A MINLP cannot be solved correctly with a linear solver.</p>

<h3>What if only the objective is nonlinear and the constraints are linear?</h3>
<p>The model is still nonlinear. For a model to be fully linear, the objective and every constraint must be linear.</p>

<h3>Where should I start to learn these model types properly?</h3>
<p>The <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Mathematical Modeling and Optimization with Python</a> course (in Persian) starts from exactly this classification and builds up with real examples. For guidance on your own problem, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
