---
title: "Rolling Horizon Battery Scheduling Against Forecast Error"
description: "A rolling horizon model re-solves a battery's charge and discharge plan each hour against fresh forecasts, so forecast error never wrecks real profit."
pubDate: 2026-12-26
author: "dr-soroudi"
minimalImage: "./rolling-horizon-battery-optimization_mini.webp"
minimalImageAlt: "A battery icon beside a rolling refresh arrow and a small clock"
image: "./rolling-horizon-battery-optimization.webp"
imageAlt: "A storage battery beside a weekly timeline with a sliding solve window and an electricity price curve"
tags: ["Rolling Horizon", "Battery", "Energy Storage", "Pyomo", "Power Systems", "Optimization"]
---

A battery's charge and discharge plan is built from a forecast of electricity prices. But a 24-hour price forecast is never perfectly right. Solve the whole week once and run that plan to the end, and the first forecast error throws the entire plan off. Rolling horizon optimization rebuilds that plan constantly, with fresh data.

## Why This Problem Matters

Wholesale electricity prices move hour by hour, and they are never fully predictable. A fixed plan built only from the initial forecast drifts off its optimal path at the first real-world deviation. The solver committed to a decision that no longer matches reality.

A company like Tesla, in its Autobidder platform, solves exactly this problem. The platform recalculates the dispatch plan for its Megapack batteries every few minutes, using the latest available market price forecast. Only the next few minutes of that plan are actually carried out; the rest is just a temporary guide.

That constant revisiting is the key difference. A [simple arbitrage model](/en/notes/battery-storage-scheduling-milp/) is solved once against a fixed forecast. Rolling horizon repeats that solve again and again, so the decision always matches the latest information.

## Framing the Problem

Consider a full planning horizon of $T$ hours, say one full week. Instead of solving that whole horizon at once, a smaller window of length $H$ hours is solved, say the next 24 hours. Only the first hour's decision from that solution is actually carried out.

After that one hour runs, the solve window shifts forward by one step. The battery's actual, measured energy level becomes the new starting point. The price forecast is updated with the latest market data, and the model is solved again.

This cycle repeats until the full horizon $T$ ends. The result is a sequence of one-hour decisions, not one fixed weekly plan. Every decision is made with the best information available at that exact moment.

## Mathematical Formulation

Suppose the cycle is at step $k$, and the actual current hour is $\tau$. The model solves over the window $t \in \{\tau, \ldots, \tau+H-1\}$. Here $\hat{\pi}_t$ is the price forecast over that window, and $e_{\tau-1}$ is the battery's actual, measured energy level:

$$
\max \sum_{t=\tau}^{\tau+H-1} \hat{\pi}_t \left(p^{dis}_t - p^{ch}_t\right)
$$

The energy dynamics constraints start from that actual measured value, not from last round's forecasted value:

$$
e_t = e_{t-1} + \eta^{ch} p^{ch}_t \Delta t - \frac{p^{dis}_t}{\eta^{dis}} \Delta t, \qquad 0 \le p^{ch}_t,\, p^{dis}_t \le P^{max}
$$

After solving, only $p^{ch}_\tau$ and $p^{dis}_\tau$ are actually sent to the battery. Then $\tau \leftarrow \tau+1$, $e_{\tau-1}$ is replaced with the new actual value, and the whole problem is solved again over the shifted window:

$$
\tau \leftarrow \tau + 1, \qquad e_{\tau-1} \leftarrow e_{\tau-1}^{\text{actual}}
$$

This feedback loop is exactly what sets rolling horizon apart from a fixed plan. The model never blindly sticks to an outdated forecast.

![Comparing a one-shot weekly plan against a rolling horizon plan for battery charge and discharge against actual prices over one week](./rolling-horizon-battery-optimization-mid.webp)

## A Numerical Example

Consider a battery with 100 kWh of capacity and 50 kW of rated power, over a one-week horizon. The rolling horizon's solve window is 24 hours, re-solved once every hour.

Two approaches are compared. The first solves the whole week once against the initial forecast and runs it unchanged. The second updates the forecast and re-solves every hour.

| Approach | Planned revenue | Actual revenue after execution |
|---|---|---|
| One-shot weekly solve | $270 | $202 |
| Rolling horizon (24h) | $270 | $254 |

Both approaches show identical revenue on paper, against the initial forecast. But once actual prices drift a bit from that forecast, the one-shot approach cannot correct itself. Rolling horizon, by constantly revisiting the plan, captures most of that planned revenue for real.

## Room for Academic Work

Choosing the window length $H$ is a clear trade-off. A short window speeds up each solve but makes the model short-sighted. A long window gives more far-sighted decisions, but each solve takes longer.

A second direction combines rolling horizon with stochastic price scenarios, not just one deterministic forecast. This approach moves closer to stochastic Model Predictive Control, a field with a rich history in the control literature.

A third direction merges this framework with degradation-aware battery scheduling. If degradation cost is also recomputed at every re-solve, the model has to balance foresight against computation speed even more carefully.

## Python Implementation

At each step, this model is just a simple linear program. No expensive commercial solver is needed; [Pyomo](https://www.pyomo.org/) together with the [HiGHS](https://highs.dev/) solver runs this loop quickly.

A basic skeleton of the rolling horizon loop starts like this:

```python
from pyomo.environ import *

H = 24  # solve window length, in hours
e_actual = e0  # battery's actual initial energy level

for tau in range(T):
    m = ConcreteModel()
    m.W = RangeSet(tau, min(tau + H - 1, T - 1))
    m.p_ch = Var(m.W, within=NonNegativeReals, bounds=(0, 50))
    m.p_dis = Var(m.W, within=NonNegativeReals, bounds=(0, 50))
    # energy dynamics constraints are defined starting from e_actual
```

The rest of the constraints and the objective are written the same way, and only the window's first-hour decision is extracted from each solve and carried out. The [Advanced Power Systems](/courses/advanced-power-system/) course covers this kind of storage-scheduling modeling in full.

## Conclusion

Rolling horizon turns one fixed weekly plan into a sequence of one-hour decisions. Every decision is made from the battery's actual energy level and the latest price forecast. The result is a plan that absorbs forecast error instead of falling victim to it.

## Frequently Asked Questions

<h3>Why not just fix the one-shot plan with a better forecast?</h3>
<p>Next week's price forecast always carries error, and that error grows the farther out the horizon reaches. Rolling horizon doesn't rely on one forecast; it updates it every hour instead.</p>

<h3>How should the rolling horizon's window length be chosen?</h3>
<p>The window should be at least as long as the price pattern it needs to see, such as a daily cycle, but short enough to keep the solver's runtime acceptable.</p>

<h3>Which course covers storage-scheduling modeling in more depth?</h3>
<p>The <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course teaches exactly this kind of battery-scheduling modeling from the ground up.</p>

<h3>Can the window length and re-solve interval be tuned for our own project?</h3>
<p>Yes. The window length, the re-solve interval, and even the price-forecasting method should all be fit to each project's own market and battery. To design these settings, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/rolling-horizon-battery-optimization/rolling-horizon-battery-optimization.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
