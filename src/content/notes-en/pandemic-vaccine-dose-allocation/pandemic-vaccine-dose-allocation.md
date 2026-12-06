---
title: "Pandemic Vaccine Allocation: Who Gets Vaccinated First?"
description: "Fair allocation of scarce vaccine doses across population groups in a pandemic, with a linear program and the epsilon-constraint method in Pyomo."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./pandemic-vaccine-dose-allocation_mini.webp"
minimalImageAlt: "Minimal icon of allocating vaccine doses across population groups"
image: "./pandemic-vaccine-dose-allocation.webp"
imageAlt: "Allocating scarce vaccine doses across high-risk population groups in a pandemic"
tags: ["Healthcare Optimization", "Resource Allocation", "Vaccination", "Pyomo", "Multi-Objective Optimization"]
---

When vaccine doses are limited but demand is not, every health ministry faces a painful question: which population group should be vaccinated first? Frontline nurses, adults over sixty-five, chronic patients or workers in critical industries? This is not only an ethical question; answering it well is a precise resource allocation problem. In this note we build a complete mathematical model for vaccine dose allocation and solve it in Python.

## Why This Matters

In the first wave of any pandemic, vaccine supply always lags behind demand. Manufacturers cannot produce billions of doses in a few weeks, and the cold chain and daily injection capacity are limited too. As a result, only a small share of each country's population can be vaccinated at first. Deciding exactly who that small share should be can save thousands of lives, or waste them.

An alliance such as [Gavi](https://www.gavi.org/), the global vaccine alliance, faces this problem at global scale, distributing limited doses among dozens of low-income countries. Within a country, the health ministry has to make the same decision across provinces and age and occupational groups. Both levels ultimately lead to a resource allocation model under limited supply.

The decision has two conflicting goals. The first is minimizing total deaths or hospitalizations, which usually prioritizes the groups with the highest risk of death or the highest transmission rate. The second is equitable access, so that no group is left entirely without vaccine coverage. A good mathematical model must consider both goals at once, not just one.

## The Vaccine Allocation Model

Suppose the population is divided into several priority groups, for example health workers, the elderly, chronic patients and the rest of the adult population. Each group is indexed by $g$ in the set $G$. The population of each group is $N_g$, and the total vaccine supply is $D$.

For each group we define two key parameters. $r_g$ is the death or hospitalization rate if a member of the group is infected, and $w_g$ reflects the group's role in transmitting the disease to the rest of society. The decision variable $x_g$ is the number of doses allocated to group $g$.

The first objective maximizes the number of deaths prevented:

$$
\max \; Z_1 = \sum_{g \in G} x_g \cdot r_g \cdot e
$$

Here $e$ is the vaccine's effectiveness against death, a number between zero and one obtained from clinical trials. The main constraints are:

$$
\sum_{g \in G} x_g \le D
$$

$$
x_g \le N_g \qquad \forall g \in G
$$

$$
x_g \ge q_g \cdot N_g \qquad \forall g \in G
$$

The first constraint respects the total available supply. The second ensures no group receives more doses than its population. The third is the equity floor: $q_g$ is the minimum share of each group that must be covered, and it holds even for low-priority groups.

In its simple form the model is a linear program (LP), since all relations are linear and the variables can be continuous. Adding multi-dose schedules or daily injection capacity extends it to a multi-period program without changing its basic structure.

## Efficiency Versus Equity: Why One Objective Is Not Enough

If we maximize $Z_1$ alone, the solver usually gives all doses to the groups with the highest $r_g$, for example only the very high-risk elderly. That answer is mathematically optimal, but it may leave health workers unvaccinated, which raises the risk of the whole health system collapsing, something the simple objective does not see.

To resolve this conflict, the epsilon-constraint method can be used; it is explained fully in the note on the [epsilon-constraint method for bi-objective optimization](/en/notes/epsilon-constraint-bi-objective/). The first objective (minimizing deaths) remains the main objective, and the second (minimum coverage of each group) becomes a constraint bounded by $\varepsilon$. Gradually varying $\varepsilon$ produces a Pareto front of policies for the decision maker to choose from.

## Implementing It in Python

This model is a good example of the power of open-source tools; no expensive commercial software is needed. With [Pyomo](https://www.pyomo.org/) and a free solver such as [HiGHS](https://highs.dev/), the model can be solved in a few lines of code, even for dozens of population groups and millions of doses.

```python
from pyomo.environ import *

model = ConcreteModel()
groups = ["health_workers", "elderly_65plus", "chronic_patients", "general_adults"]

model.G = Set(initialize=groups)
model.x = Var(model.G, within=NonNegativeReals)

# Total supply limit
model.supply_limit = Constraint(
    expr=sum(model.x[g] for g in model.G) <= total_doses
)

# Equity floor for each group
model.equity_floor = ConstraintList()
for g in model.G:
    model.equity_floor.add(model.x[g] >= min_coverage[g] * population[g])

# The group population cap and the deaths-prevented objective are added the same way.
```

After solving, the output says exactly how many doses go to each group. Repeating the solve for several values of $\varepsilon$ in the equity constraint builds a complete table of policy options, each with a different balance between efficiency and equity.

## Research Potential

Vaccine allocation is one of the most fruitful meeting points of optimization and epidemiology. A common research direction combines the allocation model with disease spread models such as SIR or SEIR. Then $r_g$ is no longer a fixed number but a function of the current state of the epidemic, turning a simple LP into a dynamic, nonlinear optimization problem.

Another direction models uncertainty in vaccine supply, for example when production or distribution delays make $D$ uncertain in each period; two-stage stochastic programming is the natural tool. A third adds geographic and cold chain constraints by combining the allocation model with the routing model in [cold chain vaccine routing](/en/notes/cold-chain-vaccine-routing/), so that "who" and "how it gets there" are solved together.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for COVID-19 vaccines?</h3>
<p>No. The same structure works for any scarce medical resource, such as a new antiviral drug, ICU beds early in a wave or medical oxygen in a crisis. Only the $r_g$ parameters and the equity constraint need to be redefined for that resource.</p>

<h3>Why use a bi-objective approach instead of a single objective?</h3>
<p>Because single-objective optimization usually gives an extreme answer that is hard to defend politically and ethically. The bi-objective approach, explained in the note on the <a href="/en/notes/epsilon-constraint-bi-objective/" style="color:#2563EB; font-weight:bold;">epsilon-constraint method</a>, shows the decision maker a range of options rather than a single number.</p>

<h3>Where should I start learning this kind of modeling in healthcare?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian) is a good starting point. If your problem has its own specific details, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> shortens the path.</p>
