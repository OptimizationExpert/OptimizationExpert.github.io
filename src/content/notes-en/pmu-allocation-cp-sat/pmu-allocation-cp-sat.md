---
title: "Optimal PMU Placement for Full Power Grid Observability with CP-SAT"
description: "How do you find the minimum number of PMUs for full grid observability? Modeling with constraint programming (CP-SAT) and testing on 66 networks from 4 to 82,000 buses."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./pmu-allocation-cp-sat-Mini.webp"
minimalImageAlt: "Placement of 4 PMUs on the 14-bus IEEE network"
image: "./pmu_118.webp"
imageAlt: "PMU placement result on the 118-bus IEEE network"
tags: ["OR-Tools", "CP-SAT", "PMU", "Power Systems", "Observability", "Combinatorial Optimization"]
---

![PMU placement result on the 118-bus IEEE network](./pmu_118.webp)

A power system operator needs to know, at every instant, the **voltage magnitude and angle** at every bus, for control, protection, and state estimation. When this information is available for all buses, we say the network is **observable**.

A phasor measurement unit, or **PMU (Phasor Measurement Unit)**, is one of the main tools for this. But a PMU isn't cheap — the cost of the device itself, communication channels, and substation installation make it impractical to install one at every bus. So the central question becomes:

> **Where should we install the fewest possible PMUs so the entire network becomes observable?**

In this note, we model this problem with the **CP-SAT** solver from the OR-Tools library, and run it on 66 standard networks, from a 4-bus network up to a synthetic 82,000-bus network.

---

## What Exactly Does a PMU See?

A PMU installed on bus $i$:

- directly measures the voltage (magnitude and angle) of **bus $i$ itself**;
- also measures the current of **every line connected** to bus $i$.

Given the voltage at bus $i$, the line current, and the line impedance, the voltage at the bus on the other end of the line can be computed using Ohm's law. Therefore:

> A PMU on bus $i$ makes **bus $i$ itself and all its neighbors** observable.

This simple rule turns the engineering problem into a graph problem: buses are nodes, lines are edges, and we're looking for the smallest set of nodes such that every node either belongs to the set or is a neighbor of one of its members. This is exactly the classic **Minimum Dominating Set** problem, which is NP-hard.

To make this rule completely concrete, consider the simplest possible case: a purely linear 4-bus network.

![Simplest case: 2 PMUs on a 4-bus network](./pmu_4.webp)

By installing PMUs on buses 1 and 2, bus 3 becomes observable through its neighbor relationship with bus 2, and the entire network is observable. This same simple logic applies unchanged to networks with thousands of buses — only the number of variables and constraints grows.

---

## Mathematical Model

For each bus $i$ we define a binary variable: $x_i = 1$ if a PMU is installed on bus $i$; otherwise $x_i = 0$.

$$
x_i \in \{0, 1\} \qquad \forall i \in \mathcal{B}
$$

If $\mathcal{N}(i)$ is the set of neighbors of bus $i$, the model takes this form:

$$
\min \sum_{i \in \mathcal{B}} x_i
$$

$$
x_i + \sum_{j \in \mathcal{N}(i)} x_j \ \geq\ 1 \qquad \forall i \in \mathcal{B}
$$

The second constraint says: every bus must be seen **at least once** — either it has a PMU itself, or one of its neighbors does.

The interesting thing is that this constraint is actually a **logical OR**: "$x_i$ or $x_{j_1}$ or $x_{j_2}$ or ...". In CP-SAT we can write it directly with `add_bool_or`, which is both more readable and gives the solver more freedom to use SAT techniques such as clause propagation and conflict learning.

---

## Observability Alone Isn't Enough: Measuring Solution Robustness

The minimum solution is usually **fragile**. To better assess solution quality, we define three indices:

**1. Bus Observability Index (BOI):** the number of PMUs that see bus $i$:

$$
\text{BOI}_i = x_i + \sum_{j \in \mathcal{N}(i)} x_j
$$

**2. System Observability Redundancy Index (SORI):** the average BOI across all buses:

$$
\text{SORI} = \frac{1}{|\mathcal{B}|} \sum_{i \in \mathcal{B}} \text{BOI}_i
$$

**3. Single-point buses:** buses with $\text{BOI}_i = 1$. If that one PMU goes down (device failure, communication-channel outage, cyberattack), these buses **lose their observability.**

In this note's figures, each bus's color reflects its BOI:
red = 1, orange = 2, green = 3, blue = 4 or more. Buses with a black square are PMU installation sites.

---

## Example 1: The 14-Bus IEEE Network

![4 PMUs placed on the 14-bus network](./pmu_14.webp)

The solver makes the entire network observable with **4 PMUs**, on buses **2, 7, 11, and 13** — meaning only about 29% of buses need equipping.

But look closely at the colors: of the 14 buses, **12 are red**, and only buses 4 and 6 are seen twice. This solution's SORI is 1.14. In plain terms: this plan is cheap, but the failure of almost any single PMU "blinds" part of the network.

To see how this same pattern looks at other scales, here are one smaller and one larger example:

![3 PMUs on a 9-bus network](./pmu_9.webp)

On a small 9-bus network, just **3 PMUs** suffice. This network's topology is nearly a tree, which is why the PMU-to-bus ratio stays relatively small.

![10 PMUs on the 30-bus IEEE network](./pmu_30.webp)

On the 30-bus IEEE network, **10 PMUs** are needed. We also see a few green buses (BOI = 3), meaning this network's structure is somewhat denser than the 14-bus network's.

## Example 2: The 118-Bus IEEE Network

In the image at the top of this note, the 118-bus network is made fully observable with **32 PMUs** (about 27% of buses). On this larger network, we see more orange and green buses, and SORI reaches about 1.38 — but still about **68%** of buses are seen by only one PMU.

---

## Testing on 66 Networks: From 4 to 82,000 Buses

We ran the model on 66 standard networks — from small distribution and transmission networks to the PEGASE networks, France's RTE network, the synthetic ACTIVSg networks, and the Synthetic USA network covering the whole country.

![PMU ratio and single-point-bus ratio across all networks](./all_pmus.webp)

In this chart, the horizontal axis is each network's number of buses, and two relative values are plotted for each network:

- **Blue points:** the ratio of PMU count to bus count;
- **Orange points:** the share of buses that lose observability if a single PMU fails.

A few sample results:

| Network (bus count) | PMU count | PMU ratio | SORI | Share of single-point buses |
|---:|---:|---:|---:|---:|
| 14 | 4 | 0.29 | 1.14 | 86% |
| 30 | 10 | 0.33 | 1.60 | 53% |
| 39 | 13 | 0.33 | 1.33 | 69% |
| 57 | 17 | 0.30 | 1.11 | 89% |
| 118 | 32 | 0.27 | 1.38 | 69% |
| 300 | 87 | 0.29 | 1.40 | 67% |
| 2,000 | 512 | 0.26 | 1.27 | 80% |
| 9,241 | 2,580 | 0.28 | 1.46 | 69% |
| 25,000 | 7,871 | 0.31 | 1.41 | 69% |
| 82,000 | 26,428 | 0.32 | 1.43 | 67% |

> The PMU count in the table is a **proven-optimal** value. But the problem usually has multiple optimal solutions, so SORI and the single-point-bus share may vary slightly between runs.

To get a closer feel for scale, here are two larger examples from the table above, shown visually:

![87 PMUs on a 300-bus network](./pmu_300.webp)

The 300-bus network has a multi-cluster structure — several loosely connected subnetworks joined by a few tie lines. CP-SAT, with no special tuning, detects exactly this structure and concentrates PMUs at the cluster connection points.

![184 PMUs on a 500-bus network](./pmu_500.webp)

At 500 buses, blue points (BOI ≥ 4) also appear — meaning some densely connected buses are seen by several PMUs at once, even in the minimum solution. This shows that redundancy in practice **isn't distributed evenly**; some parts of the network get it for free, while others have to pay for it.

### What Do We Learn from These Results?

**1. About a third of buses is enough.** In small networks, the PMU ratio fluctuates between 0.17 and 0.47, but as networks grow larger, this ratio stabilizes in a range of about **0.25 to 0.33**. This is a useful rule of thumb for an initial budget estimate.

**2. The minimum solution is fragile.** In most networks, **60 to 90 percent** of buses are seen by only one PMU. The extreme case is the 6-bus network: a single PMU makes the entire network observable, but that one device failing blinds **100 percent** of the network. The cheapest plan isn't necessarily the reliable plan.

**3. CP-SAT is powerful even at large scale.** All 66 networks reached a **proven-optimal solution**. The 13,659-bus PEGASE network solved in under a second, and the 82,000-bus network in about 6 seconds (with 8 processing cores). Interestingly, the hardest case wasn't the 82,000-bus network — the 2,000-bus ACTIVSg network took about 4 seconds. **Network size alone doesn't determine problem difficulty; graph structure matters too.**

---

## Implementation in Python

The core model skeleton in CP-SAT is very short. The main parts follow below; filling in network data loading, solving, index computation, and plotting is left to you:

```python
from ortools.sat.python import cp_model
from collections import defaultdict

def build_pmu_model(connect):
    # Normalize branches and collect bus set
    connect = list({(min(i, j), max(i, j)) for i, j in connect if i != j})
    buses = list({b for e in connect for b in e})

    model = cp_model.CpModel()
    install = {b: model.new_bool_var(f"install_{b}") for b in buses}

    # Adjacency list of the network graph
    adj = defaultdict(list)
    for i, j in connect:
        adj[i].append(j)
        adj[j].append(i)

    # Observability: each bus must see at least one PMU (itself or a neighbour)
    for b in buses:
        model.add_bool_or([install[b]] + [install[k] for k in adj[b]])

    # TODO: objective, solve, BOI / SORI evaluation
    ...
```

---

## Model Extensions

The base model can be made more realistic in several ways:

- **Zero-injection buses:** at these buses, Kirchhoff's current law provides additional information, reducing the number of PMUs needed.
- **N-1 redundancy:** by changing the constraint's right-hand side from 1 to 2, every bus is seen by at least two PMUs, making the plan robust to a single device failure.
- **Two-stage (lexicographic) optimization:** first find the minimum number of PMUs, then, holding that number fixed, maximize SORI. Since the problem typically has multiple optimal solutions, you can often find a more robust solution at no extra cost.
- **Channel constraints:** each PMU has a limited number of current-measurement channels, and can't see all the lines of a very densely connected bus.
- **Staged installation:** when the budget is spread across several years, the installation order of PMUs is itself an optimization decision.

---

## Summary

PMU placement is a great example of how a real engineering problem turns into a clean combinatorial problem. With a few lines of CP-SAT code, this problem can be solved optimally even for an 82,000-bus network, in a few seconds.

But the more important lesson is this: **being cost-optimal isn't the same as being reliable.** The minimum plan makes most of the network dependent on a single point of failure, and the engineer has to balance cost against redundancy.

If you want to learn OR-Tools and CP-SAT modeling in a project-driven way, see the [OR-Tools course](https://www.udemy.com/course/ortools-course/?couponCode=DISCOUNT_ORTOOLS). For optimization problems in power systems, the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems Optimization</a> course is also a good option.

You can also read the English-language version of this discussion in [this LinkedIn article](https://www.linkedin.com/pulse/cp-meets-power-grid-pmu-allocation-alireza-soroudi-phd-ewwmf/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.
