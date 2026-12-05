---
title: "Laboratory Specimen Courier Routing: A Race Against Biological Decay"
description: "Why routing couriers who collect laboratory specimens, each with its own biological-decay time window, is a critical and harder variant of the classic vehicle routing problem."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./lab-specimen-courier-routing_mini.webp"
minimalImageAlt: "A minimal icon of a medical specimen bag and a laboratory courier route"
image: "./lab-specimen-courier-routing.webp"
imageAlt: "A conceptual map of courier routes between clinics, sample-collection points, and a central laboratory, with each specimen's decay time window"
tags: ["Health Optimization", "Vehicle Routing Problem", "OR-Tools", "Medical Supply Chain", "Optimization"]
---

Every morning, dozens of clinics and doctors' offices across a city prepare blood and urine samples from patients. These specimens have to reach the central laboratory by a specific time. For some tests — a complete blood count, for instance — the result becomes unreliable if the sample isn't analyzed within a few hours. Unlike an ordinary parcel, a specimen carries an hourly expiration date. The laboratory specimen courier routing problem is exactly what takes this reality and turns it into an optimization model.

## What's the Real Problem?

Imagine you're the operations manager of a laboratory network. Every day you face a list of dozens of collection points: private practices, clinics, and outpatient sample-collection centers. Each point has its specimen ready at a specific time. Each specimen also carries a strict deadline for reaching the central lab, depending on the type of test. You have a limited fleet of courier vehicles. You need to decide which courier visits which points, in what order. The goal is delivering every specimen before biological decay sets in — using the fewest vehicles and the shortest distance possible.

This is a specialized variant of the Vehicle Routing Problem with Time Windows (VRPTW). The key difference lies in what the time window means. In an ordinary VRPTW, arriving late means an unhappy customer. Here, arriving late means a medical test has to be redone — painful and costly for the patient, and sometimes a dangerous delay in diagnosis.

## Why This Matters

Large diagnostic laboratory networks face this challenge every day, at scale. A company like SYNLAB in Europe connects hundreds of collection points to a handful of central laboratories. At that scale, even a few percentage points of improvement in courier scheduling matters — translating into fewer vehicles needed and fewer voided specimens. A voided specimen isn't just a financial cost; it also means a delay in the patient's diagnosis.

This problem also has another important difference from ordinary freight routing: the direction of flow. In goods distribution, a truck travels from a warehouse out to customers. Here the flow runs in reverse — specimens are collected from scattered points and delivered to one central location. In routing literature, this pattern is called a pickup-only VRP. Its time constraints come from biological decay, not from customer satisfaction.

## Mathematical Formulation

To build the model, let collection points be indexed $i \in \{1, \dots, n\}$, with the central laboratory as node 0. Each point $i$ has an allowed delivery window, with earliest time $a_i$ and latest allowed time $b_i$. Both values are derived from that specimen's biological-decay deadline.

$$
a_i \le s_i \le b_i \qquad \forall i
$$

Here $s_i$ is the courier's actual arrival time at point $i$. The binary decision variable $x_{ijk}$ equals 1 if vehicle $k$ travels directly from point $i$ to point $j$. The model's objective minimizes the total distance traveled by all vehicles:

$$
\min \sum_{k} \sum_{i} \sum_{j \ne i} c_{ij} \, x_{ijk}
$$

The main constraint is that every point is visited exactly once, by exactly one vehicle. Every vehicle must also start from, and return to, the central laboratory. Capacity constraints matter too: each vehicle has limited space for sample bags. Some specimens — sensitive tissue samples, for instance — need a separate cold box. This limitation enters the model as a classic VRP capacity constraint.

## Solution Approach and Practical Challenges

The key detail in this model is how sharply the time windows differ from one another. A complete blood count might allow two to four hours. A microbial culture may carry a much tighter deadline. As a result, the model's time windows vary much more widely than in most classic VRP problems — some are narrow, others generous.

Another challenge is urban traffic. Exactly as we saw in the note on [time-dependent routing](/en/notes/time-dependent-vrp/), travel time isn't fixed. Travel time between two points at 8 a.m. is not the same as at 11 a.m. A realistic model has to account for this dependence on departure time — which turns the problem into a harder variant of the classic VRPTW.

![A conceptual map of a courier route between several clinics and a central laboratory, marked with each specimen's decay time window](./lab-specimen-courier-routing-mid.webp)

A common practical approach splits the problem into two layers. The first layer uses a fast heuristic algorithm to build an initial route for each vehicle. The second layer refines these routes within a small neighborhood using a more precise solver, such as CP-SAT in OR-Tools. This is the same pattern seen in the note on home-care routing — both problems combine routing with strict scheduling.

## Research and Academic Opportunities

This problem carries significant research potential. One direction is stochastic modeling of travel time and sample-collection time — in practice, neither is known precisely in advance. Another direction is jointly designing the courier route together with clinic appointment scheduling for sample collection, coordinating two separate decisions at once.

A third direction compares a single-laboratory policy against a multi-laboratory policy. When several central labs exist across a city, two decisions have to be made simultaneously: which specimen goes to which lab, and by which route. This is precisely a combined location-routing problem with a biological-decay constraint — a combination still less explored in the health-logistics literature than its industrial counterparts.

## Implementation in Python

The good news is that this problem can be fully modeled and solved with open-source Python tools, with no need for expensive commercial software. [OR-Tools](https://developers.google.com/optimization), specifically its routing module, is built exactly for this family of problems. It natively supports time windows and vehicle capacity.

The skeleton of the model in Python starts like this:

```python
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

# Problem data: travel time matrix, each specimen's decay time window, vehicle capacity
manager = pywrapcp.RoutingIndexManager(len(travel_time_matrix), num_vehicles, depot_index)
routing = pywrapcp.RoutingModel(manager)

def time_callback(from_index, to_index):
    from_node = manager.IndexToNode(from_index)
    to_node = manager.IndexToNode(to_index)
    return travel_time_matrix[from_node][to_node]

transit_callback_index = routing.RegisterTransitCallback(time_callback)
routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)
routing.AddDimension(
    transit_callback_index, 30, 480, False, "Time"
)
# The rest of the model — each point's time window, sample-bag capacity, and the objective — is built the same way.
```

The key detail in a real implementation is defining the time dimension precisely for each specimen. This has to be done independently of any single vehicle — each specimen's deadline is independent of every other specimen's.

## Frequently Asked Questions

<h3>Is this model different from electric-vehicle routing or time-dependent routing?</h3>
<p>Yes. The key difference is where the time window comes from. Here it comes from the specimen's biological decay, not from customer satisfaction or battery range. Structurally, though, it can be modeled with the same classic VRPTW tools.</p>

<h3>Can this problem be started with a simple Excel file?</h3>
<p>Yes, entirely. A simple input file with each collection point's coordinates, the time the specimen is ready, and its delivery deadline is enough. More complex features can be added in a later stage.</p>

<h3>Where can I get help implementing such a model for a real laboratory network?</h3>
<p>For a custom implementation of this model on your real laboratory or hospital network data, you can reach out through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization</a> course also covers the full fundamentals of modeling this family of problems.</p>
