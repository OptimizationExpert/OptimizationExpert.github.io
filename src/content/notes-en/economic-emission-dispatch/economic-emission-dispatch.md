---
title: "Economic-Environmental Dispatch: Trade Cost for Clean Air?"
description: "Economic dispatch when power-plant pollution matters too; a bi-objective cost-emissions model and tracing the Pareto frontier with the epsilon-constraint technique in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./economic-emission-dispatch_mini.webp"
minimalImageAlt: "Minimal diagram of the cost-emissions Pareto frontier with a small smokestack"
image: "./economic-emission-dispatch.webp"
imageAlt: "Pareto frontier chart between fuel cost and power-plant emissions, with a minimum-cost point and a minimum-emissions point"
tags: ["Power Systems", "Economic Dispatch", "Power Plant Emissions", "Multi-Objective Optimization", "Nonlinear Programming", "Pareto Frontier"]
---

Every grid operator has a simple question every day: how much should each power plant generate so total fuel cost is minimized? This is called economic dispatch. But there's a second question that's gotten harder to ignore these days: how much air pollution does that same generation mix produce? The cheapest power plants are usually also the most polluting ones. This note builds a bi-objective model that answers both questions at once.

The interesting part of this problem is the two objectives' inherent conflict. Minimizing cost usually means leaning more on cheaper, dirtier plants. Minimizing emissions usually means accepting higher cost to lean on cleaner plants. The "right" answer isn't a single point; it's a range of defensible tradeoffs.

## What's the Real Problem?

Suppose we have several thermal power plants, each with two defined functions. The first function is fuel cost as a function of generated power. The second function is the amount of pollution (say, sulfur dioxide or nitrogen) as a function of that same generated power. Both functions are typically quadratic and grow as power increases. The problem's main constraint is meeting the grid's total demand with the sum of the plants' generation.

What sets this problem apart from ordinary optimal power flow, like the DC-OPF model, is that it ignores the transmission network. Voltage drop isn't considered here either; only the total supply-demand balance matters. In exchange, a second objective — emissions — enters the problem. This network simplification lets the model focus entirely on the tradeoff between cost and emissions.

## Mathematical Formulation

The main decision variable is each plant $i$'s generated power, which we call $P_i$. The fuel cost function is a classic quadratic relation:

$$
TC = \sum_{i} \left( a_i P_i^2 + b_i P_i + c_i \right)
$$

The emission function, with different coefficients, has the same quadratic structure:

$$
TE = \sum_{i} \left( d_i P_i^2 + e_i P_i + f_i \right)
$$

The demand-supply constraint and each plant's capacity bounds are written as follows:

$$
\sum_{i} P_i \ge D, \qquad P_i^{min} \le P_i \le P_i^{max}
$$

where $D$ is the grid's total demand. To solve this bi-objective problem, we use the same [epsilon-constraint technique](/en/notes/epsilon-constraint-bi-objective/). First, we minimize $TC$ alone to get the upper and lower bounds of the $TE$ range. Then, at each step, we set a new cap on $TE$ and minimize $TC$ again:

$$
\min \; TC \quad \text{s.t.} \quad TE \le \varepsilon,\ \ \sum_i P_i \ge D
$$

By sweeping $\varepsilon$ from the lowest to the highest possible value of $TE$, each pass produces a new point on the Pareto frontier.

### The GAMS Code

The same model, as a complete GAMS code for five power plants, looks like this:

```gams
$title Multi-objective Economic-Environmental Load Dispatch

Set
   Gen     / g1*g5  /
   counter / c1*c11 /;

Parameter report(*), rep(counter,*), rep2(counter,gen);

Scalar
   load   / 400 /
   Eprice / 0.1 /
   Elim;

Table data(Gen,*)
       a     b      c       d     e      f     Pmin  Pmax
   G1  3     20     100     2     -5     3     28    206
   G2  4.05  18.07  98.87   3.82  -4.24  6.09  90    284
   G3  4.05  15.55  104.26  5.01  -2.15  5.69  68    189
   G4  3.99  19.21  107.21  1.1   -3.99  6.2   76    266
   G5  3.88  26.18  95.31   3.55  -6.88  5.57  19    53;

Variable P(gen), OF, TE, TC;
Equation eq1, eq2, eq3;

eq1.. TC =e= sum(gen, data(gen,'a')*P(gen)*P(gen) + data(gen,'b')*P(gen) + data(gen,'c'));
eq2.. sum(gen, P(gen)) =g= load;
eq3.. TE =e= sum(gen, data(gen,'d')*P(gen)*P(gen) + data(gen,'e')*P(gen) + data(gen,'f'));

P.lo(gen) = data(gen,'Pmin');
P.up(gen) = data(gen,'Pmax');

Model END / eq1, eq2, eq3 /;
solve END using qcp minimizing TC;
report('maxTE') = TE.l;
report('minTC') = TC.l;

solve END using qcp minimizing te;
report('maxTC') = TC.l;
report('minTE') = TE.l;

loop(counter,
   Elim  = (report('maxTE') - report('minTE'))*((ord(counter) - 1)/(card(counter) - 1)) + report('minTE');
   TE.up =  Elim;
   solve END using qcp minimizing TC;
   rep(counter,'TC') = TC.l;
   rep(counter,'TE') = TE.l;
   rep2(counter,gen) = P.l(gen);
);
display rep, rep2;
```

### Line-by-Line Explanation

The first two lines define two sets. The `Gen` set names five power plants: g1 through g5. The `counter` set has eleven counters (c1 through c11), used for eleven points on the Pareto frontier.

The `Parameter` line defines three output tables. `report` holds the boundary values (minimum and maximum cost and emissions). `rep` stores the cost and emissions at each point on the Pareto frontier. `rep2` records each plant's generation at each point.

The `Scalar` line defines three fixed numbers: `load` is the grid's total demand, four hundred megawatts here. `Eprice` is a hypothetical emissions price, not used in this simple model. `Elim` is a helper variable holding the emissions cap at each step.

The `data` table is the heart of the problem. For each plant, six coefficients and two bounds are defined. `a`, `b`, `c` are the cost function's coefficients, and `d`, `e`, `f` are the emission function's coefficients. The `Pmin` and `Pmax` columns specify each plant's lower and upper generation bounds.

The `Variable` line creates four variables. `P(gen)` is each plant's generated power, `TE` and `TC` are total emissions and total cost respectively, and `OF` is unused in this particular model. The next three equations write exactly the mathematical formulas above in GAMS syntax. `eq1` defines total cost, `eq2` guarantees demand is met, and `eq3` defines total emissions. The `P.lo` and `P.up` lines take each plant's generation bounds from the data table.

The first `solve` solves the problem with the sole objective of minimizing cost. The resulting emissions get recorded as the maximum possible value of `TE`. The second `solve` does the opposite and minimizes emissions alone; the resulting cost sets the maximum possible value of `TC`. These two solves find the two ends of the Pareto frontier's range.

The `loop` is the core of the epsilon-constraint technique. On each pass, `Elim` takes a new, evenly spaced value between `TE`'s minimum and maximum. Then `TE.up` is set equal to that value. This is exactly the constraint $TE \le \varepsilon$ in the formula above — just applied to the variable `TE`'s upper bound instead of a new equation. The model is solved again with the objective of minimizing cost, and each pass's result is stored in `rep` and `rep2`. The last line, `display`, prints both tables in the output.

![Comparing cost and emissions across five power plants with different fuel mixes](./economic-emission-dispatch-mid.webp)

## Why This Matters

In most power grids around the world, the plant fleet is heterogeneous. Some units are cheap and coal-fired; others are pricier, gas-fired, or renewable. A company like Duke Energy in the US operates a mix of older coal plants and newer gas units. That company faces exactly this kind of tradeoff. Legal emissions caps have only increased the pressure to solve this bi-objective problem.

The key point is that a single-objective model (minimizing cost alone) is no longer enough. Electricity-market regulators usually set an emissions cap or price each unit of pollution. Either way, the grid operator needs to know how much less pollution is possible for a given extra cost. This problem's Pareto frontier gives exactly that information, in the form of an understandable chart.

## Research and Academic Potential

This problem is one of the most classic, and still one of the most active, areas of power-systems research. One common direction is adding renewable-generation uncertainty to the model. When part of generation comes from wind or solar, both cost and emissions become dependent on a random variable. Another direction is replacing the simple quadratic emission function with more realistic exponential functions, which are common in the scientific literature and offer better accuracy.

A less-explored angle is combining this bi-objective model with dynamic carbon pricing. Instead of a fixed emissions cap, the carbon price could vary by time of day or season. A model like that brings the bi-objective problem closer to a multi-stage problem, and offers a good opportunity for thesis work.

## Implementation in Python

This problem, too, needs no expensive commercial solver. Because the cost and emission functions are quadratic and continuous, the model is a convex nonlinear program. [Pyomo](https://www.pyomo.org/) handles this kind of model easily. It can be solved with the open-source [Ipopt](https://coin-or.github.io/Ipopt/) solver, which is very well suited to continuous nonlinear problems.

The implementation structure is to define the cost and emission functions, then loop over different values of $\varepsilon$:

```python
from pyomo.environ import ConcreteModel, Var, Objective, Constraint, NonNegativeReals

model = ConcreteModel()
model.P = Var(generators, domain=NonNegativeReals)

def cost_rule(m):
    return sum(a[i]*m.P[i]**2 + b[i]*m.P[i] + c[i] for i in generators)

def emission_rule(m):
    return sum(d[i]*m.P[i]**2 + e[i]*m.P[i] + f[i] for i in generators)

model.emission_cap = Constraint(expr=emission_rule(model) <= epsilon)
model.demand = Constraint(expr=sum(model.P[i] for i in generators) >= demand)
```

The rest — each plant's generation bounds and the cost-minimizing objective function — is defined the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why does this produce a whole curve instead of a single answer?</h3>
<p>Because the problem's two objectives conflict with each other. No single answer has both the lowest cost and the lowest emissions at the same time. Every point on the Pareto frontier is a different, equally defensible tradeoff.</p>

<h3>How is this different from the unit commitment model?</h3>
<p>This model assumes which power plants are already on, and only determines each one's generation level. The unit commitment model goes one step further and also includes the decision of whether each plant is on or off.</p>

<h3>Where should I start to fully learn this kind of power-systems modeling?</h3>
<p>The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course teaches exactly this kind of dispatch and multi-objective optimization modeling from the ground up. If you have a project or real data for a model like this, we can go over the details through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
