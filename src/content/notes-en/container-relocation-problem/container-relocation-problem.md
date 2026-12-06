---
title: "Container Relocation Problem in Port Yards"
description: "The Container Relocation Problem in a port yard and how to model it to cut unnecessary crane moves, with open-source Python tools such as OR-Tools."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./container-relocation-problem_mini.webp"
minimalImageAlt: "Minimal icon of several container stacks in a port yard with a yard crane"
image: "./container-relocation-problem.webp"
imageAlt: "Container stacks in a port yard with one container trapped under others and a yard crane moving containers"
tags: ["Port Logistics", "Container Relocation", "Yard Management", "Integer Programming", "OR-Tools"]
---

A container ship arrives in port and the cranes have to work quickly. But in the port yard, containers are stacked on top of each other. A container that has to leave before the others may be trapped under several more. To get it out, the containers above must be moved first. Those extra moves cost time and money.

In the literature this is the **Container Relocation Problem**, sometimes called the **Blocks Relocation Problem**. The goal is simple: stack containers from the start so that as few extra moves as possible are needed, or, if the layout is already fixed, find the best retrieval sequence.

### How Is This Different From Crane Scheduling or Container Loading?

The problem differs from quay crane scheduling and from stowage planning on the ship. Those two concern moving containers between ship and quay. Container relocation happens entirely inside the yard. Each bay of containers works like a stack: only the top container of each stack is accessible. This behaves much like the Tower of Hanoi puzzle, except that every container has a fixed, predetermined departure time. For a related port decision, see the note on the [berth allocation problem](/en/notes/berth-allocation-problem/).

Each container has a retrieval priority, set by the loading plan of the next ship. If a container with an earlier priority sits under one with a later priority, there is no issue. But if it is the other way round, and the lower container must leave first, a **blocking** situation occurs. To retrieve the lower container, the one or more containers above it must be moved to another stack, and every extra move is an expensive yard crane operation.

### Mathematical Formulation

Let $i \in N$ be the set of containers. Each container has a retrieval priority $\pi_i$; a smaller number means earlier retrieval. The yard consists of several stacks $s \in S$, each with at most $H$ tiers. The decision variable $x_{i,s,t}$ equals one if container $i$ is placed in stack $s$ at tier $t$.

$$
\sum_{s \in S} \sum_{t=1}^{H} x_{i,s,t} = 1 \qquad \forall i \in N
$$

Each tier of each stack holds at most one container, and no container may float in the air: a higher tier can only be filled if the tier below is already filled.

$$
\sum_{i \in N} x_{i,s,t} \;\le\; \sum_{i \in N} x_{i,s,t-1} \qquad \forall s \in S,\ t = 2,\dots,H
$$

The binary variable $b_{ij}$ indicates that container $i$ sits above container $j$ while $j$ leaves earlier than $i$. That is exactly the blocking situation.

$$
b_{ij} \;\ge\; x_{i,s,t'} + x_{j,s,t} - 1 \qquad \forall s \in S,\ t' > t,\ \pi_j < \pi_i
$$

The objective minimizes the total number of blocking situations across the yard.

$$
\min \sum_{i \in N} \sum_{j \in N} b_{ij}
$$

This is a simplified version of the model. In practice researchers add more constraints, such as container weight or type, since reefer and hazardous containers need their own dedicated slots.

![Containers in several yard stacks and the relocation path of a blocking container](./container-relocation-problem-mid.webp)

### Why This Matters in the Real World

Extra relocations are one of the most hidden costs of container terminals. Each extra yard crane move takes a few minutes, and in a busy terminal those minutes add up quickly. The result is a long line of trucks behind the port gate.

Major port operators such as DP World run dozens of container terminals around the world and face exactly this challenge every day. Cutting even ten percent of unnecessary relocations at a busy terminal saves several crane hours a day. Operators such as PSA Singapore, which runs one of the world's busiest transshipment ports, rely on intelligent stacking algorithms; without them, the yard's real capacity is not used well.

Delays in retrieving containers also hurt shipping lines directly, because every hour a ship spends in port has a direct cost. Smart yard management is therefore a serious operational priority, not a minor improvement.

### Research Potential

Container relocation is a classic and still lively operations research problem. Because it is NP-hard, solving it exactly for large yards becomes impractical, so many papers focus on heuristics and metaheuristics.

One attractive direction integrates container relocation with truck appointment scheduling. Another considers uncertainty in the next ship's arrival time; sometimes the ship schedule changes and with it the retrieval priorities. Modeling that uncertainty still leaves a lot of open research space. Combining the problem with reinforcement learning has also grown in recent years, used to learn fast stacking policies instead of solving an exact MILP.

### Implementing It in Python

Modeling this problem needs no expensive commercial software. For the combinatorial, sequence-based version, the CP-SAT module of [OR-Tools](https://developers.google.com/optimization) is a very good fit, handling sequencing variables and logical blocking constraints well. For a fuller mixed-integer formulation, open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) can be used through [Pyomo](http://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/).

Input data usually includes the stack number, tier and retrieval priority of each container, read from an Excel or CSV file. After solving, the output is a sequence of recommended moves for the yard crane, which can be connected directly to the terminal operating system. For very large numbers of containers, combining an initial greedy algorithm with local optimization gives better practical results.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

### Frequently Asked Questions

<h3>Is this model only for large ports?</h3>
<p>No. Even a small yard with a few stacks benefits from it. The more limited the yard space, the larger the cost of a poor layout relative to total capacity.</p>

<h3>Where can I learn logistics and port optimization problems like this through projects?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers similar tools and methods, from modeling to solving with OR-Tools, all applicable to this family of logistics problems.</p>

<h3>What does it take to implement this model on a real container terminal's data?</h3>
<p>Every terminal has its own number of stacks, height limits and stacking rules, so the model is best designed from that terminal's real data. You can discuss your project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
