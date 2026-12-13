---
title: "Infrastructure Vulnerability Analysis: Which Network Link Is Actually Critical?"
description: "Use the network interdiction optimization model to find, before disaster strikes, which road, power line, or pipeline is truly the most critical point in the network."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./network-interdiction-problem_mini.webp"
minimalImageAlt: "Icon of a four-node network with the central link cut and a red X mark"
image: "./network-interdiction-problem.webp"
imageAlt: "A road network with a warning on a critical bridge, a longer alternate route, and an infrastructure-reinforcement priority symbol"
tags: ["Optimization", "Crisis Management", "Infrastructure Resilience", "Humanitarian Logistics", "Network Optimization"]
---

Suppose an earthquake or a flood is on its way, but hasn't happened yet. The network of roads, power lines, or water pipes is still fully intact. The question is: which link in this network, if it were knocked out, would do the most damage to relief capacity? This question is exactly the reverse of what most crisis-management material covers.

Most crisis logistics models kick in after a disaster has already happened. A network-restoration model, for instance, determines which damaged road to repair first. But the problem we're looking at here runs before the disaster — the goal is to figure out in advance which point in the network is truly critical. In the optimization literature, this is called the **Network Interdiction Problem**.

## Why This Matters

Infrastructure reinforcement budgets are always limited. You can't reinforce every bridge and road at once. Crisis managers need to know precisely which network link, if it failed, would impose the highest cost. Without this analysis, decisions usually end up based on guesswork or personal experience.

An insurer like Zurich Insurance, through its own flood resilience alliance, has spent years working on exactly this question: which infrastructure investment delivers the biggest reduction in flood risk for a community. That kind of analysis requires precisely the mathematical structure of the network interdiction problem. Without identifying the critical points first, any resilience investment risks being spent in the wrong place.

This model isn't limited to roads. The same logic applies to power transmission lines, water pipes, or communication networks — anywhere that cutting one link would stop the flow of something critical.

![A healthy network before interdiction compared with the same network after the critical link is destroyed and the route grows longer](./network-interdiction-problem-mid.webp)

## Mathematical Formulation

Model the network as a directed graph. Nodes are intersections or important points, and arcs are roads, power lines, or pipes. Call one node the relief source $s$ and another the critical destination $t$ — say, a relief warehouse and a hospital. Each arc $(i,j)$ has a length or travel time $\ell_{ij}$. A disruptive actor — a disaster or an attack — can knock out at most $K$ arcs.

If no arc fails, the shortest path between $s$ and $t$ comes from an ordinary linear programming problem. This problem has a simple dual, expressed through node potential variables $\pi_i$. The network interdiction problem builds directly on this dual. The goal is to knock out at most $K$ arcs so as to increase the shortest-path length as much as possible.

$$
\max_{x,\,\pi} \quad \pi_t - \pi_s

$$

Here, $x_{ij}$ is a binary variable indicating whether arc $(i,j)$ has been knocked out. $\pi_i$ is node $i$'s potential in the shortest-path dual problem. This objective pursues maximizing the remaining distance between the source and the destination.

$$

\pi_j - \pi_i \le \ell_{ij} + M_{ij}\, x_{ij} \qquad \forall (i,j) \in A

$$

This constraint is exactly the shortest-path dual relationship. When the arc isn't knocked out, i.e. $x_{ij}=0$, the ordinary path constraint holds. When the arc is knocked out, the large number $M_{ij}$ effectively neutralizes this constraint, removing that arc from the path.

$$

\sum_{(i,j)\in A} x_{ij} \le K, \qquad x_{ij}\in\{0,1\},\ \pi_i \in \mathbb{R},\ \pi_s = 0

$$

The first constraint limits the interdiction budget — the disruptive actor can only destroy $K$ arcs. The source node is given a reference potential of zero. Solving this model identifies exactly which $K$ arcs, if missing, would do the most damage. Those same arcs become the top priority for reinforcement investment.

## Room for Academic/Research Work

The network interdiction problem has been part of the operations research literature since the 1990s. Even so, it remains far less explored in crisis management than relief routing is. That gap makes it a good opportunity for a thesis or a paper.

One research direction is generalizing the model to several critical destinations at once — say, several hospitals with different importance weights. Another is modeling uncertainty in arc length or in the disruptive actor's actual capacity. The problem can also be formulated as a two-stage game between a defender and an attacker, where the defender first allocates a reinforcement budget and the attacker then chooses the best attack. This version appears in the literature as the "network protection problem," or defender-attacker-defender.

This model can also be combined with the [post-disaster debris clearance and route-reopening problem](/en/notes/debris-clearance-arc-routing/) (in Persian) — in that combination, the vulnerability analysis's output becomes direct input to the repair schedule. This combination is still rarely studied in the literature and has good publication potential.

## Implementation in Python

The good news is that this model can be solved entirely with open-source Python tools — no expensive commercial software or solver needed. The [NetworkX](https://networkx.org/) library is well suited for building the graph and doing an initial shortest-path check.

Because the node-potential variables in this model are continuous, the CP-SAT module becomes a bit awkward here. Instead, we use OR-Tools' linear module, MPSolver. This module relies on open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) under the hood — both completely free, and both perform well at this problem size.

Input data can be read from a simple Excel or CSV file containing each arc's source node, destination node, and length. The interdiction budget $K$ can be set separately in the code. With pandas, this data converts easily into dictionaries that feed straight into the OR-Tools model.

Building the model in MPSolver takes only a few lines: one binary variable per arc and one continuous variable per node's potential. The big-$M$ constraint is written once per arc. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> course teaches exactly this kind of graph-based modeling with hands-on examples.

For networks with a few hundred arcs, this model typically solves in a fraction of a second to a few minutes. The biggest practical challenge is choosing the right value of $M$. Too small, and the model gives a wrong answer; too large, and the solver runs slower. Picking $M$ somewhat larger than the longest possible path in the network is usually a safe choice.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is this different from the post-disaster network restoration problem?</h3>
<p>The restoration problem runs after damage has occurred and determines repair order. The network interdiction problem runs before a disaster and identifies critical points in advance. The two models are complementary, not competing.</p>

<h3>Where should I start to learn graph-based modeling in practice?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> course is a solid foundation for this kind of graph and network modeling in Python. NetworkX and OR-Tools concepts are taught there through hands-on projects.</p>

<h3>Can this model be implemented for our own power or water network?</h3>
<p>Yes — the mathematical structure is independent of the network type, and only the input data changes. To adapt the model to your organization's real data or research project, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
