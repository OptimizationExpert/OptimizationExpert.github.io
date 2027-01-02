---
title: "Predict-then-Optimize in Python: Forecast to Decision"
description: "A practical guide to Predict-then-Optimize in Python: how demand forecasts from machine learning feed into an optimization model, with math and code."
pubDate: 2027-01-01
author: "dr-soroudi"
minimalImage: "./predict-then-optimize-python-en_mini.webp"
minimalImageAlt: "Minimal icon showing demand forecasting feeding into an optimization model"
image: "./predict-then-optimize-python-en.webp"
imageAlt: "Conceptual diagram of the Predict-then-Optimize pipeline from historical data to the final optimal decision"
tags: ["Optimization", "Predict-then-Optimize", "Machine Learning", "Supply Chain", "OR-Tools", "Decision Making Under Uncertainty"]
relatedCourses: ["vrp-python", "uncertainty-modeling"]
relatedNotes: ["uncertainty-modeling-note", "stochastic-supply-chain-design", "pareto-frontier-generation-python"]
hubCluster: techniques
---

Many real-world optimization problems depend on one or more uncertain parameters. Future customer demand or travel time between two points are typical examples. The common approach is to first forecast that parameter with a machine learning model. The predicted value is then fed into the optimization model as if it were a certain number. This two-step approach is called Predict-then-Optimize. This article walks through how it works, and where it gets subtle.

The key point is that this simple approach does not always yield the best decision. A model that only minimizes a statistical error, like mean squared error, does not necessarily lead to the best final decision. The reason is that not all forecast errors matter equally for the decision. A small error in a sensitive spot can raise the decision's cost far more than a large error somewhere unimportant. That distinction is exactly what the rest of this article explores.

## Why This Matters

This gap matters a great deal in practice. Industries with perishable goods or limited shipping capacity are highly sensitive to decision quality. A company like Danone France, shipping dairy products daily to thousands of stores, faces exactly this challenge. Every day it must send the right volume to every store. The exact demand at each store is not known in advance. If a shipment is too small, the store runs out and sales are lost. If it is too large, perishable stock gets returned or thrown away.

For this reason, forecast accuracy alone is not enough. A model with a lower overall error may concentrate its errors on high-cost stores. Such a model can be worse in practice than one with higher overall error spread more evenly. As discussed in [uncertainty modeling in optimization](/notes/uncertainty-modeling-note/), decision-making under uncertainty needs more than raw statistical accuracy. What matters is the quality of the final decision, not the accuracy of the intermediate forecast.

## Problem Framework

The general Predict-then-Optimize framework can be summarized in two steps. The first step is a prediction model $f_\theta$. This model uses input features $z$, such as day of week, sales history, or weather, to estimate the uncertain parameter $\hat c = f_\theta(z)$. The second step is an optimization model. It takes $\hat c$ as a deterministic input and produces the decision $x^*(\hat c)$.

In practice, the ultimate measure of success is not forecast error, but the real cost of that decision. This cost is computed by plugging the decision $x^*(\hat c)$ into the true cost function, using the real parameter $c$. This gap is known in the research literature as "decision regret". The real goal is to minimize this regret, not merely the forecast error.

## Mathematical Formulation

For the shipment allocation problem, we define the decision variable $x_i$. It represents the quantity shipped to store $i$. We also define an auxiliary shortfall variable $u_i \geq 0$ for any unmet demand. $\hat d_i$ is the forecasted demand at store $i$, coming straight from the machine learning model. The following relation links forecasted demand to the shipped quantity and the shortfall:

$$
x_i + u_i = \hat d_i \quad \forall i
$$

The fleet capacity constraint limits the total quantity shipped:

$$
\sum_{i} x_i \leq S
$$

The objective is the total shortage cost across all stores, weighted by a penalty $p_i$ per store:

$$
\min \sum_{i} p_i\, u_i
$$

The key point is that this model treats $\hat d_i$ as fully deterministic. No information about forecast uncertainty or its probability distribution enters the model. This simplicity is exactly the strength, and the limitation, of the Predict-then-Optimize approach.

## Worked Example

To make this concrete, consider a small example. A distributor ships product every day to three stores: A, B, and C. The machine learning model has forecast today's demand for these stores as 120, 90, and 150 units, respectively. The distribution truck's total capacity is only 340 units, which is less than the total forecast demand of 360 units. So fully supplying all three stores is not possible.

The shortage penalty per unit at stores A, B, and C is 5, 4, and 6 monetary units, respectively. This penalty comes from an estimate of each store's lost profit. Solving the model above shows it is optimal to place the entire 20-unit shortfall on store B alone. The reason is that store B carries the lowest shortage penalty. The final decision is $x_A=120$, $x_B=70$, and $x_C=150$. The total shortage cost is only $4 \times 20=80$ monetary units.

This example makes an important point. If the forecast model spreads its accuracy evenly across all three stores, it may be putting effort in exactly the wrong place. Extra accuracy on store B, which carries the lowest penalty, adds little value to the final decision. Extra accuracy on store C, with the highest penalty, adds far more value to the decision.

![Schematic showing predicted shipment quantities split across three stores with a distribution truck](./predict-then-optimize-python-en-mid.webp)

## Academic and Research Potential

Predict-then-Optimize is one of the most active research areas in operations research today. The foundational 2022 paper by Elmachtoub and Grigas introduced the Smart Predict-then-Optimize, or SPO, framework. The core idea of SPO is to replace the usual statistical loss, like MSE, with a loss that directly minimizes decision regret. This approach is also known as decision-focused learning.

Open research directions in this area are plentiful. One direction is designing convex, differentiable surrogate losses, such as SPO+, which enable training with gradient-based methods. Another direction is differentiating through the optimization layer itself. Tools such as [cvxpylayers](https://github.com/cvxgrp/cvxpylayers) and the research library [PyEPO](https://github.com/khalil-research/PyEPO) do exactly this. A third direction extends these ideas to large-scale combinatorial problems, such as vehicle routing or scheduling.

This area is well suited to a thesis or a paper, especially for students in operations research, data science, or industrial engineering. Combining machine learning with mathematical optimization is one of today's most active research intersections.

## Implementation in Python

The good news is that implementing Predict-then-Optimize needs no expensive software. For the prediction step, [scikit-learn](https://scikit-learn.org/) is fully free and sufficient. For the optimization step, Google's [OR-Tools](https://developers.google.com/optimization) is a fast, open-source option. This allocation problem is a simple linear program. The linear solver inside OR-Tools handles it with ease.

The overall code structure first trains the prediction model. Its output, the forecast demand, is then used as input to the optimization model:

```python
from sklearn.ensemble import GradientBoostingRegressor
from ortools.linear_solver import pywraplp

# Step 1: forecast demand with a machine learning model
model = GradientBoostingRegressor()
model.fit(X_train, y_train)
d_hat = model.predict(X_today)  # e.g. [120, 90, 150]

# Step 2: build the optimization model with OR-Tools
solver = pywraplp.Solver.CreateSolver("GLOP")
x = [solver.NumVar(0, d_hat[i], f"x_{i}") for i in range(3)]
# The capacity constraint and objective are defined the same way
```

The same two-step structure can be implemented with [Pyomo](https://www.pyomo.org/) and free solvers like [HiGHS](https://highs.dev/). If your optimization problem is more combinatorial, such as allocation with binary decisions, CP-SAT is a good option. If you want to pair this approach with the fundamentals of [mathematical modeling](/courses/optimization-modeling/), starting from the basics helps a lot.

## Summary

The Predict-then-Optimize approach is simple and powerful. But it needs to be used with awareness of its limits. Forecast accuracy alone is not a sufficient measure of decision quality. How forecast error is spread across the more sensitive parameters of the optimization model matters more. Decision-focused learning is one promising path for addressing this challenge.

<h2>Frequently Asked Questions</h2>

<h3>Do we always need decision-focused learning (SPO)?</h3>
<p>No. For many practical problems, the simple Predict-then-Optimize approach with a good forecast model is entirely sufficient. Decision-focused learning is valuable when the cost of forecast errors is highly asymmetric across parameters. It also comes with more implementation complexity.</p>

<h3>Where should we start to learn linear optimization and tools like OR-Tools?</h3>
<p>The <a href="/en/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Routing and Scheduling with Python (vrp-python)</a> course is a good starting point. The <a href="/en/courses/uncertainty-modeling/" style="color:#2563EB; font-weight:bold;">Uncertainty Modeling</a> course is also useful to round out this topic.</p>

<h3>If we want to apply this approach to our own business problem, where should we get help?</h3>
<p>The best start is defining the true decision cost function precisely, not just the forecast model's statistical accuracy. If you need specialized help, the <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page is a good place to start.</p>

<!-- Paired with the Persian version: potential/predict-then-optimize-python/predict-then-optimize-python.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
