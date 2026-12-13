---
title: "KKT Optimality Conditions: Why and How They Work"
description: "The Karush-Kuhn-Tucker (KKT) optimality conditions through five worked examples; from a simple quadratic problem to a trap that only occurs in nonconvex problems."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./kkt-conditions-examples_mini.webp"
minimalImageAlt: "Icon of a tangent point with two aligned gradient vectors on the boundary of a curve"
image: "./kkt-conditions-examples.webp"
imageAlt: "Geometric diagram of the KKT conditions with objective function level curves, a constraint boundary, and two aligned gradient vectors at the optimal point"
tags: ["Optimization", "KKT Conditions", "Nonlinear Optimization", "Optimization Tutorial", "Mathematical Programming"]
---

Every optimization solver, at the end of its run, hands you a number and a point. But how do we make sure that point is actually optimal? The mathematical answer to this question is the Karush-Kuhn-Tucker conditions, or KKT. These conditions are a formal certificate of optimality for every convex problem, and for many nonconvex problems as well.

In this note, you'll learn the KKT conditions through five complete examples. For each example, we write out all four conditions separately, then solve step by step. We start with a simple quadratic problem and end with a trap that only occurs in nonconvex problems.

## Why This Matters

Most engineers just look at the solver's output and trust it. But numerical solvers sometimes converge to a non-optimal point, especially in nonlinear, nonconvex problems. Knowing the KKT conditions lets you manually check the output of any model. That skill is exactly the difference between "blind trust" and "real understanding of the model."

A company like Siemens uses topology optimization of mechanical parts in its engineering design tools. These algorithms work in the background on exactly these KKT conditions. When the weight of a turbine blade or an aircraft body is minimized, the solver has to check the KKT conditions at every step. Without these conditions, there's no way to even know where the algorithm should converge.

The same logic applies in machine learning. Support Vector Machines, or SVMs, are trained by directly solving the KKT conditions. If you pursue mathematical modeling seriously, you'll see these conditions again sooner or later.

![Both points satisfy the optimality conditions, but only one is actually optimal, because a feasible direction of descent still remains](./kkt-conditions-examples-mid.webp)

## Standard Form: A Prerequisite for Writing KKT

Before writing the KKT conditions, every problem has to be converted to a standard form. There are two fixed rules that should never be forgotten.

The first rule is the form of inequality constraints. Every inequality constraint must always be written as less-than-or-equal, i.e. $g(x)\le0$. If a constraint is given as $g(x)\ge0$, we multiply it by negative one. For example, the constraint $x\ge1$ should be written as $1-x\le0$, not any other way.

The second rule is the form of the objective function. The objective function must always be in minimization form. If the original problem was maximization, $\max f(x)$, we convert it to $\min\,(-f(x))$, since the maximum of $f$ is exactly the negative of the minimum of $-f$.

The reason for these two rules is simple. Dual feasibility — non-negativity of each inequality constraint's multiplier — is only valid once every constraint is written in exactly this standard form. Forgetting this conversion flips the sign of the multiplier. This simple mistake alone can incorrectly reject a genuinely optimal point.

## The Four KKT Conditions

Once converted to standard form, the general problem is always written as:

$$
\begin{aligned}
\min_{x} \quad & f(x)\\
\text{s.t.} \quad & g(x) \le 0\\
& h(x) = 0
\end{aligned}

$$

Here, $g(x)\le0$ is shorthand for $m$ inequality constraints $g_i(x)\le0$, and $h(x)=0$ is shorthand for $p$ equality constraints $h_j(x)=0$. By this note's convention, each inequality constraint gets a multiplier $\mu_i \ge 0$. Each equality constraint gets a free multiplier $\lambda_j$. The Lagrangian function for this problem is:

$$
\begin{aligned}
&
L(x,\mu,\lambda) = f(x) + \sum_{i=1}^{m}\mu_i\, g_i(x)\\
&+\,\sum_{j=1}^{p}\lambda_j\, h_j(x)

\end{aligned}
$$

A point $x^*$ satisfies the KKT conditions if the following four sets of conditions hold simultaneously.

$$

\nabla f(x^*) + \sum_{i=1}^{m}\mu_i \nabla g_i(x^*) + \sum_{j=1}^{p}\lambda_j \nabla h_j(x^*) = 0

$$

This first condition is called stationarity. It says that at the optimal point, the gradient of the objective function is exactly canceled out by a combination of the constraints' gradients. This is exactly what you saw in the image at the top of this note; the two gradient vectors become aligned at the optimal point.

$$

g_i(x^*)\le 0,\qquad h_j(x^*)=0 \qquad \forall i,j

$$

The second condition is primal feasibility. The point must respect all of the problem's original constraints.

$$

\mu_i \ge 0 \qquad \forall i

$$

The third condition is dual feasibility. Only inequality constraints get non-negative multipliers, since the standard form has already fixed the direction of the inequality.

$$

\mu_i\, g_i(x^*) = 0 \qquad \forall i

$$

The fourth condition is complementary slackness. For every inequality constraint, either the constraint itself is active or its multiplier is zero — never both nonzero at the same time. These exact four conditions are the backbone of the five examples below.

## Example 1: One Active Inequality Constraint

Find the closest point to $(3,2)$ subject to $x+y\le4$ and $x,y\ge0$. The unconstrained point $(3,2)$ itself has $x+y=5$, so it isn't feasible.

$$
\begin{aligned}
\min_{x,y}\ (x-3)^2+(y-2)^2\\
&\text{s.t.}\quad x+y\le4\ (\mu_1),\quad x\ge0\ (\mu_2),\quad y\ge0\ (\mu_3)
\end{aligned}
$$

$$

L = (x-3)^2+(y-2)^2+\mu_1(x+y-4)-\mu_2x-\mu_3y

$$

**1. Stationarity:**

$$

2(x-3)+\mu_1-\mu_2=0,\qquad 2(y-2)+\mu_1-\mu_3=0

$$

**2. Primal feasibility:**

$$

x+y\le4,\qquad x\ge0,\qquad y\ge0

$$

**3. Dual feasibility:**

$$

\mu_1\ge0,\qquad \mu_2\ge0,\qquad \mu_3\ge0

$$

**4. Complementary slackness:**

$$

\mu_1(x+y-4)=0,\qquad \mu_2x=0,\qquad \mu_3y=0

$$

**How we solve it:** Since the unconstrained point lies in the positive $x,y$ region, we assume $x,y>0$, so $\mu_2=\mu_3=0$. We also assume the constraint $x+y\le4$ is active. With these two assumptions, stationarity gives $x-3=y-2$, i.e. $x=y+1$. Substituting into $x+y=4$ gives $y=1.5$ and $x=2.5$. Then $\mu_1=6-2x=1$.

Now we verify all four conditions with these numbers. Primal feasibility holds since $2.5+1.5=4$ and both variables are positive. Dual feasibility holds since $\mu_1=1\ge0$. Complementary slackness holds since the active constraint has a positive multiplier and the inactive constraints have multiplier zero. Since the objective function is convex and the constraints are linear, this point is the global optimum, with $f^*=0.5$.

## Example 2: KKT Conditions for a Linear Problem

In a three-node network $S$, $A$, and $T$, the cost of edge $S\to A$ is 2, edge $A\to T$ is 3, and the direct edge $S\to T$ is 7. The goal is to find the shortest path from $S$ to $T$.

$$

\min\ 2y_{SA}+3y_{AT}+7y_{ST}

$$

$$
\begin{aligned}
&\text{s.t.}\quad \underbrace{y_{SA}+y_{ST}=1}_{(\lambda_S)},\\
&\underbrace{y_{SA}-y_{AT}=0}_{(\lambda_A)},\\
&\underbrace{y_{AT}+y_{ST}=1}_{(\lambda_T)},\\
&y\ge0\ (\mu_{SA},\mu_{AT},\mu_{ST})
\end{aligned}
$$

$$
\begin{aligned}
&
L=2y_{SA}+3y_{AT}+7y_{ST}+\lambda_S(y_{SA}+y_{ST}-1)+\lambda_A(y_{AT}-y_{SA})\\
&+\,\lambda_T(1-y_{AT}-y_{ST})-\mu_{SA}y_{SA}-\mu_{AT}y_{AT}-\mu_{ST}y_{ST}

\end{aligned}
$$

**1. Stationarity** (for each edge $(i,j)$, its multiplier works out to $c_{ij}+\lambda_i-\lambda_j-\mu_{ij}=0$):

$$

2+\lambda_S-\lambda_A-\mu_{SA}=0,\qquad 3+\lambda_A-\lambda_T-\mu_{AT}=0,\qquad 7+\lambda_S-\lambda_T-\mu_{ST}=0

$$

**2. Primal feasibility:**

$$

y_{SA}+y_{ST}=1,\qquad y_{SA}-y_{AT}=0,\qquad y_{AT}+y_{ST}=1,\qquad y\ge0

$$

**3. Dual feasibility:**

$$

\mu_{SA}\ge0,\qquad \mu_{AT}\ge0,\qquad \mu_{ST}\ge0

$$

**4. Complementary slackness:**

$$

\mu_{SA}y_{SA}=0,\qquad \mu_{AT}y_{AT}=0,\qquad \mu_{ST}y_{ST}=0

$$

**How we solve it:** The three flow-balance equations are linearly dependent, so we take one as a reference: $\lambda_S=0$. We guess that the path $S\to A\to T$ is optimal, i.e. $y_{SA}=y_{AT}=1$ and $y_{ST}=0$. Since $y_{SA}>0$, complementary slackness forces $\mu_{SA}=0$. Substituting into the first equation gives $\lambda_A=2$.

Since $y_{AT}>0$ too, likewise $\mu_{AT}=0$. The second equation with this value gives $\lambda_T=5$. Now we compute $\mu_{ST}$ from the third equation: $\mu_{ST}=7+0-5=2$. This number is non-negative, so dual feasibility holds and the solution is confirmed.

## Example 3: Combining an Equality and an Inequality Constraint

Consider minimizing $x^2+y^2$ subject to the equality constraint $x+2y=6$ and the inequality constraint $x\ge1$.

$$

\min_{x,y}\ x^2+y^2\quad\text{s.t.}\quad \underbrace{x+2y=6}_{(\lambda)},\qquad \underbrace{x\ge1}_{(\mu)}

$$

$$

L=x^2+y^2+\lambda(x+2y-6)+\mu(1-x)

$$

**1. Stationarity:**

$$

2x+\lambda-\mu=0,\qquad 2y+2\lambda=0

$$

**2. Primal feasibility:**

$$

x+2y=6,\qquad x\ge1

$$

**3. Dual feasibility:**

$$

\mu\ge0

$$

**4. Complementary slackness:**

$$

\mu(1-x)=0

$$

**How we solve it:** First, assume the inequality constraint is active, i.e. $x=1$. From the equality constraint, $y=2.5$. From the second stationarity equation, $\lambda=-2.5$. Substituting into the first stationarity equation gives $\mu=2(1)+(-2.5)=-0.5$. This number is negative and violates dual feasibility, so this assumption is rejected.

Now assume the inequality constraint is inactive, i.e. $\mu=0$. Stationarity gives $x=-\lambda/2$ and $y=-\lambda$. Substituting into the equality constraint gives $-\lambda/2-2\lambda=6$, i.e. $\lambda=-2.4$. From this, $x=1.2$ and $y=2.4$. Since $x=1.2\ge1$, primal feasibility holds too. This example shows you shouldn't guess which constraint is active; each assumption has to be checked against all four conditions. The objective function's value at this point is 7.2.

## Example 4: Two Simultaneously Active Constraints

Consider minimizing the distance to the point $(4,4)$ subject to the two constraints $x+y\le4$ and $x\le1$.

$$

\min_{x,y}\ (x-4)^2+(y-4)^2\quad\text{s.t.}\quad \underbrace{x+y\le4}_{(\mu_1)},\quad \underbrace{x\le1}_{(\mu_2)}

$$

$$

L=(x-4)^2+(y-4)^2+\mu_1(x+y-4)+\mu_2(x-1)

$$

**1. Stationarity:**

$$

2(x-4)+\mu_1+\mu_2=0,\qquad 2(y-4)+\mu_1=0

$$

**2. Primal feasibility:**

$$

x+y\le4,\qquad x\le1

$$

**3. Dual feasibility:**

$$

\mu_1\ge0,\qquad \mu_2\ge0

$$

**4. Complementary slackness:**

$$

\mu_1(x+y-4)=0,\qquad \mu_2(x-1)=0

$$

**How we solve it:** The unconstrained point $(4,4)$ violates both constraints, so we have to guess which constraint, or constraints, are active. Assuming "neither is active" gives $x=y=4$, which violates primal feasibility. Assuming "only $x+y\le4$ is active" gives $x=y=2$, which violates $x\le1$. Assuming "only $x\le1$ is active" gives $x=1,\,y=4$, which violates $x+y\le4$.

The only remaining assumption is that both constraints are active at once. With $x=1$ and $x+y=4$, we get $y=3$. From the second stationarity equation, $\mu_1=2(4-3)=2$. From the first stationarity equation, $\mu_2=2(4-1)-\mu_1=6-2=4$. Both multipliers are non-negative, so dual feasibility holds. This example shows that when the target is far from the feasible region, the solution usually lands on the corner where several constraints intersect. The objective function's value is 10.

## Example 5: A Trap That Only Occurs in Nonconvex Problems

Consider minimizing $(x-2)^2-(y-1)^2$ subject to $x+y\le3$ and $x,y\ge0$. This objective function is concave in the $y$ direction, so the whole problem is nonconvex.

$$
\begin{aligned}
\min_{x,y}\ (x-2)^2-(y-1)^2\\
&\text{s.t.}\quad \underbrace{x+y\le3}_{(\mu_1)},\quad \underbrace{x\ge0}_{(\mu_2)},\quad \underbrace{y\ge0}_{(\mu_3)}
\end{aligned}
$$

$$

L=(x-2)^2-(y-1)^2+\mu_1(x+y-3)-\mu_2x-\mu_3y

$$

**1. Stationarity:**

$$

2(x-2)+\mu_1-\mu_2=0,\qquad -2(y-1)+\mu_1-\mu_3=0

$$

**2. Primal feasibility:**

$$

x+y\le3,\qquad x\ge0,\qquad y\ge0

$$

**3. Dual feasibility:**

$$

\mu_1\ge0,\qquad \mu_2\ge0,\qquad \mu_3\ge0

$$

**4. Complementary slackness:**

$$

\mu_1(x+y-3)=0,\qquad \mu_2x=0,\qquad \mu_3y=0

$$

**How we solve it:** First, let's test the point $(2,0)$. Here $y=0$ is active, and $x+y=2<3$ and $x=2>0$ are inactive, so $\mu_1=\mu_2=0$. The first stationarity equation gives $\mu_2=2(0)=0$, which is consistent. The second stationarity equation gives $\mu_3=2-0=2$, which is non-negative. All four conditions hold, and the objective function's value is negative one.

Now let's test the point $(2,1)$; this is exactly the unconstrained critical point of the objective function. Here $x+y=3$ is active and $x,y>0$ are inactive. Both stationarity equations simultaneously give $\mu_1=0$, meaning the constraint is active but its multiplier is zero. This is called a degenerate case, and it still satisfies all four conditions, with an objective function value of zero.

Two different points both satisfy all four KKT conditions, but only one is actually optimal. At the second point, if we decrease $y$ slightly while staying in the feasible region, the objective function value decreases further. So this point isn't even a local minimum; it's a saddle point that happens to sit on the boundary. The image in the middle of this note shows exactly this difference. The lesson from this example is simple: in convex problems, every KKT point is the global optimum. In nonconvex problems, you have to compare points against each other, or also check second-order conditions.

## Room for Academic and Research Work

The KKT conditions are themselves a classical result, but their modern applications still have a lot of room for research. One active direction is constraint qualifications. Sometimes even at the optimal point, KKT doesn't hold unless these qualifications are also met.

Another direction is converting bilevel problems into a single-level problem using these same KKT conditions. This approach is called MPEC in the literature. Its main challenge is linearizing the complementary-slackness constraint with a binary variable and a large number $M$. Choosing this number incorrectly can completely ruin the solution.

If your optimization model finds no feasible point at all, the KKT conditions aren't even defined. The note on [why is my optimization model infeasible?](/en/notes/infeasible-model-diagnosis/) looks at exactly this case. For multi-objective problems too, the [epsilon-constraint](/en/notes/epsilon-constraint-bi-objective/) method uses this same logic of inequality constraints and their multipliers.

## Implementation in Python

The good news is that the KKT conditions can be checked both symbolically and numerically in Python. No expensive commercial software is needed.

For symbolically solving the stationarity equations, the [SymPy](https://www.sympy.org/) library is a great fit. You can define the equations exactly like the examples above, and SymPy will solve them for you. This approach is great for learning and manually checking small problems.

For numerically solving larger nonlinear problems, the [Pyomo](https://www.pyomo.org/) library together with the open-source [IPOPT](https://coin-or.github.io/Ipopt/) solver is the standard option. IPOPT works based on the interior-point method, which is itself a version of iteratively solving the KKT conditions. For smaller problems, SciPy's `scipy.optimize.minimize` module with the SLSQP method also works well.

After solving the model, you can get the KKT multipliers from the solver's output. In Pyomo, these multipliers are available through the `Suffix` extension named `dual`. Checking these multipliers is exactly what we did by hand in the examples above; this time, the solver does it for you. The course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling in optimization</a> teaches this kind of sensitivity analysis and multiplier interpretation with complete examples.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>What's the difference between KKT conditions and classical Lagrange multipliers?</h3>
<p>Classical Lagrange multipliers are only defined for equality constraints. The KKT conditions extend the same idea to inequality constraints too, and add the complementary slackness condition. That's why KKT is called the generalization of Lagrange.</p>

<h3>Where should I start to practically learn mathematical modeling and sensitivity analysis?</h3>
<p>The course <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Mathematical Modeling in Optimization</a> teaches exactly these fundamentals, including the KKT conditions and interpreting dual multipliers, with hands-on examples.</p>

<h3>What should I do if my model doesn't reach the KKT conditions or doesn't converge?</h3>
<p>This usually comes down to the model's nonconvex structure, the choice of starting point, or a violated constraint qualification. To carefully review your own model and fix this issue, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">the services page</a>.</p>
