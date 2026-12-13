---
title: "Stable Matching: Assigning Medical Residents to Hospitals"
description: "The Gale-Shapley stable matching algorithm for assigning medical residents to hospitals, and the added complexity of matching medical couples with a CP-SAT model in Python."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./medical-residency-matching-problem_mini.webp"
minimalImageAlt: "Minimal icon of a doctor being matched to a hospital"
image: "./medical-residency-matching-problem.webp"
imageAlt: "Diagram of stable matching between medical residents and hospitals, with one medical couple highlighted"
tags: ["Optimization in Healthcare", "Stable Matching", "CP-SAT", "OR-Tools", "Python", "Optimization"]
---

Every year, thousands of newly graduated doctors need to be placed in a hospital for their residency training. Each doctor has a ranked list of preferred hospitals. Each hospital also has a ranked list of preferred doctors, and a limited capacity. The question is: how do we connect these two lists so the result is "stable"? This is exactly the problem this note is about.

## What Is the Real Problem?

This problem is known in the academic literature as the Hospital-Residents Problem. It's an extended version of the classic Stable Marriage problem. The key difference is that each hospital can accept more than one resident — so this is a "many-to-one" matching, not a simple "one-to-one" one.

The goal is to find an assignment that isn't "unstable." An assignment is unstable when there exists a doctor-hospital pair where both would rather be matched with each other than with their current assignment. If such a pair exists, there's a strong incentive to bypass the formal system — exactly what a good matching system has to prevent.

## Mathematical Formulation of Stability

Let $D$ be the set of residents and $H$ the set of hospitals. Each hospital $h$ has capacity $c_h$. The decision variable $x_{d,h}$ equals one if resident $d$ is assigned to hospital $h$. We have two basic constraints: each resident goes to at most one hospital, and each hospital's capacity is respected.

$$
\sum_{h \in H} x_{d,h} \le 1 \quad \forall d \in D

$$

$$

\sum_{d \in D} x_{d,h} \le c_h \quad \forall h \in H

$$

The stability condition doesn't have a simple formula. For every unmatched pair $(d,h)$, we need to guarantee that at least one of the two sides has no preference better than their current situation. Mathematically, this is a conditional logical constraint, not a simple linear inequality. For this reason, the standard way to solve this problem is a dedicated combinatorial algorithm, not an ordinary linear programming model.

## The Gale-Shapley Algorithm: Why No Commercial Solver Is Needed

Here's the good news: unlike most problems on this site, this one doesn't need an optimization solver at all. The "Deferred Acceptance" algorithm, introduced by David Gale and Lloyd Shapley, always finds a stable matching. This algorithm runs in polynomial time and requires no ILP or CP solver.

The algorithm's logic is simple. Every unassigned resident proposes to the first hospital on their preference list. Each hospital, from among all proposals received plus its current residents, keeps the best ones up to its capacity and rejects the rest. A rejected resident proposes to the next option on their list. This cycle continues until no new proposals remain.

The final outcome is always stable — this is a proven mathematical theorem, not just an empirical guess. Interestingly, the result also depends on who does the proposing: if residents propose, the outcome is the most resident-optimal possible. If hospitals propose instead, the outcome shifts in hospitals' favor.

## The Real Complexity: When Medical Couples Enter the Picture

In the real world, many medical residents are married, and their spouse is also a doctor. These two people want to be placed in the same city, or at least in two nearby cities. This constraint is called Couples Matching. The bad news is that adding this constraint takes the problem out of the "always solvable in polynomial time" category.

It has been proven that the hospital-resident problem with couples is, in general, NP-hard. This means there's not even a guarantee that a stable matching exists at all. This is where the simple Gale-Shapley algorithm is no longer sufficient. The practical solution is to fall back on a constraint programming or integer programming model. This model has to explicitly account for the couples constraint. Such a model can be solved with a modern solver like [CP-SAT in OR-Tools](https://developers.google.com/optimization/cp/cp_solver).

In this model, instead of guaranteeing global stability, an objective function is typically defined instead. This function maximizes the number of residents who get their first or second choice. Alongside it, a hard constraint is added requiring both members of a couple to be in the same city. This approach doesn't guarantee full mathematical stability, but in practice it reaches an "approximately stable" and acceptable assignment.

![The complexity of matching medical couples in a matching system](./medical-residency-matching-problem-mid.webp)

## Why This Matters

The biggest real-world application of this algorithm is in the United States. An organization like the NRMP (National Resident Matching Program) matches over forty thousand doctors to hospitals every year using exactly this method. Gale and Shapley won the Nobel Prize in Economics for this theoretical work, as did Alvin Roth for its practical extensions. This is one of the clearest examples of pure mathematical theory becoming a national infrastructure.

This isn't limited to medicine either. The same logic is used in assigning students to schools, interns to companies, and even in some kidney-donor exchange markets. Wherever two sides with different preferences need to be connected, and money shouldn't play the deciding role, stable matching is the natural choice.

## Research and Academic Opportunities

This area still has a lot of open ground for research. One interesting direction is designing approximation algorithms for couples matching that, in practice, almost always find a stable solution. Another direction is matching under incomplete or uncertain preference information — in the real world, residents' preference lists are rarely complete and definite.

A third direction combines stable matching with distributive-fairness constraints — for example, guaranteeing a minimum capacity share for hospitals in underserved regions. This can make a good foundation for a master's or PhD thesis at the intersection of computer science, economics, and health management.

## Implementation in Python

Another piece of good news: the baseline version of this problem requires no solver installation at all — pure Python is enough. For the more complex version with the couples constraint, [OR-Tools](https://developers.google.com/optimization) is free and open-source, so no expensive license is needed.

The basic skeleton of the Gale-Shapley algorithm for the many-to-one case starts like this:

```python
def deferred_acceptance(doctor_prefs, hospital_prefs, capacity):
    """doctor_prefs: dict mapping each doctor to an ordered list of hospitals
    hospital_prefs: dict mapping each hospital to an ordered list of doctors
    capacity: dict mapping each hospital to its capacity
    """
    free_doctors = list(doctor_prefs.keys())
    next_choice = {d: 0 for d in doctor_prefs}
    tentative = {h: [] for h in hospital_prefs}

    while free_doctors:
        d = free_doctors.pop(0)
        h = doctor_prefs[d][next_choice[d]]
        next_choice[d] += 1
        tentative[h].append(d)
        # continue: reject the weakest candidates once h's capacity is exceeded,
        # and return rejected doctors to the free_doctors queue
    return tentative
```

For the couples case, instead of this simple loop, a CP-SAT model is needed that links each couple's assignment variables together. If you're not familiar with mathematical modeling concepts, the note [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a good place to start. For a closer look at scheduling medical staff workloads in a hospital, the note [physician on-call scheduling](/en/notes/physician-on-call-scheduling/) also complements this discussion well.

Building the model usually also draws on the [NetworkX](https://networkx.org/) library, which represents the bipartite preference graph before it's sent to the solver.

## Frequently Asked Questions

<h3>Does the Gale-Shapley algorithm always find a stable solution?</h3>
<p>Yes, for the case without the couples constraint this is a proven theorem. The algorithm always reaches a stable matching in a bounded number of iterations, regardless of problem size.</p>

<h3>Why does this problem differ from the other scheduling problems on this site?</h3>
<p>Because here a dedicated combinatorial algorithm, not a general MILP or CP model, is the main tool. If you're not familiar with the basic concepts in this area, the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course is a good starting point.</p>

<h3>What kind of help can you provide for implementing this model for a specific university or hospital?</h3>
<p>Every university or hospital has its own constraints, from regional quotas to medical-couple rules. For designing a custom model tailored to your real data, you can use the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
