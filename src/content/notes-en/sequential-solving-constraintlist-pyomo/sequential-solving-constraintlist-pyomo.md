---
title: "Sequential Solving in Pyomo: Adding a Constraint Between Each Solve"
description: "A step-by-step guide to the sequential solving pattern in Pyomo: use ConstraintList to add a constraint to a live model between solves, without rebuilding it from scratch."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./sequential-solving-constraintlist-pyomo_mini.webp"
minimalImageAlt: "Minimal icon of an optimization symbol"
image: "./sequential-solving-constraintlist-pyomo.webp"
imageAlt: "Solving a model sequentially in Pyomo by adding a constraint between each solve"
tags: ["Python", "Optimization", "Pyomo"]
---

Often, solving a model once isn't enough. You see the solution. Something about it isn't right, or you want to see the next solution too. You need to tweak the model slightly and solve it again. This note teaches exactly this pattern: how to add a fresh constraint to the model between solves in Pyomo, without rebuilding the model from scratch.

## Why Is Solving Once Sometimes Not Enough?

Consider three common uses of this pattern. First, you want to see several different optimal solutions, not just one. So after each solve, you remove that same solution from the feasible space with a "no-good" cut. 

Second, after seeing the first solution, you realize an assumption was missing from the model. So you add a corrective constraint and solve again. Third, in very large problems, sometimes you don't include thousands of constraints from the start. You add them one at a time, only when needed; this approach is called [lazy constraints](https://en.wikipedia.org/wiki/Lazy_constraint).

Even more advanced methods, like Benders decomposition or column generation, share this same idea at their core: solve, learn from the solution, add a constraint, solve again. This note doesn't go into the details of those methods; it just shows the basic mechanism in Pyomo.

## The Secret: `ConstraintList`

Here's the core problem: in most modeling, you define all your constraints at once, up front. But when you only learn about a constraint after seeing a solution, you can't know its count in advance. Pyomo's solution for this situation is the `pyo.ConstraintList()` object.

Just add it to the model once:

```python
model.cuts = pyo.ConstraintList()
```

This line creates an empty container for constraints, not a constraint itself. After that, whenever needed, you add a fresh constraint to that same container with a simple call:

```python
model.cuts.add(expr >= 1)
```

Here's the key point: this addition is applied to the `model` object you already built. The model isn't rebuilt from scratch. Just one constraint is added to its existing set of constraints. That's why you can keep the same `opt` object and the same `model` object. You can call `opt.solve(model)` as many times as you want, on this same, growing model.

## Walking Through the Code Line by Line

Consider this code. It implements exactly this pattern:

```python
import pyomo.environ as pyo
from pyomo.opt import SolverFactory

model = pyo.ConcreteModel()
model.nVars = pyo.Param(initialize=4)
model.N = pyo.RangeSet(model.nVars)
model.x = pyo.Var(model.N, within=pyo.Binary)
model.obj = pyo.Objective(expr=pyo.summation(model.x))
model.cuts = pyo.ConstraintList()

opt = SolverFactory('glpk')
opt.solve(model)

for i in range(5):
    expr = 0
    for j in model.x:
        if pyo.value(model.x[j]) < 0.5:
            expr += model.x[j]
        else:
            expr += (1 - model.x[j])
    model.cuts.add(expr >= 1)
    results = opt.solve(model)
    print("\n===== iteration", i)
    model.display()
```

Four zero-one variables are defined, and the objective function is their sum. The model has no initial constraint, so the first solve gives a trivial solution. The key part is the inner loop. For each variable `x[j]`, if its current value is close to zero, `x[j]` itself is added to the expression. If it's close to one, `(1 - x[j])` is added instead.

The result: `expr` always equals "the number of variables whose value differs from the current solution." When you add `model.cuts.add(expr >= 1)`, you're saying "the next solution must differ from the current one in at least one variable." This constraint removes exactly the current solution from the feasible space, without touching any other solution. This structure is also called a no-good cut.

## Practical Notes and Common Pitfalls

The code above is good for learning, but it's missing one important check. It never verifies that the new solve was actually feasible. If the number of iterations exceeds the number of possible solutions, the model becomes infeasible at some point. At that point, `opt.solve` no longer returns a valid solution. To make sure each round was actually solved, it's better to check the status after every solve:

```python
if results.solver.termination_condition != pyo.TerminationCondition.optimal:
    print("The model is no longer feasible/optimal at this round; stop the loop.")
    break
```

A second point concerns solvers. Some solvers support warm-start, meaning they start the next solve from the previous solution and converge faster. Others start from scratch every time. If speed matters to you, check the solver's documentation for a warm-start option.

A third point is that this pattern isn't limited to binary variables. Any constraint you can write as a linear or nonlinear expression based on the current solution can be added the same way. You just need to adapt the logic for building `expr` to match your variable types.

## Why This Matters

This pattern isn't just a coding trick. It's the backbone of many modern industrial solvers. A company like [Gurobi](https://www.gurobi.com/) uses lazy constraints internally for very large MILP problems, where writing out all constraints from the start is practically impossible. The same idea applies at a smaller scale too. Without writing a custom solver, you can show the end user several good, different solutions and let them choose.

## Room for Academic/Research Work

This pattern is also a good basis for research work. You could study the convergence rate as the number of added constraints grows. You could look for a way to shrink the constraint memory, for example by removing old constraints that are no longer active. Combining this technique with Benders decomposition is one research direction. Comparing its performance against the built-in solution pool of commercial solvers is another; either could form the core of a paper or thesis.

## Implementation in Python

You can write this same pattern as a reusable helper function:

```python
import pyomo.environ as pyo
from pyomo.opt import SolverFactory

def solve_and_add_cut(model, opt, build_cut_expr, max_rounds=10):
    # Continue: for each round, solve the model, check the result,
    # build the constraint expression with build_cut_expr(model), add it to model.cuts,
    # and stop the loop if the model becomes infeasible.
    pass
```

You can try this function with a free solver like [GLPK](https://www.gnu.org/software/glpk/) or [HiGHS](https://highs.dev/). You can also write the cut-building logic (`build_cut_expr`) separately for each use case: an alternative solution, a model correction, or a lazy constraint. Complete the function's implementation and connect it to [Pyomo](https://www.pyomo.org/) yourself, to match your own problem.

## Frequently Asked Questions

<h3>Does this pattern only work for binary variables?</h3>
<p>No. Building the no-good expression is simpler for binary variables. But any new constraint you can write based on the current solution can be added the same way with <code>model.cuts.add()</code>, regardless of variable type.</p>

<h3>What's the difference between this and using a solver's built-in solution pool?</h3>
<p>Some commercial solvers have a solution pool that returns several near-optimal solutions in a single solve. This note's pattern is useful when that capability isn't available, or when the logic for "which solution should be removed" is more complex than a simple parameter.</p>

<h3>I need help implementing this pattern on my own model, what should I do?</h3>
<p>If your model is more complex than this example, implementing this pattern correctly can take time. You can request a <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a> so we can look at your model together.</p>
