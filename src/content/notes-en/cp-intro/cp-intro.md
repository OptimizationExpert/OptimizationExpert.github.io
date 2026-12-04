---
title: "Finding All Solutions with OR-Tools"
description: "Learn to find all solutions to a model with Constraint Programming in OR-Tools; a simple, runnable Python example for understanding how to enumerate solutions."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./cp-intro-mini.webp"
minimalImageAlt: "Minimal optimization icon"
image: "./cp-intro.webp"
imageAlt: "Finding all solutions with OR-Tools and Constraint Programming | Python"
tags: ["OR-Tools", "CP-SAT", "CP", "Math Puzzle", "Constraint Programming"]
---

## A Quick Look at CP with OR-Tools

Today we'll start with a simple problem and review the concept of **Constraint Programming (CP)**.

### Problem Statement

Consider the following problem:

$$
\begin{aligned}
\max \quad & x+y \\
\text{s.t.} \quad & x+5y \leq 2 \\
& x,y \in \{0,1,2\}
\end{aligned}
$$

As you can see, our decision variables $x$ and $y$ are **integer** variables, and they can't take on just any value.

Each variable's domain is:

$$
D(x)=D(y)=\{0,1,2\}
$$

But what does this actually tell us?

In this problem, we need to consider two parts at the same time:

1. The **objective function**, which is to be maximized;
2. The **problem's constraints**, which determine which combinations of variables are allowed.

Our objective function is:

$$
\max(x+y)
$$

And the problem's constraint is:

$$
x+5y\leq2
$$

So once we pick a value for $x$, we can no longer pick just any value we want for $y$.

In fact, the variables' values become dependent on one another through the constraints. This is exactly one of the core ideas in **Constraint Programming**.

---

### Implementing the Problem in OR-Tools

To solve the problem, we use the **CP-SAT** solver in the OR-Tools library.

```python
from ortools.sat.python import cp_model
model = cp_model.CpModel()
x = model.new_int_var(0, 2, "x")
y = model.new_int_var(0, 2, "y")
model.add(x + 5 * y <= 2)
model.maximize(x + y)
solver = cp_model.CpSolver()
status = solver.solve(model)
print(solver.status_name(status))
print("OF =", solver.objective_value)
print(f"x = {solver.value(x)}, y = {solver.value(y)}")
```

Here, we first define the variables $x$ and $y$:

```python
x = model.new_int_var(0, 2, "x")
y = model.new_int_var(0, 2, "y")
```

So:

$$
x,y\in\{0,1,2\}
$$

Then we add the following constraint to the model:

```python
model.add(x + 5 * y <= 2)
```

which corresponds to the mathematical relation:

$$
x+5y\leq2
$$

Finally, we specify the objective function:

```python
model.maximize(x + y)
```

That is:

$$
\max(x+y)
$$

---

## Finding All Feasible Solutions

So far, we've asked the solver to solve the optimization problem and find the best answer. But an important question comes up:

> What if, instead of the best answer, we want to find **all feasible solutions** to the problem?

For this, we can use the following class:

```python
CpSolverSolutionCallback
```

We build a callback that prints the variable values every time the solver finds a feasible solution.

```python
class VarArraySolutionPrinter(cp_model.CpSolverSolutionCallback):
    """Print all intermediate solutions."""
    def __init__(self, variables: list[cp_model.IntVar]):
        super().__init__()

        self.__variables = variables
        self.__solution_count = 0

    def on_solution_callback(self) -> None:
        self.__solution_count += 1
        print(f"Solution {self.__solution_count}")
        for variable in self.__variables:
            print(
                f"{variable} = {self.value(variable)}",
                end=" ")
        print()

    @property
    def solution_count(self) -> int:
        return self.__solution_count
```

Every time the solver finds a new solution, the following method is called:

```python
on_solution_callback()
```

And the variable below keeps track of how many solutions have been found:

```python
self.__solution_count
```
---

### Enumerating All Solutions

Now we can define the model without an objective function and ask the solver to find all feasible solutions.

```python
def all_solutions_sample_sat():
    model = cp_model.CpModel()
    x = model.new_int_var(0, 2, "x")
    y = model.new_int_var(0, 2, "y")
    model.add(x + 5 * y <= 2)
    solver = cp_model.CpSolver()
    solution_printer = VarArraySolutionPrinter([x, y])
    solver.parameters.enumerate_all_solutions = True
    status = solver.solve(
        model,
        solution_printer)

    print(f"Status = {solver.status_name(status)}")
    print(
        f"Number of solutions found: "
        f"{solution_printer.solution_count}"
    )
all_solutions_sample_sat()
```

The key line here is:

```python
solver.parameters.enumerate_all_solutions = True
```

With this option turned on, the solver doesn't stop its search after finding the first solution; it examines every feasible solution.

## Examining the Feasible Solutions

To get a better feel for the problem, let's look at the constraint again:

![Diagram of the solution space and feasible region for the CP problem with constraint x+5y≤2](./cp-intro-domain.webp)

The diagram above shows all 9 possible states for $(x,y)$; the green points are the feasible solutions that fall below the constraint line $x+5y=2$, and the darker point is the problem's optimal solution.

$$
x+5y\leq2,\qquad x,y\in\{0,1,2\}
$$

If $y=0$, the constraint becomes:

$$
x\leq2
$$

So we have three feasible solutions:

$$
(x,y)\in\{(0,0),(1,0),(2,0)\}
$$

But if $y=1$, we'd get:

$$
x+5\leq2
$$

which isn't possible. For $y=2$ as well:

$$
x+10\leq2
$$

which also isn't possible.

So the set of feasible solutions is:

$$
\mathcal{F}=\{(0,0),(1,0),(2,0)\}
$$

Looking again at the objective function:

$$
\max(x+y)
$$

The objective function's values for the feasible solutions are:

$$
f(0,0)=0,\qquad
f(1,0)=1,\qquad
f(2,0)=2
$$

So the optimal solution is:

$$
x^*=2,\qquad y^*=0,\qquad z^*=2
$$

---

## What If We Only Want $n$ Solutions?

Now suppose we don't want all the feasible solutions, and we just want the solver to stop after finding $n$ solutions.

For this, we can slightly modify the previous callback and define a **limit** on the number of solutions.

```python
class VarArraySolutionPrinterNSolutions(
    cp_model.CpSolverSolutionCallback
):
    def __init__(
        self,
        variables: list[cp_model.IntVar],
        n: int
    ):
        super().__init__()
        self.__variables = variables
        self.__solution_count = 0
        self.__limit = n

    def on_solution_callback(self) -> None:
        self.__solution_count += 1
        print(f"Solution {self.__solution_count}")
        for variable in self.__variables:
            print( f"{variable} = {self.value(variable)}", end=" " )

        print()
        if self.__solution_count == self.__limit:
            self.stop_search()

    @property
    def solution_count(self) -> int:
        return self.__solution_count
```

The key difference is here:

```python
if self.__solution_count == self.__limit:
    self.stop_search()
```

That is, whenever the number of solutions found reaches the specified limit, the solver's search stops.

---

### Example: Finding Only Two Solutions

For example, if we want to find only two feasible solutions:

```python
def all_solutions_sample_sat_nsolution():
    model = cp_model.CpModel()
    x = model.new_int_var(0, 2, "x")
    y = model.new_int_var(0, 2, "y")
    model.add(x + 5 * y <= 2)
    solver = cp_model.CpSolver()
    solution_printer = VarArraySolutionPrinterNSolutions(
        [x, y],2)
    solver.parameters.enumerate_all_solutions = True
    status = solver.solve(model, solution_printer)
    print(f"Status = {solver.status_name(status)}")
    print(
        f"Number of solutions found: "
        f"{solution_printer.solution_count}"
    )
all_solutions_sample_sat_nsolution()
```

In this example, the value:

```python
n=2
```

is passed to the callback:

```python
VarArraySolutionPrinterNSolutions([x, y], 2)
```

So the solver stops its search after finding two solutions.

---

## Summary

In this simple example, we saw a few important concepts in **Constraint Programming**.

First, we specified the variables' domains:

$$
D(x)=D(y)=\{0,1,2\}
$$

Then we defined a constraint between the variables:

$$
x+5y\leq2
$$

This constraint made not every combination of $x$ and $y$ acceptable, shrinking the solution space from

$$
3\times3=9
$$

possible states down to just three feasible solutions:

$$
\mathcal{F}
=
\{(0,0),(1,0),(2,0)\}
$$

Then we saw that in OR-Tools we can run three kinds of search:

- finding the optimal solution;
- finding all feasible solutions;
- finding only $n$ feasible solutions.

This simple example is an introduction to one of the core ideas in CP:

> **Variables have domains, and constraints determine which values within those domains are consistent with each other.**

In larger problems, the power of Constraint Programming becomes clearer when different constraints eliminate a large part of the search space.

If you want to learn full step-by-step modeling and solving of more complex problems in Python with OR-Tools, this is covered project by project in the Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain routing and optimization with Python</a>. For a better sense of where this kind of modeling fits in, also see the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/); and if you want to run this code without installing anything on your own machine, the guide to [Google Colab](/en/notes/google-colab/) and [ways to use solvers in Pyomo](/en/notes/pyomo-solvers/) will help.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
