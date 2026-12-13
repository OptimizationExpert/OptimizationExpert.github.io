---
title: "From GAMS to Python: Two-Echelon Supply Chain Network Design"
description: "Translate a plant-to-distribution-center-to-customer network design model from GAMS to Pyomo, with the subtle GAMS-to-Python differences that most often cause bugs."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./gams-to-python-supply-chain-network_mini.webp"
minimalImageAlt: "GAMS code translating into Pyomo code, with a two-echelon supply chain network of plants, distribution centers, and retailers"
image: "./gams-to-python-supply-chain-network.webp"
imageAlt: "A GAMS model translated into a Python (Pyomo) model, above a two-echelon supply chain network design: two plants, two distribution centers, and customers"
tags: ["Optimization", "Python", "GAMS", "Pyomo", "Supply Chain", "MILP", "Facility Location"]
---

Supply chain network design models answer a deceptively simple question: given a set of plants and candidate distribution centers (DCs), which DCs should be opened, and how should product flow from plants through those DCs to meet customer demand at the lowest total cost? It's a direct generalization of the [facility location problem](/en/notes/facility-location-problem/), with an extra layer of flow between two echelons instead of one.

Many of these models were originally built in GAMS and are now being rewritten in Python, usually with [Pyomo](/en/notes/pyomo-solvers/). The mathematics doesn't change in translation — but the code does, in ways that are easy to get subtly wrong. This note walks through the full translation: the formulation, the GAMS code, the Pyomo code, and the specific places where the translation can quietly produce a wrong (but still feasible-looking) answer.

## The Mathematical Formulation

**Sets**

- $i \in I$: plants
- $j \in J$: candidate distribution centers
- $k \in K$: customers

**Parameters**

- $\text{cap}_i$: production capacity of plant $i$
- $\text{fcost}_j$: fixed cost of opening DC $j$
- $\text{dccap}_j$: throughput capacity of DC $j$, if opened
- $\text{dem}_k$: demand of customer $k$
- $\text{tcost1}_{ij}$: unit transportation cost from plant $i$ to DC $j$
- $\text{tcost2}_{jk}$: unit transportation cost from DC $j$ to customer $k$

**Decision variables**

- $x_{ij} \ge 0$: quantity shipped from plant $i$ to DC $j$
- $w_{jk} \ge 0$: quantity shipped from DC $j$ to customer $k$
- $y_j \in \{0, 1\}$: 1 if DC $j$ is opened, 0 otherwise

**Objective: minimize total cost**

$$
\begin{aligned}
&\min z = \sum_j \text{fcost}_j \, y_j + \sum_i \sum_j \text{tcost1}_{ij} \, x_{ij}\\
&+\,\sum_j \sum_k \text{tcost2}_{jk} \, w_{jk}

\end{aligned}
$$

**Constraints**

Plant capacity — a plant cannot ship more than it can produce:

$$

\sum_j x_{ij} \le \text{cap}_i \quad \forall i

$$

DC flow balance — whatever arrives at a DC must leave it (no accumulation):

$$

\sum_i x_{ij} = \sum_k w_{jk} \quad \forall j

$$

DC capacity, linked to the open/closed decision — a DC can only pass through product if it is open, and never more than its capacity:

$$

\sum_k w_{jk} \le \text{dccap}_j \, y_j \quad \forall j

$$

Customer demand — every customer's demand must be fully met:

$$

\sum_j w_{jk} = \text{dem}_k \quad \forall k

$$

That third constraint is the one that makes this a facility-location-style problem rather than a plain transportation problem: it ties the continuous flow variable $w_{jk}$ to the binary $y_j$, so flow can only exist through a DC that the model has chosen to open. Getting this formulation right in the first place is itself a modeling skill worth developing deliberately — see [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) for more on how to go from a word problem like this one to a correct set of constraints.

## The GAMS Code

```gams
SETS
    i plants / plant1, plant2 /
    j distribution centers / dc1, dc2 /
    k customers / cust1, cust2, cust3 /;

PARAMETERS
    cap(i) plant capacity
        / plant1 500, plant2 400 /
    fcost(j) fixed cost of opening DC
        / dc1 8000, dc2 7000 /
    dccap(j) DC throughput capacity
        / dc1 600, dc2 500 /
    dem(k) customer demand
        / cust1 250, cust2 300, cust3 200 /;

TABLE tcost1(i,j) plant-to-DC unit transport cost
            dc1   dc2
   plant1    4     6
   plant2    5     3;

TABLE tcost2(j,k) DC-to-customer unit transport cost
          cust1  cust2  cust3
   dc1      2      3      4
   dc2      3      2      3;

VARIABLES
    z total cost;

POSITIVE VARIABLES
    x(i,j) flow from plant to DC
    w(j,k) flow from DC to customer;

BINARY VARIABLES
    y(j) 1 if DC j is opened;

EQUATIONS
    obj
    plantcap(i)
    dcbal(j)
    dccap_eq(j)
    demand_eq(k);

obj..           z =e= sum(j, fcost(j)*y(j))
                     + sum((i,j), tcost1(i,j)*x(i,j))
                     + sum((j,k), tcost2(j,k)*w(j,k));

plantcap(i)..   sum(j, x(i,j)) =l= cap(i);

dcbal(j)..      sum(i, x(i,j)) =e= sum(k, w(j,k));

dccap_eq(j)..   sum(k, w(j,k)) =l= dccap(j)*y(j);

demand_eq(k)..  sum(j, w(j,k)) =e= dem(k);

MODEL scnd /all/;
SOLVE scnd USING MIP MINIMIZING z;

DISPLAY x.l, w.l, y.l, z.l;
```

## Translating Line by Line

| GAMS | Pyomo | Note |
|---|---|---|
| `SETS i / plant1, plant2 /` | `model.I = Set(initialize=['plant1', 'plant2'])` | Explicit Python list instead of a `/ ... /` literal |
| `PARAMETERS cap(i) / ... /` | `cap = {'plant1': 500, 'plant2': 400}` | Plain dict, keyed by set member |
| `TABLE tcost1(i,j) ...` | `tcost1 = {('plant1','dc1'): 4, ...}` | 2D table becomes a dict keyed by a tuple |
| `POSITIVE VARIABLES x(i,j)` | `model.x = Var(model.I, model.J, within=NonNegativeReals)` | |
| `BINARY VARIABLES y(j)` | `model.y = Var(model.J, within=Binary)` | |
| `=e=` / `=l=` / `=g=` | `==` / `<=` / `>=` | |
| `EQUATIONS obj.. ...` | `model.obj = Objective(expr=..., sense=minimize)` | |
| indexed equation `plantcap(i).. ...` | `model.plantcap = Constraint(model.I, rule=plantcap_rule)` | A family of constraints, one per `i` |
| `SOLVE scnd USING MIP MINIMIZING z;` | `SolverFactory('cbc').solve(model)` | |

## The Pyomo Code

```python
from pyomo.environ import (
    ConcreteModel, Set, Var, Objective, Constraint,
    NonNegativeReals, Binary, minimize, SolverFactory
)

model = ConcreteModel()

model.I = Set(initialize=['plant1', 'plant2'])
model.J = Set(initialize=['dc1', 'dc2'])
model.K = Set(initialize=['cust1', 'cust2', 'cust3'])

cap = {'plant1': 500, 'plant2': 400}
fcost = {'dc1': 8000, 'dc2': 7000}
dccap = {'dc1': 600, 'dc2': 500}
dem = {'cust1': 250, 'cust2': 300, 'cust3': 200}

tcost1 = {
    ('plant1', 'dc1'): 4, ('plant1', 'dc2'): 6,
    ('plant2', 'dc1'): 5, ('plant2', 'dc2'): 3,
    # continue the rest of the plant-to-DC combinations, exactly matching the GAMS table
}
tcost2 = {
    ('dc1', 'cust1'): 2, ('dc1', 'cust2'): 3, ('dc1', 'cust3'): 4,
    ('dc2', 'cust1'): 3, ('dc2', 'cust2'): 2, ('dc2', 'cust3'): 3,
}

model.x = Var(model.I, model.J, within=NonNegativeReals)
model.w = Var(model.J, model.K, within=NonNegativeReals)
model.y = Var(model.J, within=Binary)

model.obj = Objective(
    expr=sum(fcost[j] * model.y[j] for j in model.J)
         + sum(tcost1[i, j] * model.x[i, j] for i in model.I for j in model.J)
         + sum(tcost2[j, k] * model.w[j, k] for j in model.J for k in model.K),
    sense=minimize,
)

# The flow-balance constraint, the DC-capacity-and-selection constraint, the demand
# constraint, and the plant-capacity constraint below are all defined the same way:
# a rule function registered against the relevant index set.

def plantcap_rule(model, i):
    return sum(model.x[i, j] for j in model.J) <= cap[i]
model.plantcap = Constraint(model.I, rule=plantcap_rule)

def dcbal_rule(model, j):
    return sum(model.x[i, j] for i in model.I) == sum(model.w[j, k] for k in model.K)
model.dcbal = Constraint(model.J, rule=dcbal_rule)

def dccap_rule(model, j):
    return sum(model.w[j, k] for k in model.K) <= dccap[j] * model.y[j]
model.dccap_eq = Constraint(model.J, rule=dccap_rule)

def demand_rule(model, k):
    return sum(model.w[j, k] for j in model.J) == dem[k]
model.demand_eq = Constraint(model.K, rule=demand_rule)

solver = SolverFactory('cbc')
results = solver.solve(model)
```

![Which distribution center should stay open? Two plants feed into one opened and one closed distribution center, which together must fully meet customer demand](./gams-to-python-supply-chain-network-mid.webp)

## Subtle Differences That Cause Bugs

A few things about this translation deserve extra attention, because they tend to produce a model that *runs* without error but gives the wrong answer — or crashes somewhere unexpected.

- **GAMS defaults undeclared values to zero; Python raises `KeyError`.** If `tcost1[i, j]` is missing for some pair in GAMS, GAMS silently treats it as 0 in any sum. In Python, the same missing key throws a `KeyError` the moment it's accessed. This is a trade: GAMS's leniency can hide a data-entry mistake, while Python's strictness surfaces it immediately — but only if you don't instinctively reach for `dict.get(key, 0)` to "fix" the crash, which brings back the exact silent-zero behavior you may not want.
- **`$` domain and conditional filters have no direct equivalent.** A `$`-filtered sum in GAMS (shipping only to compatible DCs, say) becomes an explicit Python `if` inside the comprehension or a pre-filtered list of valid pairs. There's no automatic translation — each filter has to be found and rewritten by hand.
- **GAMS set labels are case-insensitive; Python dictionary and set lookups are not.** `'DC1'` and `'dc1'` are the same thing to GAMS but different keys to Python. A mismatch in case between where a set is defined and where it's indexed produces a `KeyError`, not a wrong number — annoying to hit, but at least it won't silently compute something incorrect.
- **An inequality direction flip is easy to introduce and hard to spot.** Swapping `<=` and `>=` while translating `=l=` and `=g=` under time pressure doesn't throw any error at all. It just makes the model infeasible, or — worse — feasible but describing a different problem. If a translated model behaves strangely, checking that every inequality still points the same way it did in the source is one of the first things worth doing; see [diagnosing an infeasible model](/en/notes/infeasible-model-diagnosis/) for a more general way to track problems like this down.

## Why This Matters in Practice

Network design decisions like this one are expensive to get wrong, because they usually come with capital commitments: opening a DC means signing a lease or building a facility, not just flipping a software setting. [Danone](https://www.danone.com/) has publicly discussed using network optimization of this kind to decide where to locate and how to size distribution facilities across its supply chain — the same core structure as the model above, just at a scale with many more plants, DCs, and customer zones.

## Taking This Further: Academic and Research Extensions

The deterministic two-echelon model above is a starting point, not an endpoint. Several extensions show up regularly in the research literature and in real projects:

- **Stochastic, two-stage network design.** Demand and cost parameters are rarely known with certainty at the time a DC must be opened. A two-stage stochastic program treats the opening decision $y_j$ as a first-stage, here-and-now decision, and the flow decisions $x$ and $w$ as second-stage, scenario-dependent recourse — letting the model hedge against demand uncertainty rather than optimize for a single forecast.
- **A third network tier.** Many real networks have more than two echelons — plants feeding regional DCs feeding local DCs feeding customers. The formulation extends naturally by adding another set and another pair of flow variables and balance constraints, but the model grows quickly, and so does the solve time.
- **Multi-objective design with carbon cost.** Rather than minimizing cost alone, a second objective — total transportation-related emissions — can be added, either as a weighted term in the objective or handled properly with a method like [epsilon-constraint for bi-objective problems](/en/notes/epsilon-constraint-bi-objective/), which avoids the awkwardness of trying to pick a single weight between dollars and emissions.

## Solving It in Python

For a model this size, [Pyomo with an open-source MILP solver](/en/notes/pyomo-solvers/) such as CBC or HiGHS is usually enough — the model above solves in well under a second. As the number of plants, DCs, and customers grows into the hundreds, it's worth profiling solve time directly and considering a commercial solver if CBC starts to struggle; the modeling layer (Pyomo) does not need to change, only which `SolverFactory` string is passed to it. If you're migrating an existing GAMS workflow that reads from GDX files, the `gdxpds` package can read those files directly into the same Python dictionaries used above, so the data pipeline doesn't need to be rebuilt from scratch.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why does the DC capacity constraint multiply capacity by the binary variable $y_j$ instead of just writing $\sum_k w_{jk} \le \text{dccap}_j$?</h3>
<p>Because without $y_j$ in that constraint, nothing stops the model from shipping product through a "closed" DC. Multiplying by $y_j$ forces the DC's throughput to zero whenever $y_j = 0$, and allows up to its full capacity whenever $y_j = 1$ — this is exactly what links the discrete open/close decision to the continuous flow variables, and it's the same linking pattern used in the <a href="/en/notes/facility-location-problem/">facility location problem</a>.</p>

<h3>Can I reuse this structure for a problem that isn't about physical shipping?</h3>
<p>Yes. The underlying pattern — binary "open/select" decisions linked to continuous flow or allocation decisions through a capacity constraint — shows up well beyond logistics: assigning servers to data centers, routing calls through switching centers, even deciding which bank branches to keep open. If you can draw your problem as nodes and flows between them with a yes/no decision at each node, this formulation likely applies directly.</p>

<h3>My translated model runs but gives a different objective value than GAMS. Where should I look first?</h3>
<p>Start with the data, not the formulation. The most common cause is a transportation-cost table transcribed with rows and columns swapped, or a parameter dictionary missing an entry that GAMS was silently treating as zero. Print every parameter dictionary's size and a few sample values right after loading it and compare against the GAMS listing file before suspecting the constraints themselves — see <a href="/en/notes/infeasible-model-diagnosis/">diagnosing an infeasible model</a> for a broader checklist, most of which applies equally well to "wrong but feasible" results.</p>
