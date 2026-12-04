---
title: "Optimization in Production: Six Lessons from a Real Deployment"
description: "Why an optimization model that works great on a laptop breaks in production; six real lessons about formulation, solver tuning, and software architecture."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./optimization-production-lessons_mini.webp"
minimalImageAlt: "Icon of a small laptop connected by an arrow to a larger server"
image: "./optimization-production-lessons.webp"
imageAlt: "Geometric diagram of an optimization model's path from a laptop development environment to a production server"
tags: ["Optimization in Practice", "Production", "Software Engineering", "MIP", "Gurobi"]
---

## Why Is Code Different on a Laptop During Development Versus in Production?

An optimization model that works great in a development environment can run into trouble, or even break outright, in production — because the customer throws every disaster at your code that you never even imagined. For instance, they define a variable's domain from zero to infinity and then expect the solver to live happily ever after with that unbounded domain. Or they keep constraints that only exist in their own head, writing them down nowhere, yet expect the solver to guess them out of thin air like a magician.

A prototype usually runs on a controlled dataset with plenty of time. But a production system might have only a few seconds per decision. Its inputs keep changing, and its complexity grows as new products, resources, and rules get added. Such a system has to keep working even after the developers who built it have moved on.

## Lesson One: Model the Right Problem Before Choosing a Technique

The core warning of this lesson is: don't start from a technology. Not from MIP, not from constraint programming, not from QUBO, and not from a specific solver.

A hardware-accelerator manufacturer handed a scheduling problem to the team already framed as a QUBO. The instances had between 2,000 and 25,000 tasks, some with millions of precedence dependencies. The team recognized this was actually a resource-constrained project scheduling problem (RCPSP), not a good fit for QUBO at all.

The solution was decomposing the dependency graph into complete bipartite subgraphs, each collected into a "supernode." A series of MIP models were then used for the task groups, and constraint programming for the simplified precedence problem. In one representative instance, more than 19 million precedence constraints were reduced to just 16 edges. The MIP models took a few seconds each, and the simplified problem solved in a fraction of a second.

The author's recommendation: understand the business problem first, then get to know the data, and only then build the model.

## Lesson Two: Formulation Can Matter More Than Hardware

Adding compute power sometimes helps, but the mathematical formulation usually has a bigger impact.

In a power-grid model, a plant can produce up to 200 MW when it's on, and zero when it's off. A big-M constraint with a huge number, something like $P\le99999\cdot \text{IsOn}$, loosens the model's linear relaxation far too much. Replacing it with the actual physical capacity, $P\le200\cdot \text{IsOn}$, keeps the same correct solutions but tightens the relaxation. This one simple change can shrink the branch-and-bound tree dramatically.

![Two different formulations of the same constraint; one produces a loose relaxation, the other a tight one](./optimization-production-lessons-mid.webp)

Recommendations here include removing redundant constraints, breaking symmetry, decomposing the problem, and giving variables as realistic a domain as possible. The core idea is that the more useful information you give the solver, the better the result. As the author puts it, optimization at this level is both mathematics and [software engineering](/courses/optimization-modeling/).

To illustrate this difference, that same power-plant example can be written in Pyomo like this:

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.is_on = pyo.Var(domain=pyo.Binary)
model.power = pyo.Var(bounds=(0, None))

# weak formulation: an arbitrary large bound makes the relaxation far too loose
# model.cap = pyo.Constraint(expr=model.power <= 99999 * model.is_on)

# correct formulation: the plant's actual physical capacity
model.cap = pyo.Constraint(expr=model.power <= 200 * model.is_on)

# the rest of the load-balance and fuel-cost constraints follow the same approach.
```

## Lesson Three: When the Problem's Structure Is Working Against You, Change the Formulation

This customer was Birchbox, a subscription-box e-commerce company. The problem was assigning about 100 products to thousands of subscribers' boxes, subject to pairing, exclusivity, and inventory rules. The initial monolithic MIP model sometimes took 30 to 50 hours, and sometimes produced no usable answer at all.

There were two main structural problems. First, symmetry: a box with the same products in a different order counts as the same box, but the solver kept re-exploring equivalent configurations. Second, a single weighted objective function that mixed together several competing goals. Incremental fixes like perturbation weren't enough, so the team rebuilt the formulation from scratch.

The new approach, called "Reciprocal Integer Programming" (RIP), was inspired by column generation. Valid boxes are treated as patterns that subproblems generate on demand, so equivalent boxes are never rediscovered. The weighted objective was also replaced with hierarchical goals: feasibility first, then box count, then minimum product coverage.

The result was dramatic: solve time dropped from several days to around 10 minutes — more than a 99% reduction. Operations managers were able to try out business rules that had previously been far too slow to test. Speed itself became a business capability.

## Lesson Four: Tune the Model Carefully, and Define "Good Enough"

Default solver settings are strong but generic. A production system lets you benchmark the solver repeatedly, specifically against your own problem's structure.

In a power-grid application, adding energy storage raised the complexity significantly. A base case took about 94 seconds to solve, but with 125 batteries added, runtime exceeded 1,200 seconds. The team benchmarked various solver configurations against real production scenarios. Changes to the presolve and MIPFocus settings brought the hardest scenarios down from 20 minutes to about 55 seconds.

An e-commerce customer also routed batches of 500 to 1,000 orders around the clock. For ordinary batches, an absolute MIP gap of 50 gave answers that were entirely good enough from a business standpoint. A tighter gap was reserved only for more sensitive runs — meaning the gap itself was a business decision.

The key line here is: "optimal enough, on time" can be far more valuable than "fully optimal, but late."

## Lesson Five: Software Architecture Determines Scalability

Legacy workflows rebuild and resolve the entire model from scratch with every small change. The paper compares this to building a house — nobody tears down the whole house just to add a garage.

The recommendation is to use solvers' modern APIs. These APIs let you build a model, solve it, modify it, and resolve it without losing previous state. Warm starts and incremental model building eliminate a huge amount of repeated work.

A power-grid capacity-expansion model was used to evaluate billion-dollar decisions about power plants and transmission lines. The legacy workflow took 4,073 seconds for 22 iterations. After a redesign, the total build-and-solve time came down to 184 seconds — roughly 22 times faster. The business impact was that planners could evaluate hundreds of scenarios instead of just a handful.

## Lesson Six: Treat Production Optimization Like Production Software

Such a system needs to be reproducible, debuggable, and testable. Recommendations here include versioning parameter settings, keeping reproducible artifacts from every run, and using meaningful variable names. Documenting the mathematical formulation separately from the code implementation also helps with later reviews.

Major changes need regression testing. For one customer, upgrading from Gurobi version 9 to version 13 was a good example. The team re-ran the models against hundreds of real scenarios and checked solution quality case by case. This upgrade ultimately brought 30 to 40 percent faster speeds for the longest-running models. A new system needs to earn trust, not simply be assumed to have it.

## Bonus Lesson: Bridging Optimization and Operations

The biggest wins came from the team understanding what the organization actually needed to decide. Optimization expertise alone isn't enough, and operational knowledge alone isn't enough either — both are needed together.

On AI, the author says it's unlikely today that AI will replace the solver as the decision-making engine. But AI agents can orchestrate around it: sequencing models, debugging infeasibility, and suggesting solver settings based on previous runs.

The final takeaway is that several things have to come together: business understanding, correct formulation, solver expertise, and software engineering. That combination is what separates a prototype from a reliable production system.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Do these six lessons only apply to MIP problems?</h3>
<p>No; the principles are general and apply to constraint programming, nonlinear optimization, and even machine-learning models. To learn problem formulation more deeply, see the <a style="color:#2563EB; font-weight:bold;" href="/courses/optimization-modeling/" hreflang="fa">Optimization Modeling course</a>.</p>

<h3>Why is the MIP gap a business decision, not just a technical parameter?</h3>
<p>Because the cost of going from a good solution to a fully optimal one is sometimes far greater than the value of that small improvement. Only the business can weigh that cost — not the model engineer alone.</p>

<h3>What should we do if our production model gets slow or stops returning answers?</h3>
<p>The problem is usually in the model's structure, not just hardware power. For a closer look, get <a style="color:#2563EB; font-weight:bold;" href="/en/services/">expert consultation</a>.</p>
