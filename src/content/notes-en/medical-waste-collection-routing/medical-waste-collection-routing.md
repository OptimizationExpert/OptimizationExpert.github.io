---
title: "Routing the Collection of Medical and Infectious Waste"
description: "Why collecting infectious waste from hospitals is a special routing problem with safety constraints and time windows, and how to model and solve it with Python."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./medical-waste-collection-routing_mini.webp"
minimalImageAlt: "Minimal icon of a specialized medical-waste truck and a biohazard symbol"
image: "./medical-waste-collection-routing.webp"
imageAlt: "Routing of an infectious-waste collection truck between several hospitals with permitted time windows"
tags: ["Supply Chain", "Vehicle Routing", "OR-Tools", "Optimization in Healthcare", "Optimization"]
---

Every hospital, clinic, and laboratory produces a daily volume of waste that's different from household waste. Used syringes, blood-soaked bandages, leftover medication, and lab specimens all count as infectious or hazardous waste. This waste can't be collected every few days like municipal waste. Regulations in most countries set a strict time window for its collection. This single constraint makes routing the collection truck far harder than an ordinary vehicle routing problem.

## What Is the Real Problem?

A specialized truck has to visit dozens of hospitals, clinics, and labs every day. Each site has a permitted delivery window — say, only between 8 and 10 in the morning. Sometimes the reason is emergency-entrance traffic, sometimes municipal health regulations. The truck has to keep different waste types separate: sharps go in one compartment, general infectious waste in another. The truck's weight capacity is limited, and once it's full, it has to head to the disposal or incineration facility. If capacity isn't enough, multiple round trips are needed in a single day.

A delay in collection isn't just a scheduling problem. The longer infectious waste sits in place, the higher the risk of contamination and complaints. At the same time, health inspectors typically impose fines for late collection. For this reason, medical waste transport companies have to plan each truck's route carefully. The goal is to respect time windows while also minimizing distance and fuel cost. This is exactly what's called vehicle routing with time windows in the optimization literature, with a few extra safety constraints added.

## Why This Matters

The volume of medical waste worldwide keeps rising. Population growth, hospital expansion, and the COVID-19 pandemic have all multiplied this volume several times over. In many countries, environmental regulations also get stricter every year. A company like Stericycle in North America collects and disposes of infectious waste daily from thousands of hospitals, clinics, and dental offices. Such companies face exactly this challenge: with a limited number of trucks, every customer's time window has to be respected, while fuel and labor costs stay low.

For a mid-sized company with a few dozen trucks, even a ten percent reduction in distance delivers significant savings — in both fuel and driver hours. On the other hand, violating a permitted time window can lead to the company's operating license being revoked. So this problem has both an economic dimension and a legal and public-health one. Exactly for this reason, investing in a well-built optimization model pays for itself quickly.

![Network for collecting infectious waste with each site's permitted time window](./medical-waste-collection-routing-mid.webp)

## Mathematical Formulation of the Problem

This problem can be treated as a version of vehicle routing with time windows and multiple load types. Let the set $N$ include all hospitals and clinics, and node $0$ represent the disposal or transfer facility. The fleet has $K$ trucks with weight capacity $Q$. Each customer $i$ has weight demand $d_i$ and a permitted time window $[a_i, b_i]$. The travel time between nodes $i$ and $j$ is denoted $t_{ij}$.

The binary variable $x_{ijk}$ equals one if truck $k$ travels directly from node $i$ to node $j$. The continuous variable $\tau_i$ denotes the arrival time at node $i$. The objective function minimizes the total distance traveled by all trucks:

$$
\min \sum_{k=1}^{K} \sum_{i \in N \cup \{0\}} \sum_{j \in N \cup \{0\}} c_{ij} \, x_{ijk}
$$

Every site must be visited exactly once, by exactly one truck:

$$
\sum_{k=1}^{K} \sum_{j \in N \cup \{0\}} x_{ijk} = 1 \quad \forall i \in N
$$

Each truck's weight capacity must not be violated along its route:

$$
\sum_{i \in N} d_i \sum_{j \in N \cup \{0\}} x_{ijk} \le Q \quad \forall k
$$

Each site's permitted time window is enforced with a constraint on arrival time; a truck may arrive early and wait, but it cannot arrive late:

$$
a_i \le \tau_i \le b_i \quad \forall i \in N
$$

Finally, a time-propagation constraint is also needed. It guarantees that if a truck travels from $i$ to $j$, the arrival time at $j$ stays consistent with the service time at $i$. This is exactly the same structure seen in [the time-dependent vehicle routing problem](/en/notes/time-dependent-vrp/). The difference here is that the time window is on the destination, not on travel speed.

## Research and Academic Opportunities

This problem has a rich research ground, since it combines several real constraints at once. One interesting direction is multi-compartment routing — each truck has to carry several waste types in separate compartments. This version is more complex than ordinary single-load routing and relatively few papers have addressed it. Another direction is stochastic modeling of waste volume, since the volume each hospital produces varies day to day and isn't known with certainty.

A third direction is multi-objective modeling. Instead of minimizing only distance, the risk of infectious waste lingering en route can also be set as a second objective. Siting transfer or disposal facilities can also be solved jointly with routing. This combination resembles the classic facility location problem, with an added biosafety constraint. For large-scale problems with hundreds of customers, metaheuristics and large neighborhood search are a more practical option than exact solving.

## Implementation in Python

The good news is that solving this problem doesn't require expensive commercial routing software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library has a dedicated routing solver built exactly for this kind of problem. This solver natively supports capacity and time-window constraints and delivers answers in reasonable time even for hundreds of nodes. Another alternative is modeling directly with the [CP-SAT](https://developers.google.com/optimization/cp) solver, which offers more flexibility for more complex logical constraints.

Building the model usually starts by defining the distance and time matrices. The time dimension and the capacity dimension are then added to the model. The snippet below shows only the initial skeleton of this model:

```python
from ortools.constraint_solver import routing_enums_pb2, pywrapcp

manager = pywrapcp.RoutingIndexManager(len(distance_matrix), num_vehicles, depot_index)
routing = pywrapcp.RoutingModel(manager)

def time_callback(from_index, to_index):
    from_node = manager.IndexToNode(from_index)
    to_node = manager.IndexToNode(to_index)
    return travel_time[from_node][to_node]

transit_callback_index = routing.RegisterTransitCallback(time_callback)
routing.AddDimension(transit_callback_index, slack_max=30, capacity=600,
                      fix_start_cumul_to_zero=False, name="Time")
time_dimension = routing.GetDimensionOrDie("Time")
# The remaining time-window constraints, weight capacity, and objective function
# are defined the same way.
```

Input data for this model is typically a simple Excel or CSV file. It includes each site's coordinates, permitted time window, and approximate daily waste weight. If you're not familiar with mathematical modeling before diving into code, don't worry. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course starts from the same simple examples and builds up step by step to problems like this one.

If you need [help with an optimization project](/en/services/) of your own, this services page is a good place to start.

## Frequently Asked Questions

<h3>Does this problem differ from ordinary municipal waste routing?</h3>
<p>Yes. Municipal waste usually has no strict time window, and all of its load is of the same type. Medical waste has both a legal time window and a requirement to carry different hazard types in separate compartments.</p>

<h3>Why can't this problem be solved with general-purpose routing software like online maps?</h3>
<p>Because those tools don't simultaneously account for multiple time windows, weight capacity, and load-type separation. Problems like this need a dedicated optimization model. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course teaches exactly this kind of modeling.</p>

<h3>Can such a model be implemented for our own company or hospital?</h3>
<p>Yes, every company needs custom modeling based on its number of customers, fleet type, and local regulations. For this, you can request <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
