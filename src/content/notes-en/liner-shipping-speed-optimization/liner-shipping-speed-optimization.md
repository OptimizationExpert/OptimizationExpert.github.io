---
title: "Ship Speed Optimization: Cutting Fuel Costs in Liner Shipping"
description: "How optimizing vessel speed on each leg of a liner shipping route can simultaneously cut fuel cost and the fleet size needed to keep the weekly schedule."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./liner-shipping-speed-optimization-en_mini.webp"
minimalImageAlt: "Container ship icon with speed gauge and fuel-drop symbols"
image: "./liner-shipping-speed-optimization.webp"
imageAlt: "A cyclic liner shipping route with four ports, a container ship, and speed/fuel badges"
tags: ["Maritime Transportation", "Ship Speed Optimization", "Port Logistics", "Supply Chain", "Pyomo", "Nonlinear Programming"]
---

## Introduction

A container ship on a regular liner service calls at several ports. The distance between any two ports is fixed. But the ship's speed on each leg of the route is a decision, not a given.

That simple decision has a huge effect on fuel cost. Fuel consumption does not scale linearly with speed — it grows roughly with the **cube** of speed. A small increase in speed can multiply fuel burn several times over.

On the other hand, a lower speed means a longer voyage. A longer voyage means more ships are needed to keep the service's weekly frequency. This is a classic trade-off between fuel cost and fleet cost — and solving that trade-off is the subject of this article.

## Why it matters

Maritime shipping is the largest consumer of heavy marine fuel oil in the world. Fuel cost typically makes up more than half of a liner service's operating cost. That is why even a small cut in average fleet speed creates substantial savings.

A company like Maersk, one of the world's largest container shipping operators, is a clear example of this challenge. Since the late 2000s, it has applied "slow steaming" across many of its routes — deliberately reducing sailing speed to cut fuel use and carbon emissions. The real challenge for such companies is finding the optimal speed for *each leg* of the route, not a single fixed speed for the whole voyage.

This topic ties into both supply chain cost and the environmental side of shipping. New IMO regulations, such as the CII index, put real pressure on reducing ship emissions — and speed optimization is one of the fastest ways to respond to that pressure.

## Problem framework

Consider a liner shipping service with a cyclic route. The ship leaves its origin port, calls at several intermediate ports, and returns to the origin. This cycle is made up of several consecutive "legs."

Each leg has a fixed sailing distance. The ship must sail within a minimum and maximum allowed speed. At each port, a fixed amount of time is spent loading and unloading. The sum of sailing time across all legs, plus port time, gives the **total cycle time**.

To keep the service's weekly frequency, a certain number of ships must operate simultaneously on the route. If the cycle time equals $n$ weeks, the company needs $n$ ships for that service. Higher speed shortens the cycle and reduces the number of ships needed — but raises fuel cost.

![Route legs of a cyclic liner service, with distance and speed per leg](./liner-shipping-speed-optimization-en-mid.webp)

## Mathematical formulation

Parameters of the model:

- Set $L=\{1,\dots,m\}$: the legs of the cyclic route
- $d_l$: distance of leg $l$, in nautical miles
- $t_l$: port time at the end of leg $l$, in days
- $k$: the ship's fuel-consumption coefficient, depending on capacity and hull design
- $p$: heavy fuel oil price, in dollars per ton
- $n$: number of ships assigned to the service
- $F$: the service's target frequency, in days (usually 7)
- $v_l^{\min}, v_l^{\max}$: allowed speed bounds on leg $l$

The decision variable is $v_l$: the ship's speed on leg $l$, in knots.

A ship's daily fuel consumption is roughly proportional to the cube of speed. Sailing time on each leg equals $d_l/v_l$. Multiplying the two gives fuel consumption for the leg:

$$
\text{fuel on leg } l = k \cdot v_l^{2} \cdot d_l

$$

The objective is to minimize total fuel cost for one cycle:

$$

\min \quad p \sum_{l=1}^{m} k \, v_l^{2} \, d_l

$$

The main constraint is that total cycle time must not exceed the time budget set by the number of ships and the target frequency:

$$

\sum_{l=1}^{m} \left( \frac{d_l}{v_l} + t_l \right) \le n \cdot F

$$

And the speed bounds on each leg:

$$

v_l^{\min} \le v_l \le v_l^{\max} \qquad \forall l \in L

$$

This is a convex nonlinear program. Convexity is good news: any suitable NLP solver reaches the global optimum, not just a local one.

To compare scenarios — say, four ships versus five — the model has to be solved several times for different values of $n$, and the best combination of fuel cost and ship charter cost found. That is itself a small two-stage decision: first $n$ is chosen, then the optimal speeds for that $n$ are computed.

## A small example

Suppose a service has four legs, with distances of 2000, 1500, 1800 and 1200 nautical miles. Port time at each stop is half a day. The target frequency is 7 days.

With five ships on the service, the cycle time budget is 35 days. The optimal speed in this case comes out relatively low and economical. With only four ships available, the budget drops to 28 days, forcing the model to raise speeds — and fuel cost rises noticeably.

The interesting result: sometimes chartering one extra ship is cheaper overall (fuel + charter) than pushing speed on a smaller fleet. That is exactly the trade-off the model should make clear to an operations manager.

## Sensitivity to fuel price and fleet size

The model's result is very sensitive to two parameters: fuel price and the number of available ships. As heavy fuel oil prices rise, the optimal speed always drops — exactly the behavior observed in practice.

During oil-price booms, shipping lines have measurably cut their fleets' average speed. When fuel prices fall again, the economic incentive for higher speed returns too. The model above predicts this behavior quantitatively, not just as a rule of thumb.

Fleet size matters just as much. The more ships available, the less pressure on speed, and the less fuel burned — but each extra ship carries its own charter or depreciation cost. The real optimum is where the sum of these two costs is minimized, not where fuel alone is minimized.

A simple sensitivity analysis is usually done right here: solve the model for several values of $n$ and plot total cost against $n$. That curve is typically a convex bowl with one clear minimum — exactly the number a fleet manager is looking for.

## Room for academic and research work

This is one of the most active research areas in maritime transportation optimization. The base version — single-ship speed optimization — is simple, but many research extensions are possible.

One direction adds uncertainty in fuel price or port waiting time, turning the problem into a stochastic or robust model. Another combines the speed decision with ship-type selection — deciding simultaneously which ship serves which route, and at what speed.

A third direction jointly models a network of several interconnected services, where transshipment containers must move between two services with interdependent schedules. This extension turns the problem into a large-scale mixed-integer program — a strong candidate for a master's or PhD thesis in maritime logistics.

## Implementation in Python

The good news is that solving this model needs no expensive software. Since the model is convex and nonlinear, we use a free NLP solver such as [IPOPT](https://coin-or.github.io/Ipopt/) through [Pyomo](https://www.pyomo.org/).

If a piecewise-linear version is preferred, the cubic fuel consumption can be approximated with a few linear segments, and the model solved with a free MILP solver such as [HiGHS](https://highs.dev/). That choice is useful when combining the speed model with other binary decisions, such as ship-type selection.

A basic model skeleton in Python starts like this:

```python
from pyomo.environ import *

m = ConcreteModel()

# legs of the cyclic route
m.L = RangeSet(1, 4)

# distance and port-time parameters (sample)
dist = {1: 2000, 2: 1500, 3: 1800, 4: 1200}
port_time = {1: 0.5, 2: 0.5, 3: 0.5, 4: 0.5}

# decision variable: speed on each leg (knots)
m.v = Var(m.L, bounds=(14, 24))

# cycle-time ceiling constraint (for five ships, weekly frequency)
def cycle_time_rule(m):
    return sum(dist[l] / m.v[l] / 24 + port_time[l] for l in m.L) <= 5 * 7
m.cycle_time = Constraint(rule=cycle_time_rule)
```

The remaining constraints and objective function are defined the same way.

## Conclusion

When ship speed is assumed fixed, a major savings opportunity is lost. The speed-optimization model turns that opportunity into a quantitative, repeatable decision. Combined with the fleet-size decision, it is a powerful tool for liner-shipping operations managers.

## FAQ

**Why is the fuel-speed relationship assumed to be cubic?**
Water resistance against the hull grows roughly with the square of speed, and the power needed to overcome it grows with the cube of speed. This relationship is a good approximation across the operating speed range of most container ships.

**Does this model only apply to container ships?**
No. The same logic applies to bulk carriers, tankers, and even road trucking fleets (with a different fuel-speed relationship).

**Where should I start if I want to implement this for my own company's fleet?**
A custom implementation on your real fleet data — actual fuel prices, exact routes, and contractual constraints — would need that specific data; feel free to reach out for a consultation.
