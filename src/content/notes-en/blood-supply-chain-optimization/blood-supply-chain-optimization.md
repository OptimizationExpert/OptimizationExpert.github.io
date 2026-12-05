---
title: "Blood Supply Chain: When Inventory Has an Expiry Date"
description: "Optimizing blood collection, storage, and distribution across hospitals while accounting for blood's perishability, expiry dates, and limited voluntary donor supply."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./blood-supply-chain-optimization_mini.webp"
minimalImageAlt: "Simple icon of a blood drop and a distribution network between donation centers and hospitals"
image: "./blood-supply-chain-optimization.webp"
imageAlt: "Conceptual diagram of the blood supply chain from donation centers through an age-classified blood bank to hospitals"
tags: ["Healthcare Optimization", "Blood Supply Chain", "Perishable Supply Chain", "Integer Linear Programming", "OR-Tools"]
---

Blood is one of the strangest goods a supply chain has to manage. You can't stockpile it in a warehouse and hold it for peak season. Nor can you scale up production on schedule — supply depends entirely on people's voluntary decision to donate. Demand, too, especially in emergency departments and operating rooms, can be unpredictable on any given day.

Most important of all, every unit of blood has a limited shelf life. Red blood cells last about 42 days, and platelets only a few days. If a unit doesn't reach a patient within that window, it has to be discarded. This combination of uncertain supply, variable demand, and severe perishability is what makes this field so complex. For that reason, the blood supply chain is one of the most complex and critical optimization problems in healthcare.

Blood banks and hospitals face the same problem every single day. Current blood inventory consists of units of different ages — from freshly collected to near-expiry. A decision has to be made about how much of this inventory to ship to which hospital, and how much to hold back for future days. If inventory is low, a decision has to be made about whose demand goes unmet or delayed. Getting this wrong carries two kinds of heavy cost: one is the waste of blood that could have been life-saving, the other is a shortage at the exact moment a patient critically needs it.

## Mathematical Formulation

The problem can be modeled as an integer linear program over a multi-day planning horizon. Let the planning horizon be the set of days $T=\{1,\dots,H\}$. Take the maximum shelf life of a unit of blood as $L$ days, so a unit's age can be any number from $0$ to $L-1$. The variable $x_t$ denotes the number of units of blood collected on day $t$. The variable $I_{t,a}$ denotes the inventory of units of age $a$ at the end of day $t$. The variable $u_{t,a}$ denotes the number of units of age $a$ allocated (shipped) to hospitals on day $t$. $w_t$ is the number of units that have reached the maximum permitted age and went unconsumed (and are therefore discarded). $z_t$ is the shortage (unmet demand) on day $t$.

The age-based inventory balance is the heart of this model. Each age's inventory on a given day comes from the inventory one day younger on the previous day, minus the amount consumed from it. Freshly collected units form age zero:

$$
I_{t,0} = x_t - u_{t,0}, \qquad I_{t,a} = I_{t-1,a-1} - u_{t,a} \; \text{ for } a=1,\dots,L-1
$$

Units whose age has reached $L-1$ and are not consumed that same day must be recorded as waste the following day. This relationship is written as: $w_t = I_{t-1,L-1} - u_{t,L-1}$. Each day's demand must also either be met from available inventory or recorded as shortage:

$$
\sum_{a=0}^{L-1} u_{t,a} + z_t = d_t
$$

The objective function minimizes a combination of four cost types: collection and testing cost, inventory-holding cost, a heavy waste penalty, and a far heavier shortage penalty — since the human cost of a blood shortage isn't comparable to any financial cost. This combination of costs is expressed as:

$$
\min \; \sum_{t \in T} \left( c^{col} x_t + \sum_{a} c^{hold} I_{t,a} + c^{was} w_t + c^{short} z_t \right)
$$

An interesting feature of the model is that by adjusting the relative weight of these cost coefficients, the allocation policy itself can be shaped — for instance, weighting $c^{was}$ more heavily naturally causes the model to adopt a FIFO (first-in, first-out by age) policy, allocating older units first, without needing to write that rule as a separate constraint.

## Why This Matters

Blood-transfusion organizations around the world face a notable waste rate on collected blood inventory every year, while at the same time many hospitals — especially in remote areas or during sudden crises (mass-casualty accidents, emergency surgeries, natural disasters) — face shortages. This contradiction, waste at one point and shortage at another, is exactly what supply-chain optimization can solve: not by producing more blood (which isn't possible), but by allocating existing inventory more intelligently across centers. Even a few percentage points of improvement in the waste rate, or a few hours' reduction in shortage-response time, can directly translate into more lives saved. In this sense, it's one of the rare optimization problems whose impact can be seen directly in human lives saved, not just in cost savings.

## Research and Academic Capacity

The blood supply chain is one of the most active research sub-areas at the intersection of optimization, perishable-inventory management, and health optimization, and it offers plenty of capacity for a thesis or paper. A common research direction is adding uncertainty to the model: both supply (the number of donors on a given day is unknown) and demand (hospital needs, especially in emergencies, are random) can be modeled with stochastic programming or robust optimization. Another direction is multi-echelon network design: which cities should host a central blood bank, and which hospitals should connect to which bank — itself a facility-location problem with an added layer of perishability. A third direction is coordination across blood types (ABO and Rh groups), each with a different supply-and-demand pattern, where the limited possibility of cross-group substitution (such as O-negative donation to all groups) adds interesting complexity to the model. This field is a strong setting both for operations-research students and for interdisciplinary research with medical and public-health schools.

## Implementation in Python

The good news is that solving this model requires no expensive commercial software. Since the problem structure is a mixed-integer linear program with continuous variables (blood quantities), it can be modeled directly with [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](http://www.pyomo.org/) and solved with open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/). For larger-scale problems with more logical constraints (such as blood-group substitution rules), Google's [OR-Tools](https://developers.google.com/optimization), and particularly its CP-SAT module, is also a very powerful and free option, since it handles combinatorial and conditional constraints well. For modeling the distribution network itself (which blood bank connects to which hospital), [NetworkX](https://networkx.org/) is helpful for analyzing and visualizing the network structure. This means a student or researcher can take this entire problem — from mathematical modeling through solving and analyzing the results — using only open-source Python tools and no license cost at all.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>Why can't the blood supply chain be modeled like an ordinary goods supply chain?</h3>
<p>Because the shelf-life constraint (inventory age) and the inability to produce to meet demand (supply only comes through voluntary donation) are two distinctive features that most classical inventory models like EOQ don't account for. For this reason, specialized perishable-inventory models with an age structure are needed.</p>

<h3>Is this model applicable to other drugs with an expiry date too?</h3>
<p>Yes — the model's structure (age-based inventory balance, waste penalty, and shortage penalty) is applicable with minor changes to any other perishable good, such as vaccines, plasma, or even food items sensitive to spoilage.</p>

<h3>Where should I start if I want to actually implement models like this?</h3>
<p>The best starting point is getting familiar with linear-programming modeling and open-source Python tools for routing and network-allocation problems. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing and Supply Chain Optimization with Python</a> course teaches exactly these skills with OR-Tools. For a custom implementation at your own organization, you can also use the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
