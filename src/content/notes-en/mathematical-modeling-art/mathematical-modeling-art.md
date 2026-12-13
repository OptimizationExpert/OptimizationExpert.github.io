---
title: "Mathematical Modeling: Why It Matters Before You Write a Line of Code"
description: "A complete guide to mathematical modeling: the components of a model with a full worked example, LP, MILP, NLP and CP compared, common mistakes, and the path from model to code in Pyomo and OR-Tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./modeling-mini.webp"
minimalImageAlt: "Minimal optimization icon"
image: "./modeling.webp"
imageAlt: "Mathematical modeling: why is it essential for programmers and researchers?"
tags: ["Python", "Optimization", "Pyomo", "Mathematical Modeling", "Linear Programming", "OR-Tools"]
---

🎨🔢 Did you know that before writing a single line of optimization code, there's a crucial step you have to take first? 🤔

🏗 Just like constructing a grand building requires a precise blueprint, implementing any program or algorithm requires laying a solid foundation first: mathematical modeling. This note walks through mathematical modeling from the ground up — the exact definition of a model and its components, a full worked example, the main model families (LP, MILP, NLP and CP), the most common modeling mistakes, and finally the path from a mathematical formula to runnable code in Pyomo and OR-Tools. 📏📉

## What Is Mathematical Modeling?

Mathematical modeling means translating a real, usually vague, problem stated in ordinary language into the precise, unambiguous language of mathematics. When a factory manager says "we want to meet every customer's demand at the lowest possible cost," that sentence means nothing to a computer. A computer only understands numbers, variables, and mathematical relationships. The modeler's job is to turn that sentence into a precise mathematical structure that the computer can process, and whose answer is exactly the answer the manager was actually looking for.

Every optimization model, regardless of its application area (supply chain, scheduling, energy, healthcare), is built from three core pillars:

1. **Decision Variables:** the quantities we're allowed to change in order to reach the best outcome. For example, how many units of each product to produce, which nurse works which shift, or which route each truck should take.
2. **Objective Function:** a numerical measure we want to minimize or maximize — such as total cost, total profit, or total route length.
3. **Constraints:** the real-world limits that any acceptable answer must respect — such as production capacity, budget, or allowed working hours.

The important point is that mathematical modeling is a separate skill from programming. You can be excellent at Python, but if you model the problem incorrectly, your code solves something that isn't actually your real problem. The reverse is also true: a model that's flawless on paper gives the wrong answer if it's implemented incorrectly in code. That's why modeling and coding need to move forward hand in hand.

## Why Does Mathematical Modeling Matter So Much? 🧐

1. It forces a deep understanding of the problem and a precise definition of its components; often, the very process of writing the model reveals that the problem itself wasn't clearly defined to begin with.
2. It saves time and money, and prevents errors; fixing a wrong constraint on paper takes a few minutes, while fixing the same mistake after thousands of lines of code can take days.
3. It enables analysis, optimization and improvement; once a problem is written mathematically, you can ask "what happens if capacity increases by 10%?" without rewriting the entire codebase.
4. It creates clear, effective communication with stakeholders; a mathematical formula is a shared language that an industrial engineer, a programmer, and a project manager can all understand and discuss.
5. It builds a flexible, solid foundation for future development; once the model's structure is in place, adding a new constraint or a new product is a small change to the model, not a full system rewrite.

So learning mathematical modeling is an undeniable necessity for success in today's challenging, competitive world. 💪🚀

## The Components of an Optimization Model: A Full Worked Example

To keep these three pillars (variable, objective, constraint) from staying abstract, let's work through a real, complete example from scratch to a final solution.

### Step 1: The Problem in Plain Language

A small workshop produces two products: Product A and Product B. Each unit of Product A earns $3 in profit, and each unit of Product B earns $5. Producing these two products passes through three production lines:

- Line 1 processes only Product A, with a total capacity of 4 units per day.
- Line 2 processes only Product B, with a total capacity of 6 units per day.
- Line 3 processes both products; each unit of A takes 3 hours and each unit of B takes 2 hours on this line, and the total time available on this line is 18 hours per day.

Question: how many units of each product should the workshop produce to maximize total daily profit?

### Step 2: Define the Decision Variables

Let $x_1$ be the number of units of Product A produced, and $x_2$ the number of units of Product B produced. For now, assume these values can be any non-negative real number (we'll see later when this assumption is right and when it's wrong).

### Step 3: Write the Objective Function

The goal is to maximize total profit:

$$
\max \; Z = 3x_1 + 5x_2

$$

### Step 4: Write the Constraints

Each of the three production lines creates a separate constraint:

$$

x_1 \le 4 \qquad \text{(Line 1 capacity)}

$$

$$

x_2 \le 6 \qquad \text{(Line 2 capacity)}

$$

$$

3x_1 + 2x_2 \le 18 \qquad \text{(Line 3 time capacity)}

$$

$$

x_1, x_2 \ge 0

$$

These four relationships, together with the objective function, make up the complete mathematical model for this problem. The problem went from vague natural language to a precise linear programming (LP) model.

### Step 5: Implement and Solve with Pyomo

```python
from pyomo.environ import *

model = ConcreteModel()

# decision variables
model.x1 = Var(within=NonNegativeReals)
model.x2 = Var(within=NonNegativeReals)

# objective function
model.profit = Objective(
    expr=3 * model.x1 + 5 * model.x2,
    sense=maximize,
)

# constraints
model.line1 = Constraint(expr=model.x1 <= 4)
model.line2 = Constraint(expr=model.x2 <= 6)
model.line3 = Constraint(expr=3 * model.x1 + 2 * model.x2 <= 18)

solver = SolverFactory('cbc')
solver.solve(model)

print(f"x1 = {value(model.x1):.1f}")
print(f"x2 = {value(model.x2):.1f}")
print(f"Optimal profit = {value(model.profit):.1f}")
```

### Step 6: Interpret the Solution

Solving this model shows the optimal solution is $x_1^*=2$ and $x_2^*=6$, with an optimal profit of $Z^*=36$ (thousand tomans in the original example, or simply 36 profit units here). Interestingly, Line 1 (with its capacity of 4 units of A) isn't fully used at all — meaning it isn't the production bottleneck. But Line 2 and Line 3 are both pushed exactly to their capacity limits. If we wanted more profit, we'd need to expand the capacity of one of these two lines; expanding Line 1's capacity right now would have zero effect on profit. This is exactly the kind of insight mathematical modeling gives a decision-maker, well beyond just "a number as the answer."

If we assume the products can only be sold as whole units (not fractional), all we need to do is change `within=NonNegativeReals` to `within=NonNegativeIntegers` in the code above; in this particular example, the answer doesn't change because the optimal solution was already an integer, but in many real problems, this one small change alters the entire nature of the model and how long it takes to solve. This is exactly the boundary between LP and MILP, which we cover next.

## Types of Optimization Models: LP, MILP, NLP and CP

The type of variables and the shape of the objective function and constraints determine which family your model falls into. Knowing this classification matters because it directly determines which solver and which tool are appropriate.

### Linear Programming (LP)

In LP, the objective function and all constraints are linear, and the variables are continuous (they can be any fractional number within a range). The example above was a complete LP. LP is the fastest family to solve; even problems with millions of variables solve in reasonable time. The transportation problem, fully solved in the [Pyomo optimization guide](/en/notes/pyomo-optimization-guide/), is one of the most famous LP examples. LP is typically used where decisions are inherently continuous: how much to ship, how much to produce, how to allocate a budget.

### Mixed-Integer Linear Programming (MILP)

When at least one decision variable must be an integer (or even just 0 or 1, for binary yes/no decisions), the model becomes a MILP. Decisions like "should we build this warehouse or not?" or "should this task be assigned to this worker or not?" naturally need 0-1 variables. Facility location problems, project scheduling, and many assignment problems are MILP in nature. The important point is that MILP is usually much harder to solve than LP; adding the integer requirement dramatically complicates the search space, even when the number of variables is small.

### Nonlinear Programming (NLP)

If the objective function or at least one constraint is nonlinear (for example, involving squared terms, the product of two variables, or exponential and logarithmic functions), you're dealing with NLP. Power-flow problems in electrical grids, some pricing models with nonlinear demand functions, and many physical engineering problems are NLP. Solving NLP usually requires gradient-based methods, and unlike LP, there's no guarantee of finding the global optimum unless the problem is convex. To understand optimality conditions in this type of problem, the note on [KKT conditions with examples](/en/notes/kkt-conditions-examples/) provides the necessary theoretical foundation.

### Constraint Programming (CP)

CP takes a different approach: instead of focusing on a continuous objective function, it focuses on finding values for discrete variables that simultaneously satisfy all constraints. CP works especially well for scheduling, layout, and combinatorial puzzle problems, where complex logical constraints (like "these two tasks must not run on the same machine at the same time") matter more than algebraic relationships. The note on [solving all solutions with OR-Tools](/en/notes/cp-intro/) shows the basic CP concept with a simple example, and the [full CP-SAT tutorial](/en/notes/job-shop-scheduling-cp-sat/) extends the same idea up to real scheduling problems like job-shop.

### Quick Comparison Table

| Model Type | Variables | Objective/Constraints | Common Tool | Example Application |
|---|---|---|---|---|
| LP | Continuous | Linear | Pyomo + CBC/HiGHS | Transportation problem |
| MILP | Integer or mixed | Linear | Pyomo + CBC/HiGHS | Facility location |
| NLP | Continuous | Nonlinear | Pyomo + Ipopt | Power-grid power flow |
| CP | Discrete | Logical/combinatorial | OR-Tools CP-SAT | Nurse scheduling, job-shop |

In practice, many real problems are a mix of these families; for example, a production scheduling problem can have both logical constraints (CP-like) and linear costs (LP-like). Recognizing which part of the problem dominates is itself part of the modeling skill.

## Common Mistakes in Mathematical Modeling

Learning from other people's mistakes is faster than repeating them yourself. Here are the most common errors seen in mathematical modeling, especially among beginners:

**Choosing the wrong variable type.** Defining a variable as continuous when only integer values make physical sense (like number of workers or number of trucks) can produce an answer that looks elegant on paper but isn't actually implementable. The reverse is also a problem: defining variables as integers when it isn't necessary needlessly slows the model down.

**Forgetting non-negativity or the real bounds of a variable.** If you forget to state that a production quantity can't be negative, the solver may return an answer that's mathematically optimal but physically meaningless.

**Unit mismatches.** Mixing hours and minutes, or tons and kilograms, in a single model is one of the most common sources of silent errors; the model runs, it returns an answer, but the answer is off by a wrong factor. Always nail down the units of every parameter and variable on paper before writing code.

**Extra or missing constraints.** Adding a constraint that doesn't actually exist in reality can incorrectly make a model INFEASIBLE; and removing a constraint that's genuinely needed can produce a solution that isn't actually implementable, even if the solver reports OPTIMAL. If you run into an INFEASIBLE message, the note on [diagnosing an infeasible model](/en/notes/infeasible-model-diagnosis/) walks through a systematic way to find the guilty constraint.

**Misusing Big-M.** In many MILP models, a large number called Big-M is used to activate or deactivate a constraint with a binary variable. If this number is chosen too large, the model becomes numerically unstable and slow; if it's chosen too small, some valid solutions may be incorrectly excluded from the model. Big-M should be chosen based on the problem's actual bounds, not an arbitrary number like a million.

**Unscaled parameters.** When some model parameters are on the order of one and others are on the order of a million, many numerical solvers run into convergence trouble, especially in NLP. Normalizing or rescaling parameters before modeling can dramatically cut solve time.

**Not testing on a small instance.** Many model bugs are only discoverable at small scale. Before running a model on real data with thousands of variables, always run it on a small, hand-verifiable instance first and compare the answer against your own intuition.

## From Mathematical Model to Code: Pyomo and OR-Tools

After writing the model on paper, it's time to implement it. The two main tools covered on this site are Pyomo and OR-Tools, and the choice between them depends on the type of model.

**Pyomo** is an algebraic modeling language; meaning you define the model in Python almost exactly the way you'd write it on paper, and then an external solver (like CBC, HiGHS, or Ipopt) solves it. Pyomo is the natural choice for LP, MILP, and NLP, since these solvers are built exactly for these kinds of problems. The note on [three practical ways to get a solver working with Pyomo](/en/notes/pyomo-solvers/) shows how to set up a free solver without a complicated install, and the [Pyomo optimization guide](/en/notes/pyomo-optimization-guide/) covers a more complete example, from building the model to sensitivity analysis.

**OR-Tools** is Google's open-source tool that includes the CP-SAT solver; a solver purpose-built for discrete, combinatorial problems that requires no separate installation. For problems that are heavily CP or combinatorial MILP in nature, like nurse scheduling, job-shop, or vehicle routing, CP-SAT typically outperforms general-purpose MILP solvers. To get started, the note on [solving all solutions with OR-Tools](/en/notes/cp-intro/) is a good entry point.

A simple rule of thumb: if your problem is mostly about continuous resource allocation and linear relationships, start with Pyomo. If your problem is mostly about layout, sequencing, and discrete logical constraints (which task comes before which, which resource is assigned to which time slot), try CP-SAT in OR-Tools. In many real projects, you can even try both tools on the same problem and compare solve speed; sometimes predicting which solver will be faster isn't possible before actually testing it.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>Do I need advanced mathematics to do mathematical modeling?</h3>
<p>Not necessarily. To get started, familiarity with basic algebra (linear equations, inequalities) is enough. More advanced concepts like KKT or duality become necessary once you want to analyze more complex or nonlinear models.</p>

<h3>How long does it take to learn mathematical modeling?</h3>
<p>Understanding the basic concepts (variable, objective, constraint) usually takes a few days. But real modeling skill — the ability to translate a real, complex problem into a correct, efficient model — needs practice across dozens of varied problems; that's exactly why this skill feels more like an art than a fixed formula.</p>

<h3>Should I learn Pyomo first, or OR-Tools?</h3>
<p>If your background leans toward linear programming and resource allocation, Pyomo is the more natural starting point. If your problem is mostly scheduling and layout, go straight to OR-Tools and CP-SAT. Knowing both has a lot of long-term value, since no single tool is optimal for every problem.</p>

<h3>Why does my solver return INFEASIBLE or UNKNOWN?</h3>
<p>These two messages have completely different meanings, and so do their fixes. The note on [diagnosing an infeasible model](/en/notes/infeasible-model-diagnosis/) explains this difference in full.</p>

<h3>Can I use Excel Solver instead of Pyomo or OR-Tools?</h3>
<p>For very small, educational problems, yes. But for real problems with hundreds or thousands of variables, Excel Solver has serious limits in both speed and numerical accuracy; tools like Pyomo and OR-Tools are built for that scale.</p>

## But Is Mastering This Art Easy? Definitely Not! 🎨😓

Just as you can't learn to paint by talking about it, you can't master the techniques of mathematical modeling with just a few formulas either. This skill has a creative, intuitive side to it, and it's only acquired through plenty of practice and solving varied problems. 🎨🔢

> So don't play the reluctant one — just get started.

To get started in practice, you don't even need to install anything on your own machine; the note on [Google Colab: pros and cons](/en/notes/google-colab/) shows how to start coding directly in your browser, and [three practical ways to get a solver working with Pyomo](/en/notes/pyomo-solvers/) is the natural next step for solving the kinds of models you just learned to build.

## Summary

Mathematical modeling is a bridge between a real, vaguely-worded problem and precise, runnable code. In this note, we saw that every model is built from three pillars — variable, objective, and constraint — walked through a complete example from problem statement to code and interpretation, distinguished the four main model families (LP, MILP, NLP, CP), reviewed the most common modeling mistakes, and saw how to choose between Pyomo and OR-Tools depending on the model type.

If you want to learn this skill from the ground up in a structured way, the Persian-language course on mathematical modeling and optimization with Python is designed exactly for that purpose. And once you reach problems where parameters aren't certain (like unknown demand or variable cost), the Persian-language course on uncertainty modeling is the logical next step.
