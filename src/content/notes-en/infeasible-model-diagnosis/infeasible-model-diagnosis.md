---
title: "Infeasible Model: How Do You Find the Guilty Constraint?"
description: "An introduction to techniques for diagnosing the irreducible infeasible subset in infeasible optimization models, implemented with OR-Tools CP-SAT in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./infeasible-model-diagnosis_mini.webp"
minimalImageAlt: "Simple icon of two separated circles with an X mark between them"
image: "./infeasible-model-diagnosis.webp"
imageAlt: "Two separated feasible regions with no shared space, representing a conflict between two model constraints"
tags: ["Constraint Programming", "Model Diagnosis", "CP-SAT", "Optimization", "OR-Tools"]
---

You've written your production scheduling model — dozens of constraints, from line capacity to delivery deadlines. You run the solver. After a few minutes of waiting, it hands back a single word: INFEASIBLE. Now what?

1. Cry?
2. Call the colleague who wrote this model?
3. Google it?
4. Ask ChatGPT?

None of the above. Just read this note.

This experience is familiar to anyone who's worked with optimization. The model grows, constraints pile up, and one day the solver says no solution exists. The question isn't "why don't we have a solution"; the question is "which constraint is to blame." This note answers exactly that second question.

### The Difference Between INFEASIBLE and UNKNOWN

Before anything else, you need to distinguish between two different solver states. INFEASIBLE means the solver has formally proven that no solution exists. UNKNOWN means time ran out without proving anything. These are completely different problems.

Proving that a large model is infeasible can itself be as hard as finding the optimal solution. That's why a model that really is infeasible sometimes only returns UNKNOWN. The fix for this case is more time or a simpler model — not hunting for the guilty constraint.

### A Few Practical Tricks for the UNKNOWN State

Sometimes a solver is fast on most instances of a problem but gets stuck on one particular instance. This pattern usually signals a hard sub-section inside that instance. Maybe just one specific combination of staff and shifts, in one small time window, is locking up the whole model.

One effective trick is to decompose the time horizon into smaller windows — say, one chunk every four hours. Solve each chunk separately and measure its solve time. Whichever chunk takes the longest is probably the problematic part. You can then hold that part fixed with a known solution, or give the solver a partial hint. Another option is assigning more resources to that same window.

A second trick is building an initial solution with human logic. The same rules an experienced scheduler uses to lay out shifts can be implemented by hand. This solution, even if not optimal, is given to the solver as a hint and speeds up the search.

A third trick is manually reviewing the model itself on a small instance. Print out every variable and constraint in the model for a small instance and go through them one by one. Sometimes a simple bug in the code causes extra, unintended constraints to get added to the model. This kind of error is usually only discoverable through manual review of a small instance.

### Why Finding the Guilty Constraint by Hand Is Hard

With a small number of constraints, you can remove them one at a time and re-solve. But with dozens or hundreds of constraints, this quickly becomes impractical. The number of possible combinations to remove grows exponentially.

What you actually need is the smallest subset of constraints that conflict with each other. This subset is called the irreducible infeasible subset, or IIS. If even one constraint in this core is removed, the model becomes feasible again. Every other constraint is innocent in this particular conflict.

### A Conceptual Formulation

Suppose we denote the model's set of constraints as $C = \{c_1, \dots, c_n\}$. For each constraint $c_i$, we define a binary variable $a_i$ that controls whether that constraint is active. The goal is to find the smallest subset of these constraints that is infeasible on its own:

$$
A^{*} = \arg\min_{A \subseteq \{1,\dots,n\}} |A| \quad \text{s.t.} \quad \bigwedge_{i \in A} c_i \ \text{is infeasible}
$$

Every proper subset smaller than $A^{*}$ must remain feasible. This minimality property is what distinguishes a true conflict core from a random list of suspect constraints.

### A Practical Approach: Assumption Constraints

Constraint programming solvers like [OR-Tools](https://developers.google.com/optimization) implement this idea natively. Every hard constraint sits behind an optional binary variable. These variables are presented to the solver as "assumptions."

When the solver returns INFEASIBLE, a separate method is called. This method returns exactly the minimal subset of conflicting assumption variables. No more manual removal and trial and error needed.

![The conflict core: out of dozens of constraints, only two are actually inconsistent with each other](./infeasible-model-diagnosis-mid.webp)

### Why This Matters in the Real World

A company like Lufthansa, scheduling flight crews, has dozens of simultaneous constraints. Legal working hours, mandatory rest periods, and each pilot's qualification for each aircraft type all have to be respected at the same time. When a change to the flight schedule makes these constraints inconsistent, the planning team needs to quickly figure out which constraint is the blocker.

Without a tool for diagnosing the conflict core, this search takes hours. The operations team is forced to loosen constraints by guesswork, with no certainty they've found the real reason. This both wastes time and erodes trust in the model.

A model that can precisely point to the guilty constraint has real operational value. The planner can go straight to that constraint; negotiate it with the relevant manager, or build an alternative scenario. This is exactly the difference between a trustworthy tool and a black box.

### Room for Academic and Research Work

Extracting the conflict core is an active area of research in optimization and constraint programming. One research direction is comparing extraction algorithms. Simple elimination methods, methods like [QuickXplain](https://cdn.aaai.org/AAAI/2004/AAAI04-027.pdf), and conflict-learning-based methods each have different performance characteristics.

A second direction is distinguishing between the core that's minimal by constraint count and the core that's minimal by the cost of resolving the conflict. Sometimes a two-constraint core exists that's expensive to resolve, versus a three-constraint core that's cheaper to resolve. Choosing between the two is itself a decision problem.

A third direction is applying this technique in real-time systems. When a scheduling system has to re-plan within a few seconds, the speed of extracting the conflict core becomes directly operationally important. A fourth direction compares this technique between constraint programming and mixed-integer programming.

### Implementation in Python

The good news is that this capability already exists, ready to use, in the open-source [OR-Tools](https://developers.google.com/optimization) library and its CP-SAT module. No expensive commercial solver is needed. The code below shows a small example. Three jobs run on one machine and share a common deadline. The total duration of these three jobs exceeds the available horizon.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

jobs = ["J1", "J2", "J3"]
duration = {"J1": 4, "J2": 3, "J3": 5}
deadline = {"J1": 6, "J2": 6, "J3": 6}
big_horizon = 20

start = {j: model.NewIntVar(0, big_horizon, f"start_{j}") for j in jobs}
end = {j: model.NewIntVar(0, big_horizon, f"end_{j}") for j in jobs}
interval = {j: model.NewIntervalVar(start[j], duration[j], end[j], f"iv_{j}") for j in jobs}

model.AddNoOverlap(list(interval.values()))

assume = {}
for j in jobs:
    b = model.NewBoolVar(f"assume_deadline_{j}")
    model.Add(end[j] <= deadline[j]).OnlyEnforceIf(b)
    assume[j] = b

model.AddAssumptions(list(assume.values()))

solver = cp_model.CpSolver()
status = solver.Solve(model)
print("Status:", solver.StatusName(status))

if status == cp_model.INFEASIBLE:
    core = solver.SufficientAssumptionsForInfeasibility()
    culprit_jobs = [j for j, b in assume.items() if b.Index() in core]
    print("Guilty constraints:", culprit_jobs)
```

Running this code returns INFEASIBLE and identifies exactly two jobs as the culprits — not all three. This means the solver has correctly found the smallest inconsistent subset. The third job is innocent in this particular conflict.

### What If You're Using Gurobi?

The commercial solver [Gurobi](https://www.gurobi.com/) implements this feature even more simply. After getting an INFEASIBLE status, just call the `computeIIS` method. There's no need to manually define assumption variables; Gurobi finds the conflict core itself.

```python
import gurobipy as gp
from gurobipy import GRB

model = gp.Model("production")
x1 = model.addVar(name="x1")
x2 = model.addVar(name="x2")

model.addConstr(x1 + x2 <= 100, name="capacity")
model.addConstr(x1 >= 70, name="demand1")
model.addConstr(x2 >= 60, name="demand2")

model.optimize()

if model.status == GRB.INFEASIBLE:
    model.computeIIS()
    for c in model.getConstrs():
        if c.IISConstr:
            print("Guilty constraint:", c.ConstrName)
```

In this example, production capacity is 100 units, but total demand is 130 units. Running the code shows all three constraints are genuinely guilty. Removing any one of these three makes the model feasible again. Gurobi also lets you save this core to a separate file with the `model.write("model.ilp")` command.

Using Gurobi requires a license, though a free version is available for academics and small models. For mixed-integer problems with fully open-source tools like [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](http://www.pyomo.org/), this assumption-constraint idea can be reconstructed with manual conditional variables on solvers like [HiGHS](https://highs.dev/) as well. The Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling and optimization</a> teaches exactly this kind of advanced modeling technique.

### But Maybe You Don't Need Any of This

With all these tools available, there's also a simpler method that shouldn't be forgotten. When you write the model, add constraints one at a time — not all at once. After each new constraint, re-solve the model.

The exact moment the model flips from feasible to infeasible, you've found your culprit. This is the simplest and most reliable diagnostic method, because you've personally witnessed the exact moment of failure.

Ready-made tools, like the conflict core or assumptions, don't replace this habit. They're useful for large, complex models, where building up gradually is no longer practical. But for most projects, this simple habit is enough. Don't wear yourself out with complicated tools on smaller problems.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, those are both good places to start.

## Frequently Asked Questions

<h3>If the solver returns UNKNOWN instead of INFEASIBLE, what should I do?</h3>
<p>First, increase the solve time or simplify the model. The conflict-core technique only makes sense once the solver has actually proven the model is infeasible.</p>

<h3>Where can I learn advanced modeling and model-diagnosis techniques?</h3>
<p>The course <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Mathematical Modeling and Optimization</a> covers the principles of building, validating, and diagnosing optimization models with open-source tools.</p>

<h3>Can this method be applied to our own large, real-world model?</h3>
<p>Yes; the constraint structure and model size differ from project to project. It's best to design the diagnostic approach around that specific model. You can raise your project's details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">the services page</a>.</p>
