---
title: "A Good Optimization Model: Three Traits and the Tension Between Them"
description: "Why readability, easy error-detection, and solve speed are the three core traits of a good optimization model, with a numerical Presolve example and a Pyomo implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./three-traits-good-optimization-model_mini.webp"
minimalImageAlt: "A scale balancing readability, debuggability, and speed in an optimization model"
image: "./three-traits-good-optimization-model.webp"
imageAlt: "Three pillars of a good optimization model: readability, error detection, solve speed"
tags: ["Mathematical Modeling", "Pyomo", "Optimization", "Python", "Linear Programming"]
---

A good optimization model has three main traits: it's understandable, its errors are easy to find, and it solves fast. These three traits don't always agree with each other. The modeler's craft is in balancing them.

## Trait One: The Model Is Easy to Understand

A good model should be readable — by you six months from now, by a colleague, and by whoever has to interpret the output. Two simple habits guarantee this readability.

The first habit is defining an auxiliary variable, even when it isn't mathematically necessary. Suppose total transport cost is repeated across several constraints and in the objective function. You could write out the full expression every time; the model stays a bit more compact. Or you could define a variable like `TransportCost` and tie it to that same expression with one constraint. The second version is slightly bigger. But after solving, you see the transport cost directly, with no need to recompute it.

The second habit is meaningful naming. Instead of `x[i,j]`, write `flow[plant, market]`. Instead of `c5`, write `demand_balance`. When the solver says constraint number 2341 has a problem, a meaningful name immediately shows you where the issue is. This is a direct bridge to the second trait.

## Trait Two: Errors Are Easy to Find

Model errors come in two kinds. The first is a typo or data-entry mistake — a wrong coefficient, a flipped sign. The second is a formulation error — a constraint that doesn't correctly express the logic of the problem.

To reduce the first kind of error, don't write the model by hand except in very small examples. Use a modeling language like [Pyomo](https://www.pyomo.org/) or GAMS. In these languages, the model is built from sets and data rather than typed coefficient by coefficient. This same approach is explained in more detail in [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/).

To catch both kinds of error, treat infeasibility and unboundedness as alarm bells. A model built from a real problem shouldn't normally produce infinite profit. If it does, that means a constraint is missing or a sign is wrong. You can find a step-by-step method for diagnosing these errors in [diagnosing an infeasible model](/en/notes/infeasible-model-diagnosis/).

## Trait Three: It Solves Fast

Large models can take a long time to solve. One of the most effective tools here is preprocessing, or Presolve: simplifying the model before solving it. A simple example makes this logic clear:

$$
\begin{aligned}
\min \quad & 4p + 3q + 2s \\
\text{s.t.} \quad & p + q \ge 5 \\
& p + 2q + s \le 12 \\
& q \le 8 \\
& p, q, s \ge 0
\end{aligned}

$$

The variable $s$ has a positive coefficient in the objective, so smaller is better. And $s$ only appears in one "≤" constraint, with a positive coefficient. Shrinking it violates no constraint. The conclusion is that $s=0$ at the optimal solution, so it can be removed from the model.

Now the second constraint simplifies to $p + 2q \le 12$. Since $p \ge 0$, this constraint alone implies $q \le 6$. So the constraint $q \le 8$ is never binding and is redundant. In a model with thousands of variables, these simplifications can shrink the model dramatically.

Modern solvers like [HiGHS](https://highs.dev/), Gurobi, and CPLEX do this automatically. But if your model simplifies this much, that's itself a signal — maybe you've modeled something for no reason. Another route to speed is recognizing the problem's special structure, such as constraints saying "choose at most one from this group of variables" (GUB), or block structures that solve faster with methods like decomposition.

### Modal Formulation: Replacing Several Constraints with One

Another powerful technique for shrinking a model is modal formulation. Suppose two variables $x_A$ and $x_B$ are only bounded together in a few constraints, not elsewhere in the model. In that case, instead of those constraints, you can describe the two-variable feasible region by its vertices.

For example, consider these three constraints:

$$

x_A + 2x_B \le 12, \qquad 2x_A + x_B \le 12, \qquad x_B \le 5

$$

The feasible region of these three constraints, together with $x_A, x_B \ge 0$, is a pentagon. Its vertices are $(0,0)$, $(6,0)$, $(4,4)$, $(2,5)$, and $(0,5)$.

Instead of $x_A$ and $x_B$, we define five new variables $\lambda_0$ through $\lambda_4$, each representing the weight of one of these vertices. The only constraint needed is:

$$

\lambda_0 + \lambda_1 + \lambda_2 + \lambda_3 + \lambda_4 = 1, \qquad \lambda_i \ge 0

$$

Wherever $x_A$ or $x_B$ appear elsewhere in the model, they're replaced with these expressions:

$$

x_A = 6\lambda_1 + 4\lambda_2 + 2\lambda_3, \qquad x_B = 4\lambda_2 + 5\lambda_3 + 5\lambda_4

$$

With this substitution, we've swapped three original constraints for a single sum constraint. In a model with several similar groups, this saving can be large. Modern solvers also support a ready-made structure for the mathematical version of this idea, called SOS2.

### Units of Measurement and Model Scale

Another thing that helps solve speed is paying attention to the units your variables are measured in. When a model's coefficients differ wildly in magnitude, solving becomes hard or even numerically unstable.

For example, suppose unit profit in the objective is in the millions, but production capacity in the constraints is only a few hundred units. This large gap between scales is problematic. The fix is to choose units so that most of the model's nonzero coefficients fall between 0.1 and 10.

To do this, instead of measuring capacity in tons, you could define it in thousands of tons. Commercial solvers usually do this scaling automatically before solving, and the final answer is scaled back. Still, choosing sensible units from the start reduces the risk of numerical issues.

## The Tension Between These Three Traits

The first and third traits are sometimes at odds. Auxiliary variables and extra constraints make a model more readable, but they also make it bigger. The good news is that a solver's Presolve removes a lot of this extra size on its own. So in practice, give priority to readability and correctness. Leave speed to the solver, and to the problem's structure when needed.

## Why Use Modeling Languages?

So far we've talked about the model itself. But the tool you use to build it matters a great deal too. Modeling tools fall into two categories: raw matrix generators, and modeling languages like [Pyomo](https://www.pyomo.org/), GAMS, and AMPL.

Today, the hard part of an optimization project is usually not solving the model itself — it's the interface between the modeler and the computer. Modeling languages simplify exactly this interface. They free the modeler from the technical details of the solver's input format.

### A More Natural Input Format

Traditional formats like MPS write the model column by column, following the matrix's internal order inside the computer. This format isn't natural for humans; it's tedious and a good source of typos. Every coefficient needs its own line of data, which bloats the model. A modeling language presents the same model in a form much closer to ordinary mathematical notation.

### Easier Debugging

Just like in ordinary programming, debugging and validating a model is an important and time-consuming task. When you write the model in a form that's natural to you, finding a wrong constraint or incorrect data becomes much easier.

### Easier to Change

Models are usually used regularly with small changes, or run repeatedly with different data. Most modeling languages keep the data (which changes) separate from the model structure (which stays fixed). This separation makes it simple to adapt the model to a new scenario.

### Automatic Repetition for Large Models

Large models are usually built by repeating a smaller model — across several time periods, plants, or products, for instance. Formats like MPS have to write out this repetition manually and in full, which is both slow and error-prone. Modeling languages handle this repetition automatically through indexing over sets.

### Different Approaches Among Modeling Languages

Different modeling tools take a few different approaches. Some are simply general-purpose programming languages that produce the solver's format directly. This approach ignores the structure common to all optimization problems.

A second category is matrix block-building systems. These tools let the user build small, repeated submatrices, then combine them into a larger matrix with operations like concatenation or transposition. The weakness of this approach is that the user still has to think in terms of matrix language.

A third category is data-driven structuring systems that represent the model as a diagram — for example, the flow of raw materials into production processes and then distribution of products to customers. This approach suits industries like refining very well, though it's less flexible for more general problems.

In practice, algebraic modeling languages like Pyomo, GAMS, and AMPL offer a combination of the advantages of these approaches. That's why they're today's dominant industry standard.

## Why This Matters

These three traits aren't just a teaching point — they carry real cost. Companies like ExxonMobil run enormous refining and supply-chain models. Their operations-research teams have spent years working on exactly this balance between readability and speed. A model that solves correctly once but that nobody can debug is, in practice, disposable.

## Room for Academic and Research Work

All three traits have clear research directions. One could empirically measure the effect of automated code-readability metrics on a model's debugging speed. One could compare Presolve techniques for a specific class of problems, such as scheduling. Another direction is building tools that automatically detect redundant constraints in large models before the model is sent to the solver.

## Implementing the Presolve Example in Python

The Pyomo version of the example above can be written in full, since the problem is small and instructional:

```python
from pyomo.environ import (
    ConcreteModel, Var, Objective, Constraint, NonNegativeReals, minimize, SolverFactory
)

model = ConcreteModel()

model.p = Var(domain=NonNegativeReals)
model.q = Var(domain=NonNegativeReals)
model.s = Var(domain=NonNegativeReals)

model.obj = Objective(
    expr=4 * model.p + 3 * model.q + 2 * model.s, sense=minimize
)

model.c1 = Constraint(expr=model.p + model.q >= 5)
model.c2 = Constraint(expr=model.p + 2 * model.q + model.s <= 12)
model.c3 = Constraint(expr=model.q <= 8)

solver = SolverFactory("appsi_highs")
result = solver.solve(model, tee=False)

print("p =", model.p.value, " q =", model.q.value, " s =", model.s.value)
```

Running this code with the [HiGHS](https://highs.dev/) solver confirms exactly what we reasoned out by hand. The value of $s$ comes out to zero, and the third constraint is never binding. This match between manual reasoning and the solver's output is the best way to build trust in a new model.

## Frequently Asked Questions

<h3>Should you always add an auxiliary variable?</h3>
<p>Not always. When an expression only appears once in the model, defining an auxiliary variable isn't worth much. It's most useful when an expression is repeated across several constraints or in the objective function.</p>

<h3>Can Presolve change the model's answer?</h3>
<p>No. A correctly implemented Presolve only removes redundant variables and constraints. The optimal solution of the original problem is preserved, and only its solve time improves. These skills are covered in full in the course <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization Modeling with Python</a>.</p>

<h3>How should I start on my own large model?</h3>
<p>If your model is large or slow, we can look at its structure together. You can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
