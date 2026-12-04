---
title: "Optimizing Energy Hub Operation with GAMS and Python"
description: "A linear programming model of a multi-carrier energy hub (electricity, gas, heat, and cold) examined with the complete GAMS code (Gcode10.3) and implemented with Pyomo and HiGHS in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./energy-hub-mini.webp"
minimalImageAlt: "Minimal icon of an energy hub with electricity and gas input and multiple energy-carrier output"
image: "./energy-hub-hero.webp"
imageAlt: "24-hour chart of the energy hub's electricity and gas purchases against the hourly electricity price"
tags: ["GAMS to Python", "GAMS", "Pyomo", "Energy Hub", "Multi-Carrier Energy Systems", "HiGHS"]
---

## Introduction: What Is an Energy Hub?

Up to now, most of the models covered on this site consider only a single energy carrier — usually electricity. But in the real world, a commercial building, a university campus, or an industrial district needs several energy carriers at once: electricity for lighting and equipment, heat for space heating, and cooling for air conditioning. These demands are usually met from several different input sources, such as the national electricity grid and the natural gas network. The mathematical framework that models how several input energy carriers are converted into several output energy carriers is called an **energy hub**.

An energy hub can be thought of as a black box: several types of energy enter from one side (in this model: electricity and natural gas), several energy converters inside it (such as a transformer, a gas-fired heater, or an absorption chiller) process these inputs, and several types of energy demand are met on the other side (in this model: electricity, heat, and cold). This concept underlies much of today's research in **multi-carrier energy systems** and **sector coupling** — a topic that has grown increasingly important with the expansion of district heating networks, heat pumps, and combined heat and power (CHP) generation.

The model examined in this note is model **Gcode10.3** from the following book:

> Soroudi, Alireza. *Power System Optimization Modeling in GAMS*. Springer, 2017. DOI: [10.1007/978-3-319-62350-4](https://doi.org/10.1007/978-3-319-62350-4)

This model shows a preliminary, educational version of an energy hub over a 24-hour horizon; a simple structure that's a foundation for entering more complex, more flexible models (such as CHP or thermal storage).

## Mathematical Formulation of the Problem

In this model, the energy hub has two inputs: purchased electric power from the grid, $E_t$, and purchased natural gas volume, $G_t$. Three kinds of demand must also be met every hour $t$: electricity demand $D^e_t$, heating demand $D^h_t$, and cooling demand $D^c_t$.

The **objective function** is minimizing the total energy-purchase cost across the 24-hour horizon. The electricity price $\lambda_t$ varies hour by hour, but the natural gas price is fixed at 12 monetary units per unit of energy:

$$
\min \; \text{Cost} = \sum_{t} \left( \lambda_t \, E_t + 12 \, G_t \right)
$$

**Electricity balance**: the power purchased from the grid, after applying the loss/efficiency factor $\eta_{ee}$, must exactly equal electricity demand:

$$
\eta_{ee} \, E_t = D^e_t \qquad \forall t
$$

**Direct heating balance**: part of the heat produced by the gas-fired heater, $H1_t$, is used directly to meet heating demand:

$$
H1_t = D^h_t \qquad \forall t
$$

**Gas-fired heater balance**: purchased gas is converted to heat with efficiency $\eta_{ghf}$; this heat splits between two uses: meeting heating demand directly ($H1_t$) and feeding the absorption chiller ($H2_t$):

$$
\eta_{ghf} \, G_t = H1_t + H2_t \qquad \forall t
$$

**Absorption chiller balance**: the portion of generated heat routed to the absorption chiller is converted to cooling with efficiency $\eta_{hc}$, and must exactly cover cooling demand:

$$
\eta_{hc} \, H2_t = D^c_t \qquad \forall t
$$

The variable $H2_t$ is also bounded above by the absorption chiller's rated capacity, $CB^{max}$:

$$
0 \le H2_t \le CB^{max} \qquad \forall t
$$

An important point we'll return to in more detail below: all four of this model's equations are written as **equalities**, not inequalities. This means none of the variables $E_t$, $H1_t$, $G_t$, $H2_t$ actually have any "degree of freedom" for choice; each is computed directly from the demand data and equipment efficiencies. In this particular case, the minimization problem is simply computing the cost of a single, predetermined solution, not choosing between several ways to supply energy.

## Complete GAMS Code (Gcode10.3)

The code below is exactly the code the author provided, reproduced without any changes:

```gams
$title Optimal operation of energy hub

$onText
For more details please refer to Chapter 10 (Gcode10.3), of the following book:
Soroudi, Alireza. Power System Optimization Modeling in GAMS. Springer, 2017.
--------------------------------------------------------------------------------
Model type: MIP
--------------------------------------------------------------------------------
Contributed by
Dr. Alireza Soroudi
IEEE Senior Member
email: alireza.soroudi@gmail.com
We do request that publications derived from the use of the developed GAMS code
explicitly acknowledge that fact by citing
Soroudi, Alireza. Power System Optimization Modeling in GAMS. Springer, 2017.
DOI: doi.org/10.1007/978-3-319-62350-4
$offText

Set t 'hours' / t1*t24 /;

Table data(t,*)
        Dh    De     Dc    lambda
   t1   21.4  52.1   11.5  36.7
   t2   23.2  66.7   13.7  40.4
   t3   26.1  72.2   16    38.5
   t4   26.7  78.4   21.4  38
   t5   25.6  120.2  22    40.2
   t6   26.4  83.5   30.8  38.6
   t7   39.5  110.4  38.9  52.3
   t8   47.3  124.3  46.8  67.3
   t9   52.1  143.6  51    70.5
   t10  49.1  149.3  48.9  66.2
   t11  69.3  154.2  34.8  73.3
   t12  62    147.3  32.7  60.8
   t13  68    200.7  27.8  63.2
   t14  68.6  174.4  32    70.8
   t15  56.4  176.5  33.2  63.1
   t16  41.3  136.1  34.1  52.5
   t17  37.4  108.7  40.8  57
   t18  25.4  96.9   43.6  49.2
   t19  25.7  89.1   51.5  47.5
   t20  21.9  82.5   43.1  49.5
   t21  22.4  76.9   36.5  53.1
   t22  24.6  66.8   27.7  51.6
   t23  22.7  47.2   19.1  50.5
   t24  22.6  64.7   11    36.4;

Scalar
   CBmax   / 500  /
   eta_ee  / 0.98 /
   eta_ghf / 0.9  /
   eta_hc  / 0.95 /;

Variable cost;
Positive Variable E(t), G(t), H1(t), H2(t);
H2.up(t) = CBmax;

Equation eq1, eq2, eq3, eq4, eq5;
eq1..    cost =e= sum(t, data(t,'lambda')*E(t) + 12*G(t));
eq2(t).. eta_ee*E(t) =e= data(t,'De');
eq3(t).. H1(t) =e= data(t,'Dh');
eq4(t).. eta_ghf*G(t) =e= H1(t) + H2(t);
eq5(t).. eta_hc*H2(t) =e= data(t,'Dc');

Model Hub / all /;
solve hub using lp minimizing cost;

Parameter report(t,*);
report(t,'E')  = E.l(t);
report(t,'G')  = G.l(t);
report(t,'h1') = h1.l(t);
report(t,'h2') = h2.l(t);
display report;
```

### Line-by-Line Explanation

- **`Set t 'hours'`** defines the 24-hour daily horizon, from `t1` to `t24`.
- **`Table data(t,*)`** keeps four data series in a single table: heating demand (`Dh`), electricity demand (`De`), cooling demand (`Dc`), and the spot electricity price (`lambda`). Using one `Table` instead of four separate `Parameter` declarations makes reading and maintaining data simpler in multi-variable models.
- **`Scalar`** defines the model's four fixed parameters: the absorption chiller's capacity (`CBmax`) and three energy-conversion efficiencies (`eta_ee`, `eta_ghf`, `eta_hc`).
- **`Variable cost`** defines total cost as a free variable, since it could in principle be any real number (though in practice it's always positive).
- **`Positive Variable E(t), G(t), H1(t), H2(t)`** defines the model's four main decision variables, all of which must be nonnegative: purchased electricity, purchased gas, direct heat, and heat sent to the absorption chiller.
- **`H2.up(t) = CBmax`** sets variable `H2`'s upper bound directly to the absorption chiller's capacity; this is a simple variable bound, not a separate equation.
- **`eq1`** defines the objective function: total electricity cost (at the variable hourly price `lambda`) plus gas cost (at the fixed price of 12 units).
- **`eq2(t)`** is the electricity balance: purchased electricity, after multiplying by efficiency `eta_ee`, must exactly equal that hour's electricity demand.
- **`eq3(t)`** sets direct heat (`H1`) exactly equal to heating demand; meaning there's no storage or alternative route for meeting heat demand.
- **`eq4(t)`** is the gas-fired heater's balance: incoming gas, after multiplying by combustion efficiency `eta_ghf`, splits between two heat consumers (direct heating and the absorption chiller).
- **`eq5(t)`** is the absorption chiller's balance: heat sent to the chiller, after multiplying by the coefficient of performance `eta_hc`, must exactly cover cooling demand.
- **`Model Hub / all /`** gathers all the defined equations into a single model named `Hub`.
- **`solve hub using lp minimizing cost`** solves the model as a linear program (LP). Interestingly, the code's header comment (`$onText`) labels the model type as `MIP`, yet the model actually solved has no integer or binary variables at all, and the `solve` statement explicitly uses `lp`. Small mismatches like this between the comments and the actual implementation aren't unusual in educational code; the `MIP` label was likely carried over from more complete versions of this model elsewhere in the book's tenth chapter (which may include binary investment decisions or equipment on/off decisions).
- The closing **`Parameter report`** block collects the four decision variables' optimal values into a report table and prints it with `display`; exactly what we'd do in the Python implementation by building a dictionary or a dataframe.

## Why Are All Four Equations "Equalities"?

If you look closely at the four equations `eq2` through `eq5`, you'll notice something important: none of them define an alternative route for supplying energy. Electricity demand is met only from the grid, heating demand only from the gas-fired heater, and cooling demand only from the absorption chiller (which itself is fed only by the gas-fired heater's heat). Because of this, once the demand data and equipment efficiencies are known, all four decision variables are uniquely determined; the linear solver merely computes the cost of this one unique solution.

This feature makes this version of the model more of an **educational tool for introducing the hub's energy-balance structure** than an optimization problem with a genuine choice. More realistic, research-oriented versions of the energy hub model usually add alternative routes so the problem is genuinely an "optimization," not just a "calculation." Examples of such added routes include:

- Adding an **electric heat pump** alongside the gas-fired heater, so heating demand can be met from either electricity or gas; this makes the model genuinely choose between two energy sources.
- Adding an **electric chiller** as an alternative to the absorption chiller, so cooling demand also has an electricity-based route.
- Adding **thermal or battery storage**, which lets cheap energy from one hour be stored for consumption in more expensive hours.
- Adding a **combined heat and power (CHP)** unit, which converts gas into both electricity and heat simultaneously and creates an alternative electricity-supply route to the grid; in this case, binary on/off variables for the unit are usually added too, turning the problem into a genuine MIP (perhaps this is exactly where the `MIP` label in the book's original code makes sense).

![Schematic diagram of the energy hub with electricity and gas input and electricity, heat, and cooling demand output](./energy-hub-mid.webp)

## Implementation in Python (Pyomo + HiGHS)

To reproduce this same model in Python, we use **Pyomo** for modeling and the open-source **HiGHS** solver to solve it. Since the model is a simple LP, no commercial solver is needed at all.

```python
from pyomo.environ import *

T = [f"t{k}" for k in range(1, 25)]

# (Dh, De, Dc, lambda) for each hour
data = {
    "t1": (21.4, 52.1, 11.5, 36.7),   "t2": (23.2, 66.7, 13.7, 40.4),
    "t3": (26.1, 72.2, 16.0, 38.5),   "t4": (26.7, 78.4, 21.4, 38.0),
    "t5": (25.6, 120.2, 22.0, 40.2),  "t6": (26.4, 83.5, 30.8, 38.6),
    "t7": (39.5, 110.4, 38.9, 52.3),  "t8": (47.3, 124.3, 46.8, 67.3),
    "t9": (52.1, 143.6, 51.0, 70.5),  "t10": (49.1, 149.3, 48.9, 66.2),
    "t11": (69.3, 154.2, 34.8, 73.3), "t12": (62.0, 147.3, 32.7, 60.8),
    "t13": (68.0, 200.7, 27.8, 63.2), "t14": (68.6, 174.4, 32.0, 70.8),
    "t15": (56.4, 176.5, 33.2, 63.1), "t16": (41.3, 136.1, 34.1, 52.5),
    "t17": (37.4, 108.7, 40.8, 57.0), "t18": (25.4, 96.9, 43.6, 49.2),
    "t19": (25.7, 89.1, 51.5, 47.5),  "t20": (21.9, 82.5, 43.1, 49.5),
    "t21": (22.4, 76.9, 36.5, 53.1),  "t22": (24.6, 66.8, 27.7, 51.6),
    "t23": (22.7, 47.2, 19.1, 50.5),  "t24": (22.6, 64.7, 11.0, 36.4),
}
Dh = {t: v[0] for t, v in data.items()}
De = {t: v[1] for t, v in data.items()}
Dc = {t: v[2] for t, v in data.items()}
lam = {t: v[3] for t, v in data.items()}

eta_ee, eta_ghf, eta_hc = 0.98, 0.9, 0.95
CBmax = 500

m = ConcreteModel()
m.T = Set(initialize=T, ordered=True)

m.E = Var(m.T, within=NonNegativeReals)
m.G = Var(m.T, within=NonNegativeReals)
m.H1 = Var(m.T, within=NonNegativeReals)
m.H2 = Var(m.T, within=NonNegativeReals, bounds=(0, CBmax))

m.cost = Objective(
    expr=sum(lam[t] * m.E[t] + 12 * m.G[t] for t in m.T), sense=minimize
)

m.eq_elec = Constraint(m.T, rule=lambda m, t: eta_ee * m.E[t] == De[t])
m.eq_heat = Constraint(m.T, rule=lambda m, t: m.H1[t] == Dh[t])
m.eq_boiler = Constraint(
    m.T, rule=lambda m, t: eta_ghf * m.G[t] == m.H1[t] + m.H2[t]
)
m.eq_cool = Constraint(m.T, rule=lambda m, t: eta_hc * m.H2[t] == Dc[t])

# The rest of the code (calling the HiGHS solver and extracting results) is not shown here.
```

### About the Code's Structure

- All four GAMS equations (`eq2` through `eq5`) translate directly and without change into four `Constraint`s in Pyomo; since they're all equalities, writing them with `==` is exactly equivalent to `=e=` in GAMS.
- `H2`'s upper bound is applied directly via `bounds=(0, CBmax)` when the variable is defined, instead of a separate constraint; this is exactly equivalent to `H2.up(t) = CBmax` in the GAMS code.
- The `data(t,*)` table in GAMS is replaced with a Python dictionary, from which we extract four time series (`Dh`, `De`, `Dc`, `lam`); this structure is more readable than maintaining four separate dictionaries from the start.
- Since the model is an LP with continuous variables, there's no need for a special interface like `appsi_highs`; a plain `SolverFactory("highs")` works just fine.

## Model Results

Running the model, the HiGHS solver finds the optimal solution (`optimal`) with a total cost of **173,570** monetary units. As noted in the previous section, because all four equations are equalities, this number is simply the cost of a predetermined solution, and the solver had no actual choice between energy-supply routes.

Breaking down the cost shows electricity's share is about 150,703 units (roughly 87% of total cost) and gas's share is about 22,868 units (roughly 13%); this ratio is natural, since the spot electricity price is far higher than the fixed gas price for most of the day. Electricity purchases peak at hour 13 (about 205 units of power, matching that hour's electricity demand peak) and gas purchases peak at hour 11 (about 118 units).

![24-hour chart of the energy hub's electricity and gas purchases against the triple electricity, heat, and cooling demand](./energy-hub-hero.webp)

In the chart above, the purchased-electricity curve follows the electricity demand pattern exactly (with the fixed factor $1/\eta_{ee}$), and gas consumption follows the weighted sum of heating and cooling demand. The absence of any unevenness or pattern shift relative to the demand curves is exactly the "unique solution" behavior described in the previous section.

## Summary and Directions for Extension

The Gcode10.3 model is a simple, transparent starting point for getting familiar with the structure of energy balance in a multi-carrier hub: several energy inputs, several converters with known efficiencies, and several demand outputs. But as we've seen, because the current version of the model has no alternative route for any of the demands, it isn't really an optimization problem with a genuine choice — it's a cost calculation for a fixed configuration.

To turn this model into a genuine optimization problem publishable in a research paper, one could:

- Add at least one alternative route for each demand (say, an electric heat pump for heating or an electric chiller for cooling), so the model genuinely has to choose between electricity and gas.
- Add a CHP unit and binary on/off variables to turn the model into a genuine MIP; this is exactly the direction followed in many energy-hub papers.
- Introduce electricity-price or demand uncertainty with a stochastic or robust approach.
- Connect several energy hubs together in a network, to examine the effects of energy exchange between several buildings or districts.

## Reference

- Soroudi, Alireza. *Power System Optimization Modeling in GAMS*. Springer, 2017. DOI: [10.1007/978-3-319-62350-4](https://doi.org/10.1007/978-3-319-62350-4)

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.
