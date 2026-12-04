---
title: "Linearizing Products of Binary Variables: A Complete Guide"
description: "When the product of two or more binary variables, or a binary times a continuous variable, shows up in a model; standard linearization formulas and a Python implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./linearizing-binary-products_mini.webp"
minimalImageAlt: "Two binary switches x and y whose product turns into a new variable z"
image: "./linearizing-binary-products.webp"
imageAlt: "A conceptual view of linearizing the product of N binary variables with an auxiliary variable z and linear constraints"
tags: ["Linearization", "Mixed-Integer Programming", "Modeling Techniques", "Pyomo", "OR-Tools"]
---

Often, partway through writing an optimization model, you run into a phrase. A phrase where two or more binary variables are multiplied together. For example, "this constraint is only active when both product A and product B are selected." Or even a binary variable multiplied by a continuous one, like "output power is only nonzero when the unit is on." Here's the problem: multiplying two decision variables makes the model nonlinear. MILP solvers can't handle this form directly. Fortunately, for these cases there are standard, proven linearization formulas.

## Why Do We Need Linearization at All?

A mixed-integer linear programming (MILP) solver is only comfortable with linear expressions. Weighted sums and differences of variables are no problem. But the moment two decision variables are multiplied together, the constraint or objective function becomes nonlinear. This means either you have to use a nonlinear solver, or you replace the product term with an auxiliary variable and a handful of linear constraints.

The second option is almost always better. MILP solvers are far more mature and faster than general-purpose nonlinear solvers. That's why learning these linearization formulas is one of the most widely used skills in mathematical modeling. If you're not yet familiar with the basic concept of modeling, see the note [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/).

## Why This Matters

This pattern shows up everywhere. In designing bundled discounts, a company like P&G faces exactly this decision. Should three specific products be offered together in a discount bundle or not? The discount is only active when all three products are selected at once, which is exactly the product of three binary variables.

The same pattern shows up differently in the power industry. A company like ABB, in distribution-grid projects, deals with exactly this kind of constraint. The power allocated to a feeder is only nonzero when that feeder is switched on and active. This is exactly the product of a binary variable (on or off) and a continuous variable (power value). Without proper linearization, these models either fail to solve at all or produce incorrect answers.

## Product of Two Binary Variables

Suppose $x$ and $y$ are two binary variables, and you want to define variable $z$ to equal their product.

$$
z = x \cdot y \qquad x,y \in \{0,1\}
$$

This relation is exactly equivalent to the following three linear constraints:

$$
z \le x, \qquad z \le y, \qquad z \ge x + y - 1
$$

The logic behind these three constraints is simple. The first two say $z$ can't be one unless both $x$ and $y$ are one. The third guarantees that when both are one, $z$ is forced to be one. You can test these three constraints against all four possible combinations of $x$ and $y$. In every one of the four cases, $z$ comes out exactly equal to $x \cdot y$.

A practical note: you don't need to define $z$ as binary. It's enough to define it as a continuous variable in the range $0 \le z \le 1$. When $x$ and $y$ are binary, these same three constraints automatically force $z$ to be zero or one. If either of them is zero, then $z \le 0$ and $z \ge 0$, so $z=0$. If both are one, then $z \le 1$ and $z \ge 1$, so $z=1$. This way, the model has fewer integer variables, and the solver doesn't need to branch on $z$. The result is a simpler model that usually solves faster.

![Linearizing the product of two binary variables x and y with an auxiliary variable z and three linear constraints](./linearizing-binary-products_mini.webp)

## Product of Three Binary Variables

Now suppose you have three binary variables $x$, $y$, and $w$. You want to define $z = x \cdot y \cdot w$. The previous pattern generalizes easily:

$$
z \le x, \qquad z \le y, \qquad z \le w, \qquad z \ge x + y + w - 2
$$

The same logic holds. The first three constraints don't let $z$ become one unless all three variables are one. The last constraint guarantees that when all three really are one, $z$ is forced to be one too.

![Linearizing the product of three binary variables x, y, and w with an auxiliary variable z and four linear constraints](./linearizing-binary-products-mid.webp)

## Product of N Binary Variables: The General Formula

This pattern generalizes to any number of binary variables. For $N$ binary variables $x_1,\dots,x_N$ and $z=\prod_{i=1}^{N} x_i$, the linearization constraints are written as:

$$
z \le x_i \qquad \forall i=1,\dots,N
$$

$$
z \ge \sum_{i=1}^{N} x_i - (N-1)
$$

The number of constraints grows linearly with $N$, not exponentially. This means that even for the product of dozens of binary variables, linearization is still completely practical and fast.

Here too, just like the two-variable case, $z$ can be defined as a continuous variable in the range $0 \le z \le 1$ instead of binary. Just don't forget the lower bound $z \ge 0$. Without it, when all the $x_i$ are zero, the lower constraint would allow $z$ to go negative.

![The general formula for linearizing the product of N binary variables with an auxiliary variable z](./linearizing-binary-products.webp)

## Product of a Binary Variable and a Continuous Variable

Another very common case is the product of a binary variable $b$ and a continuous variable $c$. The upper and lower bounds of $c$ are also known: $c_{\min} \le c \le c_{\max}$. We want to define $z = b \cdot c$.

$$
z \le c_{\max}\, b, \qquad z \ge c_{\min}\, b
$$

$$
z \le c - c_{\min}(1-b), \qquad z \ge c - c_{\max}(1-b)
$$

When $b=0$, the first two constraints pin $z$ to zero. The second two constraints also become inactive, since their right-hand sides are loose enough. When $b=1$, the first two constraints become inactive, and the second two force $z$ to equal exactly $c$. In the special case where $c_{\min}=0$, which is true in most real industrial problems, the formula reduces to two simpler constraints: $z \le c_{\max}\, b$ and $z \ge c - c_{\max}(1-b)$, along with $0 \le z \le c$.

![Linearizing the product of a binary variable b and a bounded continuous variable c with four linear constraints](./linearizing-binary-products-continious.webp)

## Room for Academic and Research Work

These formulas provide the tightest possible linearization; that is, the polyhedron they define is exactly the convex hull of the original problem. One important research direction is analyzing the tightness of these constraints compared to other methods like Big-M. Another direction generalizes to the case where both multiplied variables are continuous. There, McCormick envelopes must be used. In fact, the four constraints for the binary-times-continuous case are themselves a McCormick envelope; the difference is that because $b$ is binary, the result becomes exact. When both variables are continuous, this envelope is only a relaxation and isn't exact.

A third area examines how these constraints behave in combination with Constraint Programming (CP). Google's CP-SAT solver also offers a native `AddMultiplicationEquality` directive for multiplying binary variables. Comparing this directive's performance against a hand-written linear formulation is an interesting research direction for a paper or thesis.

## Implementation in Python

These linearizations can be implemented with any open-source MILP solver. The [PuLP](https://coin-or.github.io/pulp/) library is well-suited for writing these constraints quickly. The free [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solver handles these models quickly. If your problem is purely binary and logical, the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver in the [OR-Tools](https://developers.google.com/optimization) library is another option.

The initial skeleton for linearizing the product of two binary variables in PuLP looks like this:

```python
import pulp

model = pulp.LpProblem("Binary_Product_Linearization", pulp.LpMaximize)

x = pulp.LpVariable("x", cat="Binary")
y = pulp.LpVariable("y", cat="Binary")
z = pulp.LpVariable("z", lowBound=0, upBound=1)  # continuous; integrality follows from x and y

model += z <= x
model += z <= y
model += z >= x + y - 1

# Add the objective and the remaining constraints in the same way.
```

For the binary-times-continuous case, define `y` as `Continuous` with explicit upper and lower bounds. The `z` variable in the code above is already continuous; just drop its $[0,1]$ bound, since in this case $z$ can go up to $c_{\max}$ and the four constraints bound it themselves. Then replace the three constraints above with the four constraints introduced in the previous section.

Before trusting the final model, make sure to test a few values of $x$ and $y$ by hand. Confirm that $z$ comes out exactly equal to what you'd expect from the direct product in every case.

If you need guidance formulating or linearizing your own optimization model, the [consultation](/en/services/) page is a good place to start.

## Frequently Asked Questions

<h3>Do these constraints always make <i>z</i> exactly equal to the product?</h3>
<p>Yes; in every feasible solution where the binary variables are zero or one, <i>z</i> is exactly equal to the product, and this formulation isn't an approximation. Just keep two things in mind: if you defined <i>z</i> as continuous, add the constraint <i>z</i> ≥ 0 as well; and in the binary-times-continuous case, <i>c</i><sub>min</sub> and <i>c</i><sub>max</sub> must be valid bounds for <i>c</i>. In the linear relaxation, meaning when the solver temporarily treats the binaries as fractional, <i>z</i> isn't necessarily equal to the product; but these constraints form the convex hull of the product relation, i.e. the tightest possible linear relaxation, and that's exactly what helps solve speed. The tighter the bounds on <i>c</i>, the tighter this relaxation is.</p>

<h3>Why not just use Big-M instead of these constraints?</h3>
<p>For the product of two binary variables, this formula is itself a very precise version of Big-M. The real difference matters when a larger-than-necessary number is chosen for Big-M; that's when the solution becomes loose. For a closer comparison of these two approaches, see the note [only_enforce_if vs. Big-M](/en/notes/cpsat-only-enforce-if-vs-big-m/).</p>

<h3>Where should I start to learn this kind of modeling technique?</h3>
<p>The <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">optimization modeling</a> course teaches these techniques along with practical examples. For your own specific problem, you can also get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<h3>What if I have a product of more than a hundred binary variables?</h3>
<p>The general $N$-variable formula still works, because the number of constraints grows linearly. In practice, modern solvers handle this volume of constraints without any trouble.</p>

## Summary

The product of two, three, or $N$ binary variables, as well as the product of a binary and a continuous variable, can all be linearized. These formulas aren't just exact; they also keep the model within a MILP solver's comfort zone. Learning just these few formulas can turn many seemingly nonlinear models into a fully linear, solvable problem.
