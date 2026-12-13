---
title: "Seasonal Commodity Storage: When to Buy, When to Sell?"
description: "A linear optimization model for seasonal commodity buy/store/sell decisions, balancing harvest-season purchase prices against storage cost and off-season sale prices."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./seasonal-storage-arbitrage-problem_mini.webp"
minimalImageAlt: "Minimal illustration of a grain harvester, a storage silo, and a delivery truck with a harvest-to-off-season price curve"
image: "./seasonal-storage-arbitrage-problem.webp"
imageAlt: "Seasonal storage arbitrage: when to buy, when to sell, centered on a storage silo"
tags: ["Inventory Control", "Supply Chain", "Linear Programming", "Price Arbitrage", "Seasonal Storage", "PuLP"]
---

Imagine a grain silo manager. At harvest time, grain is cheap and abundant. Months later, in the off-season, it's scarce and expensive. The manager's job is to decide, month by month: how much grain to buy, how much to hold in storage, and how much to sell — all while storage capacity is limited and holding inventory isn't free. This is a classic case of seasonal price arbitrage through storage.

## Not the Newsvendor, Not Safety Stock

This problem is often confused with the newsvendor problem or safety-stock models, but it's a different animal. The newsvendor problem is about a single period with uncertain demand and a one-shot stocking decision. Safety stock is about buffering against demand variability under continuous replenishment. Here, by contrast, demand for storage capacity is driven by a known seasonal price curve, not by demand uncertainty — this is the classic Warehouse Problem: a multi-period decision about temporal price arbitrage.

## Why This Matters in the Real World

Commodity trading giants like Cargill run large parts of their business on exactly this logic: buy agricultural commodities cheaply at harvest, store them, and sell later at a higher price. The same logic applies to natural gas storage — utilities inject gas into underground storage in summer when prices are low and withdraw it in winter when prices (and demand) spike. Getting the buy/store/sell schedule right, at scale, is worth real money.

![Silo inventory level over time, alongside market price](./seasonal-storage-arbitrage-problem-mid.webp)

## Mathematical Formulation

$$
\max \sum_{t=1}^{T} \big(p_t\, s_t - p_t\, b_t - h\, I_t\big)

$$

$$

I_t = I_{t-1} + b_t - s_t \qquad \forall t = 1,\dots,T

$$

$$

0 \le I_t \le C, \qquad b_t \le R^{in}, \qquad s_t \le R^{out}

$$

Here $b_t$ and $s_t$ are the amounts bought and sold in period $t$, $I_t$ is the inventory level, $p_t$ is the market price, $h$ is the per-unit holding cost, $C$ is storage capacity, and $R^{in}$/$R^{out}$ are the maximum amounts that can be bought in or shipped out per period.

## Scope for Academic and Research Work

This problem opens onto several research directions: modeling price as stochastic rather than known in advance, applying mean-variance or Value-at-Risk (VaR) risk models to the trading decision, and extending to multiple commodities and multiple warehouses simultaneously.

## Implementation in Python

This is a linear program, solvable directly with [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](https://www.pyomo.org/) and a free solver like HiGHS or CBC. For a broader look at supply-chain and transportation optimization in Python, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> course.

```python
import pulp

# Illustrative monthly commodity price (USD per kg); price bottoms out
# during the harvest months and peaks in the off-season
months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
price = {"Jan": 10.50, "Feb": 9.80, "Mar": 9.20, "Apr": 8.70,
         "May": 7.80, "Jun": 7.50, "Jul": 8.20, "Aug": 9.00,
         "Sep": 9.90, "Oct": 10.80, "Nov": 11.60, "Dec": 12.30}

CAPACITY, MAX_BUY, MAX_SELL = 500_000, 120_000, 120_000  # kg
HOLDING_COST, TRANSACTION_COST = 0.035, 0.005             # USD per kg

model = pulp.LpProblem("Seasonal_Storage_Arbitrage", pulp.LpMaximize)
month_ids = list(range(len(months)))
buy = pulp.LpVariable.dicts("buy", month_ids, lowBound=0, upBound=MAX_BUY)
sell = pulp.LpVariable.dicts("sell", month_ids, lowBound=0, upBound=MAX_SELL)
inventory = pulp.LpVariable.dicts("inventory", month_ids, lowBound=0, upBound=CAPACITY)

# Objective: maximize profit = sales revenue - purchase cost
# - holding cost - small transaction cost
model += pulp.lpSum(
    price[months[i]] * sell[i] - price[months[i]] * buy[i]
    - HOLDING_COST * inventory[i] - TRANSACTION_COST * (buy[i] + sell[i])
    for i in month_ids
)

# Inventory balance each month, with zero inventory at the start and end of the year
prev_inventory = 0
for i in month_ids:
    model += inventory[i] == prev_inventory + buy[i] - sell[i]
    prev_inventory = inventory[i]
model += inventory[month_ids[-1]] == 0

model.solve(pulp.PULP_CBC_CMD(msg=False))

clean = lambda x: 0.0 if abs(x) < 1e-6 else x  # fix near-zero rounding errors like -0.0

print(f"Optimal total profit: ${pulp.value(model.objective):,.0f}\n")
print(f"{'Month':<10}{'Price':>10}{'Buy':>12}{'Sell':>12}{'End Inventory':>18}")
for i, m in enumerate(months):
    print(f"{m:<10}{price[m]:>10,.2f}{clean(buy[i].value()):>12,.0f}"
          f"{clean(sell[i].value()):>12,.0f}{clean(inventory[i].value()):>18,.0f}")
```

Note: PuLP versions 4 and later have a different API structure than shown above. If you're following along, install the classic version with `pip install "pulp<3"`.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only apply to agricultural commodities?</h3>
<p>No — it applies to any storable commodity with seasonal price swings: natural gas, industrial metals, and many other goods follow the same pattern.</p>

<h3>Why solve this problem with linear programming instead of constraint programming?</h3>
<p>The objective and every constraint here are linear in the decision variables, so a linear program finds the global optimum efficiently and reliably at any practical scale. Constraint programming shines when the problem has combinatorial logic — sequencing, assignment, scheduling rules — which isn't the case here. For a deeper look at when each approach fits, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> course.</p>

<h3>What should I do if future market prices aren't known precisely?</h3>
<p>This deterministic model can be extended with scenario-based stochastic programming, optimizing expected profit across a set of price scenarios, or with robust optimization, which protects against the worst case within a defined price range. If you'd like help adapting this model to your own uncertain-price setting, you can reach me through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
