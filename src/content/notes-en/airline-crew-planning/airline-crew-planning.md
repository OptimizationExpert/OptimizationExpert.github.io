---
title: "Airline Crew Planning: Why Is It So Hard?"
description: "Why airline crew planning is so hard: exact flight coverage, network structure, labor rules, the aircraft schedule and cost versus crew satisfaction."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./airline-crew-planning-mini.webp"
minimalImageAlt: "Minimal view of a flight network and a crew chain"
image: "./airline-crew-planning.webp"
imageAlt: "Airline crew planning and the complexity of flight networks and labor rules"
tags: ["Airline Crew Planning", "Air Transport", "Operations Research", "Workforce Scheduling"]
---

When you board a plane, you probably never wonder why these particular pilots and flight attendants are on your flight. But the choice is not random.

Weeks before the flight, optimization specialists picked one schedule out of an enormous number of possibilities. That schedule has to be legal, low-cost and acceptable to the crew. This is what operations research does: turning an extremely complex problem into a routine business process. This note looks at what makes this problem so difficult.

![Airline crew planning and the complexity of flight networks](./airline-crew-planning.webp)

## Full Coverage: No Less, No More

The starting point sounds simple: every scheduled flight must have a crew, exactly once. No flight may go without a crew, and no flight may have two crews.

The catch is that crews rarely fly a single flight. They work a chain of flights that may span several days, starting and ending at their home base. In the literature these chains are called **pairings**. When an airline operates thousands of flights a day, the number of chains that could be built is practically uncountable.

## Network Structure: Hub or Point-to-Point?

The size of the solution space depends heavily on network design. In a hub-and-spoke network, crews fly out from the base to a destination and back, and the key decisions are concentrated at the hub. In a point-to-point network, crews continue from each destination to the next, and at every airport several connecting flights are available.

Airlines with point-to-point networks, such as AirAsia, face a much larger solution space, because these choices pile up at every stop, for every crew and across all the day's flights.

## Legality: Where Complexity Multiplies

A pairing is usable only if it is legal. Rules apply in two layers. The first is aviation regulation: limits on duty hours per shift, minimum rest between duties and weekly flight-hour caps. The second is labor and union agreements, which are often stricter, such as a guaranteed minimum monthly pay and a required number of days off.

![Labor rules and safety limits in crew scheduling](./airline-crew-planning-mid.webp)

The important point is that a pairing that satisfies every government regulation may still be completely unacceptable under the labor agreement. In modeling terms, that means a large number of combinatorial constraints that must all hold at once.

## Dependence on the Aircraft Schedule

The number of flight attendants per flight depends on the aircraft size, so crew requirements are not final until the aircraft assignment is settled, and the aircraft schedule keeps changing. Crew planning is therefore not a standalone problem; in practice it is one link in the airline's larger planning chain.

## Feasible Is Not Enough; the Schedule Must Be Good

Finding a legal schedule is only half the job. The real question is which schedule is best, and several objectives compete. Crew cost is one of the largest cost items for any airline. Crew satisfaction can be neglected in a low-cost schedule. The third objective is operational robustness.

Suppose a crew switches between two aircraft within a pairing. If the first flight is delayed, the delay spreads to the next one. Sometimes that delay pushes the crew past its duty limit and the airline has to call in reserve crew. A good schedule balances all these objectives.

## And All of It, Fast

Ultimately the goal is to produce the best possible schedule: legal, low-cost and attractive to the crew. But it has to be produced fast enough to be useful in real operations. A schedule that is optimal but takes days to compute has little value in the real world.

## The Operations Research View

If you know optimization, you have probably spotted classic problems in this description. Covering each flight exactly once is a **set partitioning** structure. Generating legal pairings from the huge solution space is usually done with **column generation**, and the pairing generation step is itself a resource-constrained shortest path problem on the flight network. The full formulation and column generation are covered in the note on the [crew pairing problem](/en/notes/crew-pairing-problem/).

The same tools, with some changes, are used in other fields too. In transport and supply chains, building legal flight chains follows almost the same logic as building routes for a vehicle fleet: every customer must be served exactly once and every route must start and end at the depot. The same is true of nurse and physician shift scheduling in healthcare, as in [hospital staff scheduling](/en/notes/hospital-staff-scheduling-lns/): every shift must be covered, minimum rest between shifts respected and staff satisfaction considered.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Summary

Airline crew planning combines exact coverage, a huge solution space, layers of rules, dependence on other schedules and conflicting objectives. A schedule that merely follows the rules is not necessarily a good one. The real value of optimization is finding a schedule that is both feasible and worth running.

## Frequently Asked Questions

<h3>Why can't this problem be solved by trial and error or a planner's experience?</h3>
<p>Because the number of possible legal pairings for a large flight network is far beyond manual calculation and even human intuition. Only mathematical optimization methods can find a feasible, low-cost schedule in that enormous space.</p>

<h3>How is this note different from the full mathematical formulation?</h3>
<p>This note focuses on where the problem's complexity comes from. For the exact mathematical model, objective and constraints, see the note on the <a href="/en/notes/crew-pairing-problem/" style="color:#2563EB; font-weight:bold;">crew pairing problem</a>.</p>

<h3>How can I learn or implement this kind of modeling for my own problem?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers the foundations of modeling covering and scheduling problems. To implement a model on your organization's real data, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
