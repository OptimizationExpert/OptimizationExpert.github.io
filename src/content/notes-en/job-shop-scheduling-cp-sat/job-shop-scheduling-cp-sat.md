---
title: "Running a Kitchen? Delivery Scheduling with CP-SAT"
description: "An introduction to Job Shop Scheduling and how to solve it with the open-source OR-Tools library in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./job-shop-scheduling-cp-sat-mini.webp"
minimalImageAlt: "Gantt chart of production scheduling across several machines"
image: "./job-shop-scheduling-cp-sat.webp"
imageAlt: "Simulation of a job shop production line with several machines and several orders"
tags: ["Supply Chain", "Production Scheduling", "Constraint Programming", "OR-Tools", "Optimization"]
---

Picture yourself standing in the kitchen of a big, busy restaurant. For a dish to go from order to the customer's table, five or six specific tasks have to happen, one after another, in the right sequence. First the order ticket comes in from the register, then prep happens on the stove. At the same time, or right after, the sous chef handles the rice. Then the head chef does the final touch and plating, and finally the waiter carries the plate to the customer's table.

Now imagine it's a busy night, with dozens of orders being processed at the same time. All these tasks have to pass through shared resources like the oven, the pan, the fridge, the head chef, the sous chef, the waiter, and the cashier. Each of these resources has limited capacity. Some, like the oven or the cashier, can only handle one task at a time. Others might be able to handle a few small tasks at once, but they're limited either way.

The head chef has to decide which order gets to use which resource first. The goal is for every dish to reach the customer's table in the shortest possible time, with no unnecessary delay. This is exactly what's called "Job Shop Scheduling" in the optimization world. It's one of the oldest, and at the same time one of the toughest, combinatorial optimization problems in supply chain and manufacturing.

Unlike [vehicle routing problems](/en/notes/time-dependent-vrp/), where a vehicle has to travel between several geographic points, in job shop scheduling something else "moves": the orders themselves, along the timeline. In the kitchen example, that's the food orders.

Each order (job) consists of a set of operations. These operations have to be carried out in a specific sequence on specific resources; in a factory that's machines, in a kitchen it's the oven, the head chef, the waiter, and so on. Each operation also takes a specific duration.

Here's the core challenge: since every order is competing for the same shared resources, any decision made for one order affects the schedule of every other order. It's exactly like when the head chef is busy garnishing one dish and another order has to wait.

## Mathematical Formulation

Suppose we have a set of orders. Each is a sequence of operations that have to run on specific machines. The usual goal is to minimize the "total completion time," or makespan — the time the last operation of the last order finishes. If we define a start variable $s_o$ and a fixed duration $p_o$ for each operation $o$, the problem can be written as:

$$
\min \; C_{max}
$$

subject to the following constraints:

$$
s_{o'} \geq s_o + p_o \quad \forall (o, o') \in \text{Precedence}
$$

$$
s_o + p_o \leq C_{max} \quad \forall o
$$

$$
s_o + p_o \leq s_{o'} \; \vee \; s_{o'} + p_{o'} \leq s_o \quad \forall (o, o') \; \text{on same machine}
$$

The first constraint guarantees the sequence of operations within one order. The second constraint ties the makespan to the largest completion time. The third constraint is called the "no-overlap" constraint; it guarantees that two operations sharing a machine never run at the same time.

This last constraint has a disjunctive, "either this, or that" nature. This is exactly what turns the problem from a simple linear program into a hard combinatorial (NP-hard) problem — because for every pair of operations on one machine, you have to decide which one starts first.

![The effect of proper scheduling on managing a workshop or kitchen](./kitchen_cp.webp)

## Why This Matters

Job shop scheduling isn't just an academic exercise. It's the beating heart of many factories, machine shops, and even data centers and hospitals. In metalworking and parts manufacturing, dozens of orders with different priorities and deadlines have to be distributed across limited machines every day. A poor schedule can mean hours of idle machine time. It can also mean late deliveries to customers and higher inventory holding costs.

In today's world, where customers expect faster delivery and more customization, a factory's ability to schedule its resources intelligently directly affects its competitiveness.

Interestingly, this same mathematical model, with small tweaks, applies to seemingly unrelated fields too. Construction project scheduling, operating-room allocation in hospitals, task scheduling on cloud servers, and even scheduling trains on shared tracks are all versions of this same scheduling problem. This broad applicability is one reason this topic remains so popular in the operations research literature.

## Room for Academic and Research Work

Job shop scheduling is one of the most fertile research grounds in combinatorial optimization. Many papers are still published on it every year. One reason for this staying power is the existence of many more realistic variants of the problem.

These variants include: Flexible Job Shop, where each operation can run on several alternative machines; scheduling with sequence-dependent setup times; and dynamic scheduling, where new orders enter the system while it's already running. Each one is its own subject for a thesis or a paper.

From another angle, combining job shop scheduling with uncertainty is also a very active research direction today — for example, unexpected machine breakdowns or fluctuating processing times. So is combining it with machine learning for simultaneous prediction and scheduling, like using reinforcement learning to find good schedules at scale.

For students looking for a topic with a strong mathematical foundation and clear industrial application, this area is a very good option. There's also the possibility of comparing against well-known standard benchmarks like the Taillard datasets.

## Implementation in Python

The good news is that solving job shop scheduling problems doesn't require expensive commercial software or solvers. Google's open-source [OR-Tools](https://developers.google.com/optimization) library, especially its CP-SAT module, is designed exactly for this kind of problem. This module works based on constraint programming — an approach well suited to logical and combinatorial constraints. CP-SAT has a special data type called `NewIntervalVar` that directly models each operation's time interval. The `AddNoOverlap` constraint implements exactly the machine no-overlap constraint, without having to manually write binary variables.

A typical approach is to chain together the sequence of time intervals corresponding to each order's operations with

$$
s_{o'} \geq s_o + p_o
$$

Then put all the operations that share one machine into a single `AddNoOverlap` constraint. Finally, define the objective function as minimizing the maximum completion time (makespan). For medium-sized problems, CP-SAT usually reaches the optimal or near-optimal solution within a few seconds to a few minutes.

If you're not yet familiar with the basics of constraint programming in OR-Tools, the note on [finding all solutions with OR-Tools](/en/notes/cp-intro/) is a good starting point. The note on [solving the Domino Fit puzzle](/en/notes/domino-fit-cp/) also shows another example of this same style of constraint modeling.

If your problem is larger and more network-like (for example, when the sequence of material transport between stations also matters), the [NetworkX](https://networkx.org/) library is a good tool for modeling and analyzing the structure of workflow between machines. This combination of completely free, open-source tools lets even small and medium workshops benefit from real mathematical optimization without heavy licensing costs. To understand the importance of this step before writing code, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is also useful.

To make this completely concrete, let's build a small version of the same kitchen example with real data. Suppose we have three orders, A, B, and C. Each has to pass through a fixed sequence of five stations: cashier, oven, sous chef (sous_chef), head chef (head_chef), and waiter. The table below is exactly what's in the sample file `sample_data_job_shop.csv`. The `sequence` column specifies the order of operations within each order, and durations are in minutes:

| job | sequence | resource | duration_min |
|---|---|---|---|
| A | 1 | cashier | 2 |
| A | 2 | oven | 8 |
| A | 3 | sous_chef | 5 |
| A | 4 | head_chef | 3 |
| A | 5 | waiter | 2 |
| B | 1 | cashier | 2 |
| B | 2 | oven | 6 |
| B | 3 | sous_chef | 4 |
| B | 4 | head_chef | 3 |
| B | 5 | waiter | 2 |
| C | 1 | cashier | 2 |
| C | 2 | oven | 10 |
| C | 3 | sous_chef | 6 |
| C | 4 | head_chef | 4 |
| C | 5 | waiter | 2 |

The code below uses [OR-Tools](https://developers.google.com/optimization) and its CP-SAT module to read exactly this CSV file and model and solve the problem, finding the best possible schedule for getting all three orders to the customer's table:

```python
import csv
from collections import defaultdict
from ortools.sat.python import cp_model

# read data from the CSV file (columns: job, sequence, resource, duration_min)
jobs = defaultdict(list)
with open("sample_data_job_shop.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        jobs[row["job"]].append((int(row["sequence"]), row["resource"], int(row["duration_min"])))

for job_name in jobs:
    jobs[job_name].sort(key=lambda op: op[0])  # sort by the sequence column

model = cp_model.CpModel()
horizon = sum(d for ops in jobs.values() for _, _, d in ops)

intervals_per_resource = defaultdict(list)
job_ends = []

for job_name, ops in jobs.items():
    prev_end = None
    for seq, resource, duration in ops:
        start = model.NewIntVar(0, horizon, f"start_{job_name}_{seq}")
        end = model.NewIntVar(0, horizon, f"end_{job_name}_{seq}")
        interval = model.NewIntervalVar(start, duration, end, f"interval_{job_name}_{seq}")

        if prev_end is not None:
            model.Add(start >= prev_end)  # respect operation order within each job
        prev_end = end

        intervals_per_resource[resource].append(interval)

    job_ends.append(prev_end)

# each resource (cashier, oven, sous_chef, head_chef, waiter) handles only one task at a time
for resource, intervals in intervals_per_resource.items():
    model.AddNoOverlap(intervals)

makespan = model.NewIntVar(0, horizon, "makespan")
model.AddMaxEquality(makespan, job_ends)
model.Minimize(makespan)

solver = cp_model.CpSolver()
status = solver.Solve(model)

if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print("Shortest total delivery time for all orders:", solver.Value(makespan), "minutes")
```

Running this code on the sample data above, CP-SAT finds the best resource-usage order in a fraction of a second. This is exactly what an experienced kitchen manager does by guesswork and experience — except here, it comes with a mathematical guarantee of optimality.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

For a full reference on interval variables, no-overlap and solver tuning, see the [CP-SAT scheduling guide](/en/notes/cpsat-scheduling-guide/).

## Frequently Asked Questions

<h3>Is job shop scheduling the same as the vehicle routing problem?</h3>
<p>No. In vehicle routing (VRP), the main decision is about the order of visiting geographic locations. In job shop scheduling, the main decision is about the order of performing operations on fixed machines. Even so, the two problems are very similar in mathematical structure — discrete variables and logical constraints. They're often solved with similar tools, like constraint programming.</p>

<h3>Where should I start to learn how to solve this kind of problem with Python?</h3>
<p>Once you're familiar with the basics of constraint programming and modeling combinatorial problems in Python, moving to job shop scheduling is quite straightforward. The course <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Routing and Optimization with Python</a> provides a solid foundation for working with OR-Tools and CP-SAT. That foundation applies directly to this kind of scheduling problem too.</p>

<h3>Is this approach cost-effective for small factories too?</h3>
<p>Yes. Since tools like OR-Tools are completely free and open-source, even a small workshop with a few machines can use these models without licensing costs. If you need guidance implementing a model specific to your own production line, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
