---
title: "only_enforce_if vs. Big-M: Which Is Better?"
description: "Comparing two ways of expressing a conditional constraint in integer optimization: the classic Big-M technique versus CP-SAT's only_enforce_if, and the hidden danger of picking the wrong M."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./cpsat-only-enforce-if-vs-big-m_mini.webp"
minimalImageAlt: "A simple icon of an on/off switch for conditionally activating a constraint"
image: "./cpsat-only-enforce-if-vs-big-m.webp"
imageAlt: "A visual comparison of two ways to conditionally activate a constraint: adding a large number M versus a clean logical switch"
tags: ["Optimization", "CP-SAT", "OR-Tools", "Mixed-Integer Programming", "Modeling Techniques"]
---

Suppose you have a constraint that should only hold sometimes. For example, "if this power generation unit is on, its output must not exceed its capacity limit." When the unit is off, this constraint doesn't mean anything at all. This pattern, a conditional constraint, is one of the most common needs in integer optimization. There are two main ways to express it. One is the classic Big-M trick, found in almost every linear programming textbook. The other is the `only_enforce_if` directive in Google's CP-SAT solver. These two approaches, despite reaching the same result, differ enormously in risk and precision.

## Why This Matters

A company like Siemens Energy has thousands of conditional constraints of exactly this type when modeling unit commitment scheduling for power generation. Every unit has a binary on/off variable, and the capacity constraint should only apply when the unit is on. If the M value is chosen incorrectly in these models, the outcome is bad. Either an incorrect solution is produced, or the model takes hours to solve. At industrial scale, this mistake can mean millions of dollars in bad planning costs.

## Mathematical Formulation: The Big-M Method

Suppose the binary variable $y$ indicates whether a constraint is active. The linear expression $a^\top x \le b$ should only hold when $y=1$. The Big-M method writes this as:

$$
a^\top x \le b + M (1 - y)

$$

When $y=1$, the term $M(1-y)$ becomes zero and the original constraint holds. When $y=0$, the right-hand side grows by $M$. If $M$ is large enough, the constraint becomes effectively inactive. This is exactly where the problem lies: the phrase "large enough" is a manual judgment call, not a mathematical fact.

If $M$ is chosen smaller than necessary, some correct solutions are incorrectly ruled out as infeasible. This is a subtle bug, and it usually only shows up when $y=0$. If $M$ is chosen much larger than necessary, the model still produces correct answers. But its linear relaxation (LP relaxation) becomes so loose that the solver spends a long time proving optimality.

## A Second Formulation: Reification in CP-SAT

The CP-SAT solver has a native mechanism for exactly this need, called reification. Instead of adding a large number, the constraint is tied directly to a logical variable:

$$

(a^\top x \le b) \iff \text{enforced when } y=1

$$

In code, this is exactly one line: `model.add(expr <= b).only_enforce_if(y)`. When $y$ is zero, the solver ignores the constraint entirely, with no large number entering the model at all. There's no parameter to tune, and no risk of choosing the wrong bound.

An important point is that `only_enforce_if` creates, by default, only a "half-reification." It enforces the constraint when $y=1$, but says nothing about the case $y=0$. For full reification, the variable must be exactly equivalent to the relation holding. To achieve this, the constraint is written once for $y$ and once for its negation. This small difference can completely change the outcome in large models.

## Which Method Should You Choose?

If you're using CP-SAT, `only_enforce_if` is almost always the better choice. But this directive is specific to CP-SAT. Classic mixed-integer programming solvers don't have this capability in the same form. Examples are [CBC](https://github.com/coin-or/Cbc) and [HiGHS](https://highs.dev/), used in [Pyomo](https://www.pyomo.org/); these solvers still need Big-M. Some commercial solvers like Gurobi and CPLEX have native indicator constraints that behave similarly to reification. But this is the exception, not the rule. The note [three practical ways to use solvers in Pyomo](/en/notes/pyomo-solvers/) introduces these solvers. Reading it shows just how much the choice of solver affects how you write a model.

![A visual comparison of the effect of a small, suitable, and large M on a model's correctness and speed](./cpsat-only-enforce-if-vs-big-m-mid.webp)

## Room for Academic and Research Work

Tightening the Big-M is itself an independent research area in integer optimization. The goal is to find the smallest valid $M$ for each constraint, instead of a single conservative constant for the whole model. This problem calls for sensitivity analysis and auxiliary linear programming for each constraint.

Another research angle is an empirical comparison of the dual bound (LP bound) strength between the Big-M formulation and the indicator-constraint-based formulation. This comparison shows why some mathematically equivalent models differ in solve speed by several orders of magnitude. The note [diagnosing an infeasible model](/en/notes/infeasible-model-diagnosis/) also touches on this topic.

## Implementation in Python

Fortunately, testing both methods on a small example takes only a few minutes. In this example we use Google's [OR-Tools](https://developers.google.com/optimization) and its CP-SAT module, since `only_enforce_if` is implemented directly in this library.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
y = model.new_bool_var("unit_on")
power = model.new_int_var(0, 1000, "power")

# only_enforce_if method: no magic number at all
model.add(power <= 300).only_enforce_if(y)

# The remaining on/off constraints, startup cost, and objective
# function are added the same way.
```

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>Is Big-M always wrong?</h3>
<p>No. When the problem's true bound is known, Big-M works correctly and efficiently. The problem only starts when that bound is guessed.</p>

<h3>How do I know if my model is suffering from Big-M?</h3>
<p>If your solver spends a lot of time proving optimality but finds near-optimal solutions quickly, loose Big-M bounds are one of the first suspects. The <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">foundations of mathematical modeling and optimization with Python</a> course also covers this kind of diagnosis.</p>

<h3>Which method should I use for my own specific model?</h3>
<p>This depends on your solver and model size, and usually needs a closer look. You can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation page</a> for this.</p>
