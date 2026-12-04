---
title: "Distribution Network Reconfiguration: Saving Money by Switching"
description: "An introduction to the distribution network reconfiguration problem, its mathematical formulation for reducing losses and improving the voltage profile, and the methods used to solve it."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./dist-reconfiguration-mini.webp"
minimalImageAlt: "A minimal icon of changing a distribution network's topology"
image: "./dist-reconfiguration.webp"
imageAlt: "A real network and its reconfiguration through switching"
tags: ["Optimization", "Power Flow", "Distribution Network", "Loss Reduction", "Network Reconfiguration"]
---

If you've ever looked at a map of a distribution network, you've probably seen something that looks like a tangled spider web. Lots of feeders and sub-feeders are interconnected, but in practice the network is operated radially. That means out of all the possible paths, only one path is active for delivering power to each customer, and the rest of the switches stay open.

Deciding which switches should be open and which should be closed looks simple on the surface. But mathematically, it's one of the hardest and most interesting combinatorial optimization problems in power systems — a problem known as Distribution Network Reconfiguration.

## Why Reconfigure the Network at All?

Every distribution network is equipped with two types of switches. Sectionalizing switches are normally closed and form the backbone of each feeder. Tie switches are normally kept open and connect two adjacent feeders when needed. By changing the status of these switches — closing a few tie switches and opening a few sectionalizing switches — the network's topology changes without losing its radial structure.

The outcome of this simple rearrangement can be surprising. Load is distributed more evenly across feeders. The resistive power losses that turn into heat in cables and transformers go down. Voltage drop at the far end of long feeders is reduced. And if part of the network fails, customers can be re-supplied through a different path.

For a distribution utility, these changes have direct financial meaning. Many utilities lose a significant share of their generated energy each year to technical losses. Even a few percentage points of loss reduction through smart reconfiguration translates into substantial financial savings — without needing to invest in new equipment.

![An image of a distribution network and its reconfiguration](./paper_reconfiguration.webp)
Ref: https://www.nature.com/articles/s41467-024-49207-y

## Mathematical Formulation

The main objective in most studies is minimizing total active-power losses across the network. If we represent the network as a set of branches (lines), each with a known resistance, the objective function is written as:

$$
\min \; P_{loss} = \sum_{ij \in E} u_{ij} \cdot R_{ij} \cdot \frac{P_{ij}^2 + Q_{ij}^2}{V_i^2}
$$

Here, $u_{ij}$ is a binary variable indicating the switch status on the branch between buses $i$ and $j$ — one for closed, zero for open. $R_{ij}$ is the branch resistance, and $P_{ij}$ and $Q_{ij}$ are the active and reactive power flowing through that branch, respectively. What sets this problem apart from ordinary power flow is the set of constraints that must hold simultaneously:

$$
\sum_{j} P_{ij} - \sum_{k} P_{jk} = P_j^{load}, \qquad \sum_{ij \in E} u_{ij} = n_{bus} - 1
$$

The first constraint is the power balance at every bus. The second imposes the spanning-tree condition: the number of active branches must be exactly equal to the number of buses minus one, so the network stays connected with no loops. In addition, allowable voltage limits at every bus ($V_{min} \le V_i \le V_{max}$) and the thermal capacity of every feeder must also be respected. It's the combination of this combinatorial radiality constraint with the nonlinear power-flow equations that makes the problem NP-hard. For any real network, the solution space is so large that checking every possibility is effectively impossible.

## How Is This Problem Solved?

The history of solving this problem can be summed up in three generations. The first generation consists of classical heuristic methods, such as the Branch Exchange algorithm. These methods start from the network's initial state. At each step, they close one open switch and open one closed switch in the same loop, provided losses decrease. This method is fast, but it offers no guarantee of reaching a global optimum and often gets stuck in a local optimum.

The second generation turned to metaheuristics: genetic algorithms, particle swarm optimization, imperialist competitive algorithms, and similar methods. These search the solution space by representing each topology as a binary string or a set of open switches. They're more flexible and can consider multiple objectives at once — losses, voltage profile, reliability. But runtime and sensitivity to parameter tuning remain challenging.

The third and more modern generation formulates the problem as a mixed-integer linear program (MILP). This is done using linearized approximations of power flow, such as the linearized DistFlow model. For other examples of this kind of linearization, see the note on [AC power flow studies](/en/notes/ac-studies/). The big advantage of this approach is that commercial solvers can reach the optimum, or a solution very close to it, with mathematical guarantees. This matters especially when the problem has to be solved alongside siting distributed generation, placing energy storage, or planning service restoration after an outage.

Today, with the growing penetration of rooftop solar on distribution feeders, reconfiguration is no longer just a loss-reduction tool — it has become an integral part of managing two-way power flow and voltage control in active distribution networks.

## Why This Matters

The importance of distribution network reconfiguration should be seen on two levels. At the operational and economic level, distribution utilities in many countries, including Iran, face significant technical losses. A large share of these losses comes from a suboptimal feeder topology and an unbalanced load distribution. Unlike many other loss-reduction approaches, reconfiguration is carried out with almost no capital cost, because the switching infrastructure already exists in the network — all that's needed is for an optimization algorithm to tell us which switches to change.

At a more strategic level, distributed solar and wind generation are expanding, and EV charging and energy storage are also being added at the distribution level. A network that used to carry one-directional power flow now has to manage two-way, variable flow. Dynamic, real-time reconfiguration is one of the key tools for adapting to this shift. That's why this area has moved from a purely academic topic to one of the real priorities of the electricity industry.

## Is There Room for Academic Work in This Area?

Yes — in fact, distribution network reconfiguration is one of the most active research areas in power systems engineering. Even though the basic formulation of this problem has been known for decades, there are still plenty of open, unexplored directions for research.

These directions include several threads: reconfiguration combined with the siting and sizing of distributed generation and energy storage; modeling solar and wind generation uncertainty with approaches like robust or stochastic optimization; developing scalable solution methods for real networks with thousands of buses, where exact MILP formulations become slow; real-time reconfiguration for rapid recovery after natural disasters; and combining machine learning with classical optimization for faster decision-making in smart grids.

For graduate students looking for a thesis or paper topic, this field offers a combination of mathematical depth and direct industrial application. That combination makes research results both easy to publish in reputable journals and usable in real projects.

## Implementation in Python with Open-Source Tools

One thing that makes this field much more accessible to students and engineers is that expensive commercial solvers are no longer necessary. With Python and entirely free, open-source libraries, you can implement the whole chain from modeling through solving the reconfiguration problem. Libraries like [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) are used to formulate the problem mathematically as a MILP. Open-source solvers like [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc), or [GLPK](https://www.gnu.org/software/glpk/) are then used to solve it, with no license fee at all. For an overview of different ways to call these solvers in Pyomo, the note on [three practical ways to use solvers](/en/notes/pyomo-solvers/) is a useful read.

Alongside these, tools like [pandapower](https://www.pandapower.org/) and [PyPSA](https://pypsa.org/) are purpose-built for modeling distribution and transmission networks. They provide ready-made support for computing power flow, checking voltage constraints, and implementing reconfiguration scenarios.

This free availability matters a lot. Learning and research in this field is no longer the exclusive domain of people with access to expensive commercial software like Gurobi or CPLEX. Anyone with an ordinary laptop can model and solve real problems. Before diving into these formulations, reviewing the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) can also give a good overall perspective.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

## Frequently Asked Questions

<h3>Is distribution network reconfiguration used only for loss reduction?</h3>
<p>No. While loss reduction is the most common objective, the same problem is used for other goals too: improving the voltage profile, balancing load across feeders, boosting reliability indices like SAIDI and SAIFI, and even rapidly restoring supply after a fault. In much recent research, these objectives are studied as multi-objective problems, alongside the siting of distributed generation.</p>

<h3>Why can't we just close every switch and operate the network as a loop?</h3>
<p>Technically, losses might be lower in some looped configurations. But radial operation is chosen for protection reasons. Relay and fuse coordination is much simpler in a radial structure, and short-circuit current at every point stays predictable and controllable. That's why the spanning-tree (radiality) constraint is preserved in virtually every operational formulation of this problem.</p>

<h3>Where should I start to learn the precise formulation and implementation of these problems?</h3>
<p>If you want to learn the mathematical modeling of these problems step by step and hands-on, the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power System</a> course is a good path — it covers power-flow formulation and practical implementation in optimization software. If you're working on a real reconfiguration project and need expert guidance, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
