---
title: "Dial-a-Ride: Smart Routing for Patient Transport"
description: "The Dial-a-Ride Problem in non-emergency patient transport, and how to model and solve it with open-source Python tools such as OR-Tools routing."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./dial-a-ride-patient-transport_mini.webp"
minimalImageAlt: "Minimal icon of a patient transport van on a route between home and a clinic"
image: "./dial-a-ride-patient-transport.webp"
imageAlt: "Patient transport van picking up two patients from their homes and taking them to a dialysis clinic"
tags: ["Healthcare Optimization", "Dial-a-Ride", "Patient Transport", "Vehicle Routing", "OR-Tools"]
---

It is seven in the morning. A dialysis patient has to get to the clinic three times a week. She does not drive, and her family is not always available. This is exactly where non-emergency patient transport comes in: a van takes her from home to the clinic and back. But that van rarely travels for just one person.

Companies that manage these trips have dozens of patients every day, each with their own time window. Some must arrive exactly at eight, no earlier and no later. One service may have to move several patients with a single van. A simple route is no longer enough; we must decide which patient rides in which van, and in what order.

In the literature this is the **Dial-a-Ride Problem** (DARP). Its goal is to plan the routes and schedules of several vehicles, each carrying several patients from their pickup points to their destinations. The key difference from ordinary goods routing is that the load is a **passenger** rather than cargo, and unlike a parcel, a passenger cares about waiting time and ride comfort.

## Key Features and How It Differs From Similar Problems

Three features set dial-a-ride apart from ordinary routing. First, each patient has a pickup point and a drop-off point, and both must stay in the same trip, on the same vehicle. Second, each patient has a maximum ride time: the trip must not become too long, even if the vehicle picks up other patients along the way. Third, each vehicle has limited capacity, with several patients on board at once.

The problem also differs from home health care routing, where the nurse or caregiver travels rather than the patient. Here it is the opposite: the patient sits in the vehicle and is moved, which adds comfort and ride-time constraints.

## Why This Matters in the Real World

The world's elderly population grows every year, and many older adults and chronic patients have no car or cannot drive. In the United States, lack of transportation is one of the main reasons for missed medical appointments, and those missed visits impose large costs on the health system. Uber Health launched its non-emergency patient trip coordination service precisely to address this problem.

Dialysis and chemotherapy patients in many countries need several round trips a week, and many hospitals and charities run free or low-cost shuttle services for them. If these services were planned with a dial-a-ride model, the same number of vans could carry more patients, cutting fuel costs and driver hours and improving patient satisfaction.

![Transport van picking up two patients from different parts of the city and taking both to a dialysis clinic](./dial-a-ride-patient-transport-mid.webp)

## Mathematical Formulation

Suppose there are $n$ trip requests. Request $i$ has a pickup node $i$ and a corresponding drop-off node $n+i$. Let $K$ be the set of vehicles. The binary variable $x_{ijk}$ equals one if vehicle $k$ travels directly from node $i$ to node $j$.

$$
\min \sum_{k \in K} \sum_{i} \sum_{j} c_{ij}\, x_{ijk}

$$

The objective minimizes the total cost or distance traveled by all vehicles. The defining feature of dial-a-ride is the pairing constraint: if vehicle $k$ picks up passenger $i$, the same vehicle must also take them to destination $n+i$.

$$

\sum_{j} x_{ijk} = \sum_{j} x_{(n+i)jk} \qquad \forall i, \forall k

$$

This ensures a passenger is not transferred to another vehicle mid-trip. The second constraint controls each passenger's maximum ride time. The variable $T_i$ is the time the vehicle reaches node $i$.

$$

T_{n+i} - T_i \le L_i \qquad \forall i

$$

This inequality limits the time between pickup and drop-off to $L_i$. The stricter this limit, the fewer patients can share a ride. Finding the balance between cost and passenger comfort is the model's main challenge.

## Research Potential

Dial-a-ride is one of the most frequently studied problems in transportation operations research, yet newer versions still offer room for work. Dynamic dial-a-ride, where requests arrive during the day, is an active direction. A stochastic version with uncertain travel times due to traffic is another.

Fairness is also a fresh angle: do all patients get an equal share of service quality? Combining dial-a-ride with electric vehicle fleets pulls in charge scheduling too. Linking the problem with [dialysis chair scheduling](/en/notes/dialysis-chair-scheduling/) offers good material for a thesis or paper.

## Implementing It in Python

Solving dial-a-ride exactly for dozens of requests needs a capable solver. The routing module of Google's open-source [OR-Tools](https://developers.google.com/optimization) is built for exactly this class of problems, supporting pickup-and-delivery constraints, time windows and each passenger's maximum ride time. For smaller, teaching-sized problems, the model can also be written with the library's CP-SAT module.

```python
from ortools.constraint_solver import pywrapcp, routing_enums_pb2

# Each request has a pickup point and a matching drop-off point
num_requests = 6
num_nodes = 2 * num_requests + 1  # Plus the fleet depot
pickups_deliveries = [[1, 7], [2, 8], [3, 9], [4, 10], [5, 11], [6, 12]]

manager = pywrapcp.RoutingIndexManager(num_nodes, 3, 0)
routing = pywrapcp.RoutingModel(manager)

# Each pickup/drop-off pair must be served by the same vehicle, in that order
for pickup, delivery in pickups_deliveries:
    pickup_index = manager.NodeToIndex(pickup)
    delivery_index = manager.NodeToIndex(delivery)
    routing.AddPickupAndDelivery(pickup_index, delivery_index)

# Ride-time limits, time windows and the objective are added the same way
```

Each request's data, including pickup coordinates, destination coordinates and time window, is usually read from an Excel or CSV file. [NetworkX](https://networkx.org/) is a good tool for analyzing and drawing the road network between points. No expensive commercial software is needed for this kind of modeling.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is dial-a-ride the same as ordinary vehicle routing?</h3>
<p>Not exactly. Ordinary vehicle routing moves cargo or goods. Dial-a-ride moves passengers and adds a maximum ride-time constraint and the pairing of pickup and drop-off.</p>

<h3>Which course teaches patient transport problems like this?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian) covers patient-related transport and scheduling problems with open-source tools.</p>

<h3>Can this model be designed specifically for a healthcare center or transport company?</h3>
<p>Yes. To tune the model to your number of vans, service areas and real patient data, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
