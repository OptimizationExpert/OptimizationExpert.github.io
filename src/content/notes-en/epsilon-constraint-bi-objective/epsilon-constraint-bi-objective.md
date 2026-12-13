---
title: "The Epsilon-Constraint Method for Bi-Objective Optimization"
description: "When two objective functions conflict, the epsilon-constraint method traces out the entire Pareto frontier; includes a complete nonlinear example and GAMS code."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./epsilon-constraint-mini.webp"
minimalImageAlt: "Minimal scatter plot of a Pareto frontier with several non-dominated optimal points"
image: "./epsilon-constraint-mid.webp"
imageAlt: "Scatter plot of the Pareto frontier produced by the epsilon-constraint technique for two conflicting objective functions"
tags: ["Optimization", "Multi-Objective Optimization", "Pareto Frontier", "GAMS", "Nonlinear Programming"]
---

In many real problems, a single objective just isn't enough. A company wants to both cut cost and raise service quality. A power-grid planner wants to both minimize investment cost and minimize risk. The problem is that these two objectives are usually in conflict: improving one typically comes at the cost of making the other worse. In this situation, the phrase "optimal solution" is no longer a single specific point; it's a set of solutions, none of which dominates the others on every dimension. This set is called the **Pareto Front**.

The practical question is: how can you obtain this entire frontier systematically, rather than just one arbitrary point on it? One of the most widely used answers is the **epsilon-constraint method**.

## Why We Prefer This Method Over Weighted Sum

The most common approach people try first is to combine the two objectives into a single weighted function:

$$
\min \; w_1 f_1(x) + w_2 f_2(x)

$$

This method is simple, but it has two important weaknesses. First, choosing the weights ($w_1$, $w_2$) is arbitrary, and it isn't clear which weight ratio produces which point on the Pareto frontier. Second, and more importantly, if the Pareto frontier is **non-convex**, no combination of weights can find the concave (indented) portions of the frontier — those points simply "aren't visible" to this method at all.
Every time the relative importance of the objectives changes, the problem has to be solved all over again.
The epsilon-constraint method sidesteps this problem. The idea is: instead of combining the two objectives, optimize only one of them, and turn the other into a **constraint**:

$$

\max \; f_1(x) \quad \text{s.t.} \quad f_2(x) \geq \varepsilon,\ \ x \in \mathcal{X}

$$

By gradually sweeping $\varepsilon$ across the feasible range of $f_2$, each solve produces a new point on the Pareto frontier — including points the weighted-sum method is incapable of finding.

## Mathematical Formulation

To keep this idea from staying abstract, let's solve a complete nonlinear example. We have two decision variables:

$$

x_1, x_2 \in \mathbb{R}

$$

and two conflicting objective functions:

$$

\text{of}_1 = 4x_1 - 0.5x_2^2

$$

$$

\text{of}_2 = -x_1^2 + 5x_2

$$

with the following constraints:

$$

2x_1 + 3x_2 \leq 10

$$

$$

2x_1 - x_2 \geq 0

$$

$$

1 \leq x_1 \leq 2, \quad 1 \leq x_2 \leq 3

$$

Since both objective functions contain a quadratic term ($x_1^2$ and $x_2^2$), this is a **nonlinear programming** (NLP) problem, not a simple linear one.

**Applying the epsilon-constraint procedure to this example takes three steps:**

1. First, maximize $\text{of}_1$ alone (ignoring $\text{of}_2$) to get the ceiling of $\text{of}_1$ and the corresponding value of $\text{of}_2$ (the floor of the $\varepsilon$ range).

2. Then maximize $\text{of}_2$ alone to get the ceiling of the $\varepsilon$ range.

3. Divide the resulting range for $\text{of}_2$ into any number of equal steps (say, 21 points); for each value of $\varepsilon$, solve the following problem:

$$

\max \; \text{of}_1 \quad \text{s.t.} \quad \text{of}_2 \geq \varepsilon

$$

Each solve of this problem gives a new point on the Pareto frontier. Putting all these points together builds the entire frontier.

### GAMS Code

This same procedure, written as GAMS code, looks like this:

```gams
Variable of1, of2, x1, x2;
Equation eq1, eq2, eq3, eq4;

eq1.. 4*x1 - 0.5*sqr(x2) =e= of1;
eq2.. -sqr(x1) + 5*x2    =e= of2;
eq3.. 2*x1 + 3*x2        =l= 10;
eq4.. 2*x1 -   x2        =g=  0;

x1.lo = 1; x1.up = 2;
x2.lo = 1; x2.up = 3;

Model pareto1 / all /;

Set counter / c1*c21 /;
Scalar E;
Parameter report(counter,*), ranges(*);

solve pareto1 using nlp maximizing of1;
ranges('OF1max') = of1.l;
ranges('OF2min') = of2.l;

solve pareto1 using nlp maximizing of2;
ranges('OF2max') = of2.l;
ranges('OF1min') = of1.l;

loop(counter,
   E = (ranges('OF2max') - ranges('OF2min'))*(ord(counter) - 1)/(card(counter) - 1) + ranges('OF2min');
   of2.lo = E;
   solve pareto1 using nlp maximizing of1;
   report(counter,'OF1') = of1.l;
   report(counter,'OF2') = of2.l;
   report(counter,'E')   = E;
);
display report;
```

The key line is `of2.lo = E;`: that's exactly where the second objective becomes a floor (constraint), letting the solver maximize only $\text{of}_1$. The `counter` loop is exactly the 21-point sweep over $\varepsilon$.

## Notes and Common Pitfalls of This Method

This example has only two objectives, but in practice you may face three or four. In that case, you can maximize one objective and turn all the rest into constraints — at the cost of a growing number of $\varepsilon$ combinations to check (which grows exponentially fast).

Another common pitfall is **weakly efficient solutions**: a point might satisfy the constraint $f_2 \geq \varepsilon$ exactly as an equality without actually lying on the strong Pareto frontier. A more advanced version of this method, called **AUGMECON**, fixes this by adding a small term from the second objective to the first objective function.

## Implementation in Python

If your model is nonlinear like this example, you can implement this exact procedure with **Pyomo**: define the second objective as a `Constraint` with a lower bound variable, change that bound's value inside a Python loop, and solve the model each time with an NLP solver like **Ipopt**. If your model is linear or mixed-integer, this same procedure works just as easily with solvers like CBC or HiGHS. This is exactly the skill taught step by step in the Persian-language course on optimization modeling.

This technique isn't just a theoretical point; in the advanced Persian-language course on power system optimization, we saw exactly this power of the epsilon-constraint technique applied to real power-system problems, with a detailed walkthrough of its Python implementation given in that same course.

In terms of code structure, the only difference between the Python version and the GAMS version above is using a `for` loop instead of `loop`, and redefining the constraint bound on each iteration — the mathematical logic of the problem is exactly what's shown in the formulation above.

## Running the Model on the NEOS Server, Without Installing a Solver

You've probably run into trouble getting a GAMS license yourself.
Something that's often overlooked is that solving these models doesn't necessarily require installing GAMS or a commercial NLP solver on your own machine. The **NEOS Server** (Network-Enabled Optimization System) is a free, academic service that lets you run a model — including this exact nonlinear model above — on powerful remote servers, with access to dozens of different solvers (including Ipopt, CONOPT, BARON, and Knitro) without installing any of them on your own machine. This is especially useful for students who don't have access to commercial solver licenses, or for heavier models that need more computational resources. You can send a Pyomo model or a GAMS file directly to NEOS and get the result back.
This server even emails you the results if the simulation takes a long time.
See a video walkthrough of using NEOS for this kind of model here (in Persian): [NEOS server tutorial video](https://www.aparat.com/v/kxdl610)

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>What's the difference between epsilon-constraint and the weighted-sum method?</h3>
<p>The weighted-sum method combines two objectives into a single function and gives one solution per weight combination; but it can't find points on the non-convex part of the Pareto frontier. The epsilon-constraint method constrains one objective and optimizes the other, and by sweeping the constraint value, it covers the entire frontier — including the non-convex parts.</p>

<h3>Does this method only work for two objectives?</h3>
<p>No; it can be extended to more than two objectives. In that case, one objective is optimized and the rest are all turned into constraints. The catch is that the number of combinations needed for the sweep grows quickly as the number of objectives increases.</p>

<h3>Why is this note's example an NLP, rather than a simple linear problem?</h3>
<p>Because both objective functions contain a quadratic term. The epsilon-constraint technique itself doesn't depend on the problem type (linear, nonlinear, integer) and works the same way in all three cases; you just need to pick the solver that matches the problem type.</p>

<h3>Where should I start to implement this technique in practice?</h3>
<p>The Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">optimization modeling</a> teaches the basics of defining variables, objectives and constraints in Pyomo from the ground up; a solid foundation for adding an epsilon-sweep loop to your own model.</p>
