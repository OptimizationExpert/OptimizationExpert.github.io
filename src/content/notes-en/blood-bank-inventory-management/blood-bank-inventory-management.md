---
title: "Blood Bank Inventory Management with Python"
description: "An introduction to managing blood-product inventory as a perishable-inventory control problem in healthcare, and how to solve it with open-source Python tools."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./blood-bank-inventory-management-mini.webp"
minimalImageAlt: "Simple icon of a blood bag and a declining inventory-level chart"
image: "./blood-bank-inventory-management.webp"
imageAlt: "Blood-product inventory chart broken down by bag age, daily demand, and bags discarded due to expiry"
tags: ["Healthcare Optimization", "Inventory Control", "Perishable Inventory", "Linear Programming", "Supply Chain"]
---

Every morning, the person in charge of a large hospital's blood bank is greeted by a spreadsheet. It shows how many blood bags are on hand, broken down by blood type and bag age. A bag donated yesterday and one that arrived three weeks ago are not medically equivalent. Red blood cells have a shelf life of around 42 days, after which they must be discarded.

Every day, the blood bank manager has to decide how much fresh donation to take in. They need to decide which bags to use first so that less gets thrown away. At the same time, they must make sure enough of each blood type is on hand — for a midnight car accident, or an emergency surgery.

This constant tug-of-war between "shortage" on one side and "waste from expiry" on the other is exactly what operations-research literature calls perishable inventory management. The blood bank is one of the highest-stakes applications of this problem in healthcare, and also one of the least well known.

Unlike an ordinary warehouse item that is assumed to keep indefinitely, blood is a product with a ticking clock. If you keep too little inventory, any emergency patient who needs a rare blood type can lose their life — because unlike many other goods, blood cannot be ordered overnight from another supplier.

If you keep too much, a large share of bags will hit their expiry date and have to be discarded. That has a financial cost, and an ethical one too — every discarded bag represents a voluntary donation that went to waste.

The problem the blood bank manager solves every day is, in effect, a multi-objective optimization problem. They must simultaneously minimize the probability of shortage and the rate of waste — all while tomorrow's demand isn't known precisely in advance.

## Why This Matters in the Real World

The World Health Organization estimates that millions of units of blood are discarded worldwide every year. The main cause is inefficient inventory management, not a shortage of donors. In many hospitals, the daily decision of "how much donation to take in today" is still made on gut feeling — based on rules of thumb rather than a formal optimization model. This becomes even more serious when thinking about rare blood types, or crises like a pandemic, where blood donation drops at the same time surgical demand fluctuates.

An optimal blood-inventory model can directly affect two vital metrics: the blood-waste rate and the shortage rate at critical moments. The waste rate has been reported as high as 20-30% in some field studies. Shaving even a few percentage points off either one means financial savings for the health system. More importantly, it means saving a life that would otherwise have been lost. From this angle, this is one of the rare optimization problems whose value can't be measured in dollars alone.

An organization like Canadian Blood Services supplies blood to most of Canada's hospitals, and to manage exactly this trade-off it has defined a simple but effective operational framework. Every hospital reports its daily consumption data. From that, the average daily demand for red blood cells, or ADRD, is computed: the sum of units transfused, discarded, and destroyed, divided by the number of days.

An operational metric called the Inventory Index (II) is then defined — current inventory divided by that same ADRD. It tells the blood bank manager how many days' worth of consumption the current inventory represents. Common guidance recommends keeping red-blood-cell inventory equivalent to 4 to 6 days of consumption, and platelet inventory equivalent to about 2 days of average consumption. This is a simple rule of thumb that approximates the same shortage/waste trade-off, without needing to explicitly solve an optimization model.

The linear-programming model introduced below does exactly this trade-off, but instead of a fixed, identical threshold for every day, it produces an optimal, dynamic decision — one that looks at several bag age-groups at once and is sensitive to the actual conditions of each day. If daily demand is not assumed to be deterministic in this decision, the problem becomes a model under uncertainty. For the fundamentals of this approach, see the note [uncertainty modeling in power-system studies](/en/notes/uncertainty-modeling-note/).

## Mathematical Formulation

The simplest, yet still practical, form of this problem can be modeled as a multi-period linear program (or mixed-integer linear program). Suppose the planning horizon spans $T$ days. Blood bags are categorized into $L$ age groups by how old they are (one day old, two days old, up to the maximum shelf life). Blood is tracked by $G$ standard ABO/Rh groups. In the networked version of the problem, $H$ hospitals in a region are linked together. Before writing the equations, it helps to pin down exactly what each decision variable represents:

$x_{g,t}$ is the amount of fresh blood of group $g$ taken in on day $t$. Every donated unit is a physical, indivisible bag, so this variable is inherently a nonnegative integer. In practice, when the scale of the problem is large (tens to hundreds of units per day), many implementations treat it as continuous or real-valued. This turns the problem into a simple linear program (LP) instead of a slower mixed-integer linear program (MILP). The rounding error from this approximation is usually negligible.

$I_{g,a,t}$ denotes the inventory of bags of group $g$ and age $a$ at the end of day $t$. $w_{g,a,t}$ denotes how much of these same bags was consumed on day $t$. Both, like $x_{g,t}$, are nonnegative integers in principle — treated as nonnegative continuous/real for computational simplicity in practice.

$y_{g,t}$ is the amount of blood of group $g$ discarded on day $t$ because it reached its maximum shelf life. $u_{g,t}$ is the amount of unmet demand (shortage) for the same group on the same day. These two are also nonnegative integers, or continuous/real in the LP approximation.

$\tau_{g,h,h',t}$ is the inter-hospital transfer variable. It represents the amount of blood of group $g$ sent from hospital $h$ to hospital $h'$ on day $t$. This variable is likewise nonnegative integer, or continuous/real in the LP approximation — exactly like the other blood-flow variables in the model.

$z_{h,h',t}$, however, is of a different kind: a binary variable that takes only the value 0 or 1. It indicates whether a transfer shipment between hospital $h$ and $h'$ is activated on day $t$. Every blood shipment between two hospitals has a fixed logistics cost — driving, cold-chain packaging, documentation. This cost is independent of the shipment's volume, so it only needs to be counted once. This is exactly the role a binary variable plays in MILP models.

With these definitions, the base model's objective function (single-hospital, dropping the blood-group dimension for notational simplicity) is:

$$
\min \quad \sum_{t=1}^{T} \Big (c_h \sum_{a} I_{a,t} + c_o \, y_t + c_s \, u_t \Big)
$$

The first term, $c_h \sum_a I_{a,t}$, is the total holding cost of inventory (summed across all age groups) on day $t$. The more bags you keep, the higher the cost of refrigeration and monitoring. The second term, $c_o \, y_t$, is the cost of discarding expired bags on that same day — or its ethical/financial penalty.

The third term, $c_s \, u_t$, is the cost or penalty of unmet demand on that same day. Typically $c_s$ is chosen to be far larger than $c_h$ and $c_o$, because the consequence of a blood shortage — especially in an emergency — cannot be compared with any ordinary financial cost. Summing these three costs over the entire $T$-day horizon is exactly the trade-off the blood bank manager makes intuitively every day — only now expressed as a single number that can be minimized.

The model's first constraint is the inventory balance between consecutive days, for each age group. Today's inventory of age $a$ equals yesterday's inventory of age one day younger, minus what was consumed from it:

$$
I_{a,t} = I_{a-1,t-1} - w_{a-1,t} \quad \forall a>1,\; t
$$

This equation effectively simulates bags "aging" day by day. A bag that was three days old yesterday, if not consumed, is four days old today. But this equation alone doesn't say where fresh inventory comes from. For the first age group ($a=1$), a separate equation is needed — one that ties inventory directly to the input variable $x_t$:

$$
I_{1,t} = x_t - w_{1,t} \quad \forall t
$$

In other words, one-day-old inventory at the end of day $t$ equals exactly the blood taken in that same day ($x_t$), minus whatever amount of these fresh bags was immediately consumed ($w_{1,t}$). Together, these two equations model the entire inventory chain: one for $a=1$, connecting input to inventory, and one for $a>1$, handling the daily aging. No gap is left between the moment blood enters the system and the moment it is consumed or discarded. The second constraint is the demand-allocation (FIFO) rule:

$$
\sum_{a} w_{a,t} = d_t - u_t \quad \forall t
$$

This equation says the total consumed across all age groups must equal exactly the demand of day $t$ minus that day's shortage. To make sure consumption actually starts from the oldest bags rather than arbitrarily, implementations typically place a priority on older age groups — or use an escalating holding cost, so the solver itself picks older bags first. Bags that reach the maximum age group ($a=L$) and go unconsumed automatically flow into the waste variable $y_t$.

One point simplified so far is that the input variable $x_{g,t}$ shouldn't be able to accept any amount without a cap. What can enter the system on day $t$ is limited to the blood that was actually donated, or is expected to be donated. This limit enters the model through a simple constraint:

$$
x_{g,t} \leq s_{g,t} \quad \forall g,t
$$

where $s_{g,t}$ is the actual supply capacity — the amount of blood of group $g$ that becomes available to the blood bank on day $t$. This is itself a model input parameter, assumed known in advance, just like demand $d_t$. That is, the optimization model doesn't forecast this number; it receives it as a fixed daily input. The model simply decides how much of this known supply to accept, and which bags get consumed, and where shortage or waste occurs.

An important point simplified in the formulation above is that in the real world, both inventory and demand need to be tracked by blood group too, not just bag age. That is, the variables above should carry an added index $g$: $I_{g,a,t}$, $w_{g,a,t}$, $y_{g,t}$, $u_{g,t}$, and demand $d_{g,t}$, where $g$ is one of the eight standard ABO/Rh groups — O-negative, A-positive, AB-negative, and so on.

This breakdown matters a great deal because blood groups aren't equally compatible with each other. O-negative, for instance, can be transfused to any group in an emergency as the universal donor, but its supply is usually more limited than its demand. Every group has its own demand curve and its own shortage/waste risk.

Once inventory and demand are tracked by blood group this way, a natural and highly practical extension opens up: coordinating across several hospitals rather than modeling each hospital in isolation. This extension brings the problem close to a transfer-oriented problem, similar to [the time-dependent vehicle-routing problem for fuel tankers](/en/notes/time-dependent-vrp/), except that the good being moved is blood bags rather than general freight.

Imagine the first hospital is short of O-negative on a given day. In the same city or region, a second hospital has surplus inventory of the same group on that same day, nearing its expiry date. With the variables $\tau_{g,h,h',t}$ and $z_{h,h',t}$ defined above, this situation can be modeled directly. The transferred amount $\tau$ is added to both hospitals' inventory balances (leaving $h$, arriving at $h'$). The following linking constraint ensures the transfer is only allowed when the activation binary variable is also on:

$$
\tau_{g,h,h',t} \leq M \, z_{h,h',t} \quad \forall g,h,h',t
$$

where $M$ is a large constant — a reasonable upper bound on shipment volume. In this type of constraint, a continuous/integer variable only takes a nonzero value if a binary variable is active. This is one of the most widely used modeling patterns in mixed-integer programming. Here it plays exactly the role it plays in the real world: the fixed setup cost of each blood-transfer trip, independent of how many units are moved on that trip.

This is exactly the logic behind national blood-inventory-sharing systems, like the framework used by Canadian Blood Services mentioned above. These systems show the inventory of every hospital in a network simultaneously, broken down by blood group. That way, a surplus at one point can offset a shortage at another before it turns into a crisis or waste.

Mathematically, this extension turns the problem from a single-location inventory model into a combined inventory-transshipment model. It works over a network of hospitals and considers the age dimension, the blood-group dimension, and the location dimension all at once. Unlike the base model, which was a pure linear program, it is now a mixed-integer linear program (MILP) because of the binary variable $z$.

## Implementation in Python

The good news is that solving this model doesn't require any expensive commercial software. At the scale of a single hospital, or even a regional network, this problem has entirely manageable dimensions. Even if we want to make ordering decisions discrete too (mixed-integer linear), open-source Python libraries handle it easily. The model can be written with [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/). It can be solved with free solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) — the same tools used in many of the problems on this site.

For stochastic versions of the problem — that is, when daily demand isn't deterministic — there are two routes. One can work with Monte Carlo simulation over multiple demand scenarios, or use two-stage stochastic programming. This brings the model closer to reality. What's nice is that the number of variables is small (a limited number of age groups times a relatively short time horizon), so even free solvers on an ordinary laptop can solve this model in a fraction of a second. That means any small or medium hospital, with no budget for commercial software, could implement this model starting tomorrow.

## Research and Academic Opportunities

Blood inventory management is a field that still hasn't been explored nearly enough — there is plenty of room for a thesis or a paper. One attractive research direction is combining this model with uncertainty in both demand and supply, using stochastic programming or robust optimization — for situations where both blood donation (say, around holidays or crises) and surgical demand fluctuate heavily.

Another direction is extending the model from a single hospital to a regional network, where several hospitals and blood-transfer stations work together. The decision to move bags nearing expiry between hospitals would need to be added to the model — a combination of inventory and routing problems. Machine-learning models could also be combined with this optimization model: these models could forecast daily demand based on the calendar (holidays, traffic-accident season). The result would be a complete decision-support system for blood banks.

Given that this field carries both theoretical research weight and a clear practical application, it's a very appealing option. Its theoretical weight is the mathematical modeling of perishable inventory; its practical application is saving lives and reducing waste. For researchers looking for a topic with direct social impact, this is a strong choice.

Another dimension that makes this problem more complex — and at the same time more practical — is the need to break down inventory by blood antigen characteristics, not just bag age. For example, hospitals typically need to keep a separate portion of O-negative inventory on hand, as well as antigen-negative blood like K-negative. This reserve is for patients with recurring needs, such as women of childbearing age or patients with specific antibodies.

This means the inventory model no longer has just one dimension (bag age). It must simultaneously model both age group and antigen category — an additional decision dimension that's less covered in the academic literature on perishable inventory.

Another research direction is replacing the assumption of fully random demand. Instead, one could use forecasting based on pre-scheduled surgeries — something like what's used under the Maximum Surgical Blood Order Schedule, as an input $d_t$ to the model. This type of forecast is directly tied to input data, since a schedule of pre-planned surgeries is exactly the source that makes tomorrow's blood demand predictable.

Even seemingly small details can enter the formulation. For instance, avoiding delivery of a large number of bags with identical expiry dates to one hospital, because managing them all at once is operationally difficult. This can enter the model as a diversity constraint on expiry dates. It's a good example of how real operational details of the blood supply chain can push a relatively simple mathematical model toward a more genuinely industrial application.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>Does this model apply only to blood?</h3>
<p>No. The same perishable-inventory framework applies elsewhere with minor changes — vaccines, especially within the cold chain; platelets, whose shelf life is even shorter than red blood cells; medications nearing expiry; and perishable food items in a supply chain.</p>

<h3>Are hospitals already managing this trade-off in some form today?</h3>
<p>Yes — many hospitals already use a simple metric called the Inventory Index: current inventory divided by average daily demand. This metric is a rule of thumb for the "how much should we order today" decision. The optimization model introduced in this note turns that same logic into a precise, up-to-date decision — instead of a fixed, identical threshold for every day — one that looks at several bag age groups and several real-world constraints at once.</p>

<h3>Where should I start to learn how to model problems like this?</h3>
<p>If you want to learn the fundamentals of mathematical modeling and linear programming from the ground up, the <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization Modeling</a> course is a good starting point.</p>

<h3>How can demand uncertainty be brought into this model?</h3>
<p>The demand- and supply-uncertainty part is typically modeled with stochastic programming or scenario generation. If you're interested in learning these techniques, see the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health-System Optimization and Decision-Making with Python</a> course. For a custom implementation of this model for your own organization, you can also reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>

![Coordinating blood inventory across hospitals: a hospital short on O-negative receives a transfer of surplus, near-expiry blood of the same type from another hospital](./blood-transshipments.webp)
