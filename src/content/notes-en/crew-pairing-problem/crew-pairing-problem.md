---
title: "Crew Pairing Problem: Set Partitioning for Airlines"
description: "The airline Crew Pairing Problem and its formulation as a set partitioning/covering model with column generation to cut airline operating costs, in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./crew-pairing-problem-mini.webp"
minimalImageAlt: "Minimal view of a flight chain and a crew shift calendar"
image: "./crew-pairing-problem.webp"
imageAlt: "A multi-day flight chain between several cities with a pilot and flight attendant calendar and mandatory rest periods"
tags: ["Airline Crew Scheduling", "Air Transport", "Set Partitioning", "OR-Tools", "Workforce Scheduling"]
---

Every airline runs hundreds or thousands of flights around the world each day, and behind each flight are a pilot and several flight attendants who must be at the right airport, at the right time, within legal working hours.

Assigning these people to flights looks like a simple scheduling problem. But once flight safety rules come into play, such as maximum daily flight hours, minimum rest between duties and mandatory return to the home base every few days, it becomes one of the hardest and most expensive optimization problems in aviation, known in operations research as the **Crew Pairing Problem**.

The key idea is that instead of assigning people directly to individual flights, a larger unit called a **pairing** is built first: a multi-day chain of flights that starts at a base, moves the crew through several cities and finally brings it back to the same base, while respecting every legal and safety constraint along the way.

The goal is to select a set of pairings from millions of possible options so that every flight is covered exactly once and total cost is minimized. That cost includes pay, overnight hotel costs in destination cities and idle time between flights.

![Factors that affect optimal crew dispatch](./crew-cp.webp)

## Mathematical Formulation

The classic structure of the problem is a **set partitioning/covering** model. Let $F$ be the set of all flights to be covered over the planning horizon (for example, a month), and $P$ the set of all possible legal pairings, where each pairing is a subset of flights connected in time and space that satisfies the legal constraints. The decision variable $x_p$ equals one if pairing $p$ is selected and zero otherwise. The model is:

$$
\min \sum_{p \in P} c_p \, x_p
$$

$$
\sum_{p \in P \,:\, f \in p} x_p = 1 \qquad \forall f \in F
$$

$$
x_p \in \{0,1\} \qquad \forall p \in P
$$

Here $c_p$ is the total cost of pairing $p$, including base pay, overnight hotel costs and penalties for idle hours. The second constraint ensures every flight is covered by exactly one pairing. The main challenge is that $P$ can have millions of members, because the number of legal flight combinations grows exponentially.

That is why pairings are usually not generated up front. Instead, they are built gradually, only when needed, with **column generation**. A subproblem, often a **resource-constrained shortest path** problem, finds new and potentially useful pairings and adds them to the master problem to improve the solution.

## Why This Matters

Flight crew cost is one of an airline's largest operating costs after fuel. Even a few percent of improvement in crew scheduling efficiency can save tens of millions of dollars a year.

Airlines with large networks across Europe and intercontinental routes, such as Lufthansa, face this challenge every day: scheduling crews so that strict aviation safety rules (such as flight time limitations, FTL) are respected, crew job satisfaction is maintained and total cost stays low.

Beyond economics, the problem has a safety dimension. Crew fatigue is a known factor in human error, and modeling rest and duty-hour constraints accurately directly affects flight safety.

On the other hand, every unexpected disruption, such as a storm, a technical delay or a crew member falling ill, requires a fast reshuffle of the schedule. That also makes the problem a dynamic, real-time optimization problem. The note on [airline crew planning](/en/notes/airline-crew-planning/) looks at where all this complexity comes from.

## Research Potential

The Crew Pairing Problem and its companion, **crew rostering**, are among the busiest research areas at the intersection of operations research and air transport. Crew rostering assigns the final pairings to specific people, taking preferences, leave and seniority into account.

Open research directions include better column generation algorithms for larger instances, modeling uncertainty in flight delays and designing **robust pairings** that are disrupted less easily. Others include integrated aircraft and crew scheduling (usually solved separately despite their mutual dependence) and using machine learning to predict disruption probability.

Real-time recovery of crew schedules on the day of operations after a disruption, known as **crew recovery**, is also a complete and lively subfield for a thesis or paper, especially as airlines' growing operational data makes it possible to combine data-driven methods with classic mathematical models.

## Implementing It in Python

Small and medium versions of the problem can be modeled and solved entirely with open-source Python tools, without specialized and very expensive airline scheduling software. For the final set-covering selection of predefined pairings, the model can be written in [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](http://www.pyomo.org/) and solved with open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/).

To generate the legal pairings themselves, with their complex sequencing, timing and legal constraints, the CP-SAT module of [OR-Tools](https://developers.google.com/optimization) is a very good fit. It makes it easy to express constraints such as maximum continuous flight time, minimum rest between duties and mandatory return to base with interval variables and logical constraints, the same approach used for problems such as nurse rostering.

Input data usually comes from a CSV or Excel file with columns for flight number, origin and destination airports, departure time and flight duration, easily read and preprocessed with [pandas](https://pandas.pydata.org/). For smaller airlines or charter operators with a few dozen flights a day, these free tools can be a fully practical alternative to commercial crew scheduling software.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large airlines?</h3>
<p>Not necessarily. Charter operators and regional airlines with fewer flights can also use a simplified set-covering model for crew scheduling and save on hotel costs and idle hours.</p>

<h3>How should I start learning to model scheduling and assignment problems like this?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers the foundations of set partitioning/covering models and constrained scheduling with OR-Tools and CP-SAT, a good entry point into this area.</p>

<h3>What should I do to implement this model for my own company or fleet?</h3>
<p>Share your operational details and organization-specific constraints through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>, and a scheduling model can be designed around them.</p>
