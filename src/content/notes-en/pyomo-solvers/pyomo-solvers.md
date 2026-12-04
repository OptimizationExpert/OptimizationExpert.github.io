---
title: "Three Practical Ways to Get a Solver Working with Pyomo"
description: "A practical guide to installing and choosing solvers for Pyomo: HiGHS, CBC, IPOPT, and Gurobi, and which one fits linear, integer, and nonlinear problems."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./solvers-mini.webp"
minimalImageAlt: "Pyomo logo branching out to solver logos: Gurobi, CPLEX, IPOPT, GLPK, CBC, SCIP"
image: "./solvers.webp"
imageAlt: "Pyomo optimization accessible solving environments: local solvers, Python, remote solver services, and cloud platforms"
tags: ["Python", "Optimization", "Pyomo"]
---

To build a model in Pyomo, you first need a **solver**. Good commercial solvers like Gurobi and CPLEX aren't always free, but several free and reliable options exist too. Below are three practical ways to install and use these solvers, followed by a guide to picking the right one for your problem type.

---

## The Four Solvers Worth Knowing

Before installing anything, it helps to know these four solvers and what each is good at.

**GLPK** is the oldest and simplest option on this list. It works fine for small linear and integer problems but slows down quickly on larger models.

**CBC** is an open-source solver for mixed-integer linear programming (MILP). The [COIN-OR](https://www.coin-or.org/) project maintains it, and it has been the default choice for many teaching projects for years.

**HiGHS** is the newest and fastest open-source solver here. A team at the University of Edinburgh built it, and today it has replaced CBC and GLPK in many projects. HiGHS solves both LP and MILP, usually faster than CBC.

**IPOPT** is built for nonlinear problems (NLP). If your objective or constraints are nonlinear — squared terms, logarithms, and the like — IPOPT is your first choice.

**Gurobi** is the most powerful commercial solver here. For very large MILP problems, it's usually the fastest option by far. Gurobi isn't free, but it offers a full free license to academics.

---

## 1) Installing on Your Own Computer (Best for Long-Term Work)

If you want these solvers running directly on your own system, there are a few separate installation paths.

### Installing GLPK, CBC, and IPOPT with Conda

**You'll need:** Anaconda or Miniconda installed. Get it from [anaconda.com](https://www.anaconda.com/).

**Then just run:**

```bash
conda install -c conda-forge pyomo.solvers
```

This single command installs all three well-known free solvers:
- **GLPK** — linear and integer programming
- **CBC** — integer programming, faster than GLPK
- **IPOPT** — nonlinear programming

⚠️ **Important:** Your Python and Anaconda versions matter here. If you start with a very new version and run into trouble later, reinstalling becomes harder. It's best to start with Python **3.10 or 3.11**.

### Installing HiGHS

Unlike the solvers above, HiGHS is usually installed via pip, not conda:

```bash
pip install highspy
```

Once installed, Pyomo can use HiGHS through the appsi interface:

```python
from pyomo.environ import *
from pyomo.contrib.appsi.solvers.highs import Highs

m = ConcreteModel()
m.x = Var(within=NonNegativeIntegers)
m.obj = Objective(expr=m.x, sense=maximize)
m.c1 = Constraint(expr=m.x <= 10)

opt = Highs()
result = opt.solve(m)
print(value(m.x))
```

Because HiGHS is fully open-source with no license required, it's simpler to install than Gurobi and usually faster than CBC.

### Installing Gurobi and Activating an Academic License

Gurobi requires a license, but getting the free version for students and academic researchers is straightforward:

1. Register at [gurobi.com](https://www.gurobi.com/) with your academic email.
2. Request a free license under the Academic Program.
3. Install the Python library with `pip install gurobipy`.
4. Activate the license on your machine with the `grbgetkey` command Gurobi provides.

Once activated, using it in Pyomo isn't much different from the other solvers:

```python
opt = SolverFactory('gurobi')
opt.solve(m)
```

**Important:** the free academic license only activates on your university's network or through a university VPN. Outside that environment, Gurobi requires a commercial license.

**After installing any solver, run this simple test:**

```python
from pyomo.environ import *

m = ConcreteModel()
m.x = Var(within=NonNegativeReals)
m.obj = Objective(expr=m.x**2)

opt = SolverFactory('ipopt')
opt.solve(m)
print(value(m.x))
```

If it runs without errors, your solver is ready.

---

## 2) Google Colab (No Install, Right in the Browser)

If you don't want to install anything, or your machine isn't powerful enough, Google Colab is the best option.

**All you need to do:**

1. Open this notebook: [Pyomo on Google Colab](https://colab.research.google.com/github/OptimizationExpert/Pyomo/blob/main/Pyomo_on_Google_Colab.ipynb)
2. Sign in with your Google account (free).
3. Run the cells one after another (the ▶ button or Shift+Enter).

Colab installs GLPK, CBC, HiGHS, and IPOPT itself with a single `pip install` command — no local setup needed. Gurobi also works in Colab, but it still needs its own license.

**Upside:** fast, free, no dedicated hardware needed.
**Downside:** once the session closes, you have to reinstall the solver; your code itself is saved, though.

---

## 3) The NEOS Server (No Install, Solved Online)

For smaller, one-off problems, you can use the **NEOS Server** — a free academic server that runs the solver online for you.

**Requirement:** an internet connection; the model should preferably be small, since NEOS limits model size and run time.

**How to use it:**

```python
from pyomo.environ import *

m = ConcreteModel()
m.x = Var(within=NonNegativeReals)
m.obj = Objective(expr=m.x**2 - 4*m.x)

# Using NEOS
mgr = SolverManagerFactory('neos')
res = mgr.solve(m, opt='ipopt')

print(value(m.obj))
```

An interesting detail about NEOS: it also offers a few commercial solvers, like CPLEX, free and limited for academic work. That means you can test a commercial solver's result on a small problem without buying a license.

---

## Which Solver Should You Choose?

This question matters more than installation does. Picking the wrong solver can turn a few seconds of solve time into a few hours. The right choice depends first on your problem type.

**If your problem is linear or mixed-integer (LP/MILP):** CBC is enough for learning and small projects. But if your model grows, try HiGHS — it beats CBC on most benchmarks and is still completely free.

**If your problem is nonlinear (NLP):** IPOPT is practically the only free, reliable option here. HiGHS and CBC aren't designed for nonlinear problems at all, and will give wrong answers or errors on them.

**If your model is very large, or runs in a real industrial setting:** this is where commercial solvers earn their place. An industry where companies like Delta Air Lines plan fleets and crews often prefers Gurobi for large MILP problems — its speed and numerical stability on models with millions of variables still outpaces open-source solvers.

**If your budget is tight but your model is large:** definitely try HiGHS on your real model before buying a commercial license. The performance gap with commercial solvers has narrowed sharply in recent years.

A simple rule of thumb: always start with a free solver. Only move to Gurobi or a similar commercial solver once you hit a real speed or scale limit.

---

## Quick Comparison

| Solver | Problem Type | License | Relative Speed | Best For |
|---|---|---|---|---|
| **GLPK** | Small LP, MILP | Free | Slow | Learning, very small models |
| **CBC** | LP, MILP | Free | Medium | Teaching and mid-size industrial projects |
| **HiGHS** | LP, MILP | Free | Fast | Most real projects, CBC replacement |
| **IPOPT** | NLP | Free | Medium | Nonlinear problems |
| **Gurobi** | LP, MILP, QP | Commercial (free academic license) | Very fast | Very large MILP, industrial use |

| Run Method | Install | Speed | Best For |
|---|---|---|---|
| **Personal computer** | One-time | ⚡⚡⚡ Fast | Long, large projects |
| **Google Colab** | ❌ None | ⚡⚡ Medium | Learning, short-term tests |
| **NEOS Server** | ❌ None | ⚡ Slow | Small problems, first exposure |

---

If you need [help with an optimization project](/en/services/) of your own, that's a good place to start.

## Frequently Asked Questions

<h3>Do I need HiGHS or Gurobi even for small models?</h3>
<p>Not necessarily. For teaching and small models, CBC or GLPK are completely sufficient. HiGHS and Gurobi start to matter once the number of variables and constraints reaches a few thousand or more.</p>

<h3>Does Gurobi's free academic license have a time limit?</h3>
<p>Yes, it's typically renewed annually, and renewal is free and simple as long as you have a valid academic email and network access.</p>

<h3>Can I test several different solvers in one project to compare them?</h3>
<p>Yes, and it's a good idea. Because Pyomo is solver-independent, changing the solver name in `SolverFactory` is enough to rerun the same model with a different solver and compare solve times.</p>

## Summary

Choosing the right solver is one of the most overlooked yet consequential decisions in any optimization project. We covered four core solvers — GLPK, CBC, HiGHS, and IPOPT — plus Gurobi, and what kind of problem each is built for. We saw how to install each one locally, and why Google Colab and the NEOS Server, with no install required, are good options for getting started quickly.

The general rule is simple: start with free solvers like CBC or HiGHS for learning. Only move toward commercial options like Gurobi once your real model hits a genuine speed limit.
