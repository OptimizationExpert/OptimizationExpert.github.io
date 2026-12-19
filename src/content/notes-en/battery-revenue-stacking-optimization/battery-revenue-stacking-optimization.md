---
title: "Battery Revenue Stacking: Optimizing Multiple Markets"
description: "A battery revenue stacking model shows how one storage unit can earn from the energy market, frequency regulation, and peak shaving together."
pubDate: 2026-12-19
author: "dr-soroudi"
minimalImage: "./battery-revenue-stacking-optimization_mini.webp"
minimalImageAlt: "A battery icon connected by three colored arrows to three revenue-market icons"
image: "./battery-revenue-stacking-optimization.webp"
imageAlt: "A storage battery feeding the energy market, frequency regulation, and peak shaving at the same time"
tags: ["Energy Storage", "Battery", "Power Systems", "Optimization", "Electricity Market", "Pyomo"]
---

A storage battery is rarely installed for just one job. The same power and energy capacity can earn revenue from several markets at once. This is called revenue stacking. The real challenge is that these markets all compete for the same scarce resource: the battery's power and energy.

## Why This Problem Matters

Without revenue stacking, many battery projects never pencil out economically. Relying on a single stream, like [price arbitrage](/en/notes/battery-storage-scheduling-milp/) alone, is often not enough. In many hours of the day, the price swing is simply too small for arbitrage profit to matter.

The well-known Hornsdale Power Reserve project in Australia is a textbook example of this idea. A company like Tesla operates that battery to participate in both the energy market and the frequency regulation (FCAS) market at once. That combination has meaningfully sped up the project's payback.

For a battery operator, the real question isn't "which market is best?" It's: "in each hour, how much capacity should go to each market?" That is exactly what a revenue-stacking optimization model answers.

## Framing the Problem

Suppose a battery can do three things in every hour $t$. It can charge or discharge in the energy market. It can reserve part of its power for frequency regulation. Or it can sit idle. These three options compete over one shared resource: the battery's rated power.

The key technical detail is that regulation capacity is usually bidirectional. The battery must be able to cover both an upward call (more discharge) and a downward call (more charge). That means the regulation reserve depends not just on free power, but also on the current stored energy level.

This is why the problem can't be solved hour by hour in isolation. An arbitrage decision in one hour changes the battery's energy level in the next. That change directly affects how much regulation capacity can be reserved afterward.

## Mathematical Formulation

The decision variables in hour $t$ are the charging power $p^{ch}_t$ and discharging power $p^{dis}_t$. Variable $r_t$ is the capacity reserved for frequency regulation, and $e_t$ is the stored energy level. The objective maximizes combined arbitrage and capacity-reservation revenue:

$$
\max \sum_{t=1}^{T} \Big( \pi_t \left(p^{dis}_t - p^{ch}_t\right) + \rho_t \, r_t \Big)
$$

Here, $\pi_t$ is the net arbitrage profit per unit of energy in hour $t$. $\rho_t$ is the capacity payment price in the regulation market. The shared power constraint captures the three-way competition over the battery's rated power $P^{max}$:

$$
p^{ch}_t + p^{dis}_t + r_t \le P^{max}
$$

Since the regulation reserve is bidirectional, the battery needs energy headroom for both extra discharge and extra charge. These two constraints tie the reserve to the current energy level:

$$
r_t \, \Delta t \le e_{t-1}, \qquad r_t \, \Delta t \le E^{max} - e_{t-1}
$$

The energy-level dynamics are computed just like in simpler arbitrage models, using charge and discharge efficiency. Variable $r_t$ doesn't appear in that equation. A reserve is only a capacity commitment, not a guaranteed energy flow.

![Splitting the battery's power capacity between the energy market and the frequency regulation market across the day](./battery-revenue-stacking-optimization-mid.webp)

## A Numerical Example

Consider a battery with 100 kW of rated power. In a low-volatility hour, arbitrage profit is only $0.05 per kWh. The frequency regulation reserve price, though, is $0.60 per kW. In a high-volatility hour, arbitrage profit jumps to $1.50 per kWh.

Three strategies are compared: arbitrage-only, regulation-only, and optimal stacking, which allocates capacity differently each hour.

| Strategy | Low-volatility hour | High-volatility hour | Two-hour total |
|---|---|---|---|
| Arbitrage only | $5 | $150 | $155 |
| Regulation only | $60 | $60 | $120 |
| Optimal stacking | $60 | $150 | $210 |

In the low-volatility hour, the solver puts all capacity into regulation, since the reserve is worth more than arbitrage profit there. In the high-volatility hour, it does the exact opposite. The combined result beats either single-market strategy.

## Room for Academic Work

One common research direction brings in uncertainty around the regulation reserve price and the probability of an actual dispatch call. Reserving capacity doesn't guarantee it gets called; that probability affects the reserve's true value.

A second direction adds battery degradation to the model. Frequent regulation dispatch creates more charge/discharge cycles and shortens battery life. Jointly modeling revenue and degradation still has plenty of open research room.

A third direction extends the model toward even more simultaneous markets. Adding a capacity market or demand-charge reduction, alongside energy and regulation, is one example. As more markets are added, the interaction between shared constraints only gets more complex.

## Python Implementation

This model is fully linear, so no expensive commercial solver is required. [Pyomo](https://www.pyomo.org/) lets you write out the $p^{ch}_t$, $p^{dis}_t$, and $r_t$ variables precisely, and the [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) solver handles this model quickly.

A basic skeleton, for a sample hour, starts like this:

```python
from pyomo.environ import *

m = ConcreteModel()
m.T = RangeSet(1, 24)
m.p_ch = Var(m.T, within=NonNegativeReals)
m.p_dis = Var(m.T, within=NonNegativeReals)
m.r = Var(m.T, within=NonNegativeReals)   # reserved regulation capacity

def power_limit_rule(m, t):
    return m.p_ch[t] + m.p_dis[t] + m.r[t] <= 100  # P_max
m.power_limit = Constraint(m.T, rule=power_limit_rule)
```

The energy-headroom constraints, the charge-level dynamics equation, and the objective are written the same way. The [Advanced Power Systems](/courses/advanced-power-system/) course teaches this kind of storage-scheduling modeling from the ground up.

## Conclusion

Battery revenue stacking starts from a simple question: where should the battery's limited capacity go in each hour? The optimization model, with one shared power constraint and two energy-headroom constraints, answers that question precisely. The result is usually revenue well above what a single market alone would deliver.

## Frequently Asked Questions

<h3>Is revenue stacking always better than relying on one market?</h3>
<p>In most hours of the day, yes, since the relative value of each market shifts throughout the day. In hours with very large price swings, though, going all-in on arbitrage can be optimal.</p>

<h3>How does this differ from a simple battery scheduling model?</h3>
<p>A simple model only targets <a href="/en/notes/battery-storage-scheduling-milp/" style="color:#2563EB; font-weight:bold;">price arbitrage</a>. This model adds a frequency regulation capacity reserve and two energy-headroom constraints to the problem.</p>

<h3>Which course covers this kind of battery modeling in more depth?</h3>
<p>The <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course covers exactly these foundations of storage-scheduling modeling.</p>

<h3>Can this model be tuned for our own electricity market and battery?</h3>
<p>Yes. Prices and capacity-reservation rules vary significantly from one market to another. To fit the model precisely to your own market and battery, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/battery-revenue-stacking-optimization/battery-revenue-stacking-optimization.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
