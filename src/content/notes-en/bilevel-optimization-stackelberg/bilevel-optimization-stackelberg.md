---
title: "Bilevel Optimization: A Leader-Follower Example and the KKT Conditions"
description: "A step-by-step walkthrough of bilevel optimization through a complete leader-follower example, solved both with the reaction function and by substituting in the KKT conditions."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./bilevel-optimization-stackelberg_mini.webp"
minimalImageAlt: "Symbol of two decision-makers at two levels, with an arrow showing the lower level's reaction feeding back to the upper level"
image: "./bilevel-optimization-stackelberg.webp"
imageAlt: "Geometric diagram of the leader-follower relationship in bilevel optimization, with a back-and-forth arrow between the two decision levels"
tags: ["Bilevel Optimization", "KKT Conditions", "Stackelberg Game", "Leader-Follower", "Mathematical Programming"]
---

Sometimes a single decision isn't enough, because another player moves after you and reacts. Bilevel optimization is built for exactly this situation. In this note, we solve a complete leader-follower example with two different methods.

## Why This Matters

In ordinary optimization, a single decision-maker faces one set of constraints. But in many real problems, two decision-makers with different interests sit at two levels. The upper level, or leader, moves first. The lower level, or follower, sees the leader's decision and picks its own best response. The leader has to anticipate that response in advance, or its decision turns out wrong.

Google's research teams use exactly this structure in automated neural architecture search, or NAS. The upper level tunes the architecture's hyperparameters, and the lower level trains the network's weights on the data. These two problems are intertwined and can't be solved apart from each other. Government road-toll pricing is another, more classic example. The government sets the toll rate, and drivers, seeing that rate, choose their route.

## Problem Formulation

The lower level, or follower, picks a value of $y$ for whatever fixed $x$ the leader has chosen. It wants to get as close as possible to its own ideal point $y=2$, but without exceeding the given ceiling.

$$
\min_{y}\ (y-2)^2 \quad \text{s.t.}\quad y\le x,\quad y\ge0

$$

The upper level, or leader, wants the final pair $(x,y)$ to be as close as possible to the point $(1,3)$, subject to $0\le x\le4$.

$$
\begin{aligned}
\min_{x}\ (x-1)^2+(y-3)^2\\
&\text{s.t.}\quad 0\le x\le4,\quad y\in\arg\min(\text{follower problem})
\end{aligned}
$$

![Two different paths to solving the bilevel optimization problem that both arrive at exactly the same optimal point](./bilevel-optimization-stackelberg-mid.webp)

The key point is that the leader cannot choose $y$ directly. It can only influence the follower's decision by choosing $x$. This dependency is exactly what separates bilevel optimization from an ordinary optimization problem.

## Method 1: The Reaction Function

Since the follower's problem has only one variable, we can derive its reaction directly. The function $(y-2)^2$ is decreasing up to $y=2$, so the follower always wants to get as close to 2 as it possibly can. If $x\ge2$, the ceiling doesn't get in the way and the follower picks $y^*=2$. If $x<2$, the follower is forced to take the largest value it's allowed, $y^*=x$.

$$

y^*(x)=\begin{cases}x & 0\le x<2\\2 & 2\le x\le4\end{cases}

$$

Now we substitute this reaction function into the leader's objective. For $x\in[2,4]$, the objective becomes $(x-1)^2+1$, which is increasing, so its minimum occurs at $x=2$ with a value of 2. For $x\in[0,2)$, the objective becomes $(x-1)^2+(x-3)^2$, which is decreasing, and it gets smaller the closer $x$ gets to 2. Both intervals converge exactly at $x^*=2,\ y^*=2$, with optimal value $F^*=2$.

## Method 2: Substituting the KKT Conditions

The reaction-function method only works for simple follower problems. In practice, the standard approach is to replace the follower's problem with its optimality conditions. These are exactly the [KKT conditions](/en/notes/kkt-conditions-examples/) you saw in the previous note. Since the follower's problem here is convex, this substitution is exact.

$$

L=(y-2)^2+\mu_1(y-x)-\mu_2y

$$

The follower problem's four KKT conditions, with $\mu_1$ for the constraint $y\le x$ and $\mu_2$ for the constraint $y\ge0$, are as follows.

$$

2(y-2)+\mu_1-\mu_2=0

$$

$$

y\le x,\qquad y\ge0

$$

$$

\mu_1\ge0,\qquad \mu_2\ge0

$$

$$

\mu_1(y-x)=0,\qquad \mu_2y=0

$$

Now we write the leader's problem using these four conditions instead of the whole follower problem. This type of problem is called a Mathematical Program with Complementarity Constraints, or MPCC.

$$
\begin{aligned}
\min_{x,y,\mu_1,\mu_2}\ (x-1)^2+(y-3)^2\\
&\text{s.t.}\quad \text{the four conditions above},\quad 0\le x\le4
\end{aligned}
$$

To solve this problem, each case of complementary slackness must be examined separately. If both multipliers are zero, stationarity gives $y=2$, which requires primal feasibility $x\ge2$. In this case, the leader's objective is minimized at $x=2$, with a value of 2. If only $\mu_1$ is positive, the constraint $y=x$ is active and stationarity gives $\mu_1=4-2x$. This value stays positive only for $x<2$, and the leader's objective is again minimized as $x\to2$. The case where $\mu_2$ is active turns out inconsistent too, because stationarity gives it a negative value. Both valid cases converge exactly to the same point, $x^*=2,\ y^*=2$ — precisely the answer the first method also gave.

## When Is Substituting KKT Valid?

Replacing the lower level with its KKT conditions isn't just a computational trick. Several precise conditions have to hold for the resulting single-level problem to truly remain equivalent to the original bilevel problem.

The first condition is convexity of the lower-level problem with respect to $y$. For every fixed $x$ the leader chooses, the follower's objective function must be convex in $y$. Its feasible region must also remain convex, meaning the inequality constraints are convex and the equality constraints are linear. This condition guarantees that any point satisfying KKT is genuinely the follower's global optimum, not just a stationary point — exactly what you saw in the fifth example of [the KKT conditions](/en/notes/kkt-conditions-examples/) note, where a saddle point also satisfied all four conditions without actually being optimal. If this happens at the lower level, substituting KKT accepts points as the "follower's best response" that aren't optimal at all.

The second condition is that a constraint qualification holds for every possible $x$. The KKT conditions are only a necessary condition for optimality when something like LICQ, MFCQ, or the Slater condition holds. If this condition is violated, the follower may reach an optimal solution that no multipliers $\mu,\lambda$ satisfy. In that case, substituting KKT loses that valid solution, and the resulting single-level problem ends up ignoring part of the leader's valid solution space.

The third condition is uniqueness of the follower's solution, or accepting the optimistic interpretation. If, for a fixed $x$, the follower has several equally good optimal solutions, the KKT conditions allow all of them simultaneously. In that case, the leader's problem implicitly gets to pick whichever of those solutions is best for itself. This is called the optimistic bilevel optimization case. The opposite case also exists: perhaps the follower picks the worst solution for the leader, the pessimistic case. There, a simple KKT substitution isn't enough, and a different formulation is needed.

A final important point: even when all three conditions above hold, the resulting single-level problem is itself still non-convex. Complementarity constraints such as $\mu_i g_i(x,y)=0$ are inherently nonlinear. Typically, nowhere in this problem — called an MPCC — does a standard constraint qualification such as MFCQ hold. So even though the rewriting itself is correct, solving it numerically requires specialized methods. Examples include smoothing the complementarity constraint with the Scholtes approach, or using dedicated MPCC solvers rather than handing it directly to an ordinary NLP solver.

There is one special, simpler case: when the follower's problem is itself a linear program, or LP. In that case, instead of writing out all four KKT conditions in full, you can use the strong-duality theorem instead. It's enough to state that the primal objective value equals the dual objective value. This formulation is equivalent to KKT, but is sometimes easier to implement.

This substitution becomes entirely ineffective in one case: when the lower-level variable $y$ is integer or binary — that is, when the follower's problem is itself a combinatorial problem. In that case, the KKT conditions aren't even defined, since they rely on differentiability of the objective function and constraints. For such problems, you need other methods for integer bilevel optimization.

## Python Implementation

For larger problems where the reaction function can't be written by hand, the MPCC problem has to be solved directly with a solver. Here's how the general skeleton of such a model starts in Pyomo.

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.x = pyo.Var(bounds=(0, 4))
model.y = pyo.Var(bounds=(0, None))
model.mu1 = pyo.Var(bounds=(0, None))
model.mu2 = pyo.Var(bounds=(0, None))

model.obj = pyo.Objective(expr=(model.x - 1)**2 + (model.y - 3)**2)
model.stationarity = pyo.Constraint(
    expr=2 * (model.y - 2) + model.mu1 - model.mu2 == 0
)
model.follower_feasible = pyo.Constraint(expr=model.y <= model.x)

# The complementarity constraints mu1*(y-x)=0 and mu2*y=0 are usually added
# to the model via an auxiliary big-M variable or a nonlinear formulation;
# the rest of the model is completed the same way.
```

This code is only the initial skeleton, not a complete, ready-to-run implementation. The complementarity-constraints section needs a more precise formulation depending on the solver you choose.

## Summary and Final Verification

The final solution to this bilevel problem is $x^*=2$, $y^*=2$, $\mu_1^*=0$, $\mu_2^*=0$, and $F^*=2$. To be sure, let's check all four KKT conditions exactly at this point.

At this point, the constraint $y\le x$ holds with equality, since $y^*=x^*=2$. The constraint $y\ge0$ is inactive, since $y^*=2$ is nonzero. Because $y^*\ne0$, complementary slackness forces $\mu_2^*=0$ on the second constraint. Stationarity gives $2(y^*-2)+\mu_1^*-\mu_2^*=0$; since $y^*-2=0$, this equation simplifies to $\mu_1^*=\mu_2^*=0$.

$$

2(y^*-2)+\mu_1^*-\mu_2^*=2(0)+0-0=0

$$

Primal feasibility holds since $y^*=2\le x^*=2$ and $y^*=2\ge0$. Dual feasibility holds too, since both multipliers are non-negative. Complementary slackness holds since $\mu_1^*(y^*-x^*)=0\times0=0$ and $\mu_2^*y^*=0\times2=0$. This case, where a constraint is active but its multiplier is zero, is called degenerate.

For independent verification, let's solve the follower's problem again at $x^*=2$. The unconstrained minimum of $(y-2)^2$ occurs at $y=2$, which itself lies inside the allowed range $0\le y\le2$. So $y^*=2$ really is the follower's best response, not just a guess. The leader's final objective value is then:

$$

F(x^*,y^*)=(2-1)^2+(2-3)^2=1+1=2

$$

This value was obtained independently and identically from both solution methods. So the point $(x^*,y^*)=(2,2)$ with $F^*=2$ is the problem's final, definitive solution.

## Room for Academic and Research Work

Bilevel optimization is one of the most active research areas in mathematical optimization. One important direction is designing more efficient numerical methods for large-scale MPCC problems, since complementarity constraints are inherently non-convex. Another direction is generalizing this framework beyond two decision levels, such as in multi-tier supply chains. Combining bilevel optimization with machine learning, especially in automatic hyperparameter tuning, is also a growing area.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Can every bilevel problem be solved by substituting KKT?</h3>
<p>This method is only exact when the lower-level problem is convex with respect to its own variable. To learn the formulation of these conditions in more depth, see the <a style="color:#2563EB; font-weight:bold;" href="/courses/optimization-modeling/" hreflang="fa">optimization modeling course</a>.</p>

<h3>Why is the resulting MPCC problem non-convex even though both levels are convex?</h3>
<p>Because complementarity constraints such as $\mu_1(y-x)=0$ are a product of two variables set to zero, not a simple linear or convex constraint. This is exactly what makes solving these problems harder than an ordinary convex program.</p>

<h3>What should I do if my model doesn't converge like this in practice?</h3>
<p>MPCC problems are sensitive to the starting point and solution method. For a closer look at your own model, you can get <a style="color:#2563EB; font-weight:bold;" href="/en/services/">specialized consulting help</a>.</p>
