---
tags:
  - computer-science/program-synthesis
draft: false
---
## Intro

A **benchmark** is a fixed collection of synthesis tasks that is used to compare synthesizers. The goal of a comparison is to isolate the performance of the algorithms themselves. When two synthesizers differ in how many tasks they solve, or how fast, we want that difference to come from the algorithms, and not from which machine ran them, or which random numbers happened to be drawn.

We divide into three sections:
1. First we define what a benchmark consists of, what a trial and a run are, what we can measure about it, and where the tasks of a benchmark come from. 
2. Then we look at how to run a comparison so that its result can be interpreted: the three sources of noise (the benchmark, the seeds and the machine), what removes or measures each of them, and a protocol for reporting. 
3. Finally we look at specific benchmarks: what each one contains and how they differ.

The note assumes the definitions of [[Program Synthesis]], in particular [[Program Synthesis#Input-Output Examples|example-based specifications]] and [[Program Synthesis#Generalization|generalization]]. The first two parts are general. The last part describes the benchmarks of the Julia framework Herb, which I use for my thesis, and some that I built for it.

## Benchmarks and Trials

### Tasks, Suites and Trials

A **task** is one instance of the synthesis problem: a specification together with a search space. For an example-based task this is a list of examples $E = ((i_1, o_1), \dots, (i_n, o_n))$ and a grammar $G$. Some benchmarks give every task its own grammar, others share one grammar across all tasks. A **benchmark** (or **suite**) is a finite set of tasks $T$, usually drawn from one domain, such as string transformations.

A synthesizer is run with a **budget**, a limit on the resources it may use, usually a time limit, a limit on the number of candidate programs it may evaluate, or both. A **trial** fixes everything that a comparison gives to every synthesizer in the same way: a task $t$, a fold $f$ (which examples the synthesizer may see, explained below) and a seed $s$ for its random number generator. A **run** is one synthesizer $a$ executing one trial, on a machine in state $m$:

$$
\text{trial} = (t, f, s), \qquad \text{run} = (a, t, f, s, m)
$$

A run produces a set of **outcomes**, such as whether it solved the task and how long it took. A comparison of two synthesizers $a$ and $b$ runs both on the same set of trials, and compares the outcomes.

Of the five components of a run, only $a$ is what we want to compare. The other four vary as well, and each of them changes the outcome.

The fold $f$ is itself random: it comes from a random split of the examples, with a seed of its own. It is still kept apart from the seed $s$ of the synthesizer, because $f$ is randomness in the task and $s$ is randomness in the algorithm, and keeping them apart lets us control each one separately. The machine $m$ is different again: it should not matter at all.

Running every task once, with one fixed fold and one fixed seed, gives a perfectly repeatable number that says little, because it describes one draw of the task and one draw of the algorithm. What we want is the performance of $a$ *across* tasks, folds and seeds: its average over them, and how far that average can be trusted. So tasks, folds and seeds are sampled, not fixed. The work is to make their variation the same for every synthesizer, and to measure how much of a difference it could explain. Only the influence of the machine is removed as far as possible.

### What We Measure

Four outcomes are commonly measured per run, and they answer different questions:

- **Solved.** Whether the synthesizer returned a program that satisfies the examples it was given, within the budget. Summed over trials this gives the number of **solved tasks** (or folds). This is the primary measure for whether one synthesizer is better than another.
- **Held-out correct.** Whether the returned program is also correct on examples it never saw. This measures [[Program Synthesis#Generalization|generalization]], which the solved count alone does not show: a lookup table solves every task and generalizes on none.
- **Time.** The CPU time or wall time of the run. It measures the cost of this implementation on this hardware.
- **Candidates evaluated.** The number of programs the synthesizer evaluated on the examples. It measures the same kind of cost as time, independent of how fast each candidate is evaluated. Its weakness is that it hides the cost per candidate: a synthesizer that evaluates fewer candidates but spends much longer choosing them looks better than it is.

Time always depends on the machine, so it is only comparable between runs under the same conditions ([[#Noise from the Machine]]). Whether the other three depend on it is decided by the budget. Under a budget counted in candidates they do not, and they can be compared across machines and across papers. Under a time limit they do, since a run that just finishes on one machine is cut off on a slightly slower one. The budget also complicates comparing time itself, as the next section shows.

### Time and the Budget

A run that does not solve its task within the budget stops at the budget, so its true time or number of candidates is unknown: we only know that it is larger than the budget. Such a measurement is called **censored**.

Time is still compared in two common ways: only on the tasks that both versions solve, or on all tasks with every unsolved run counted at the budget. Both compare time on a set of tasks that the budget has chosen. The first keeps exactly the tasks that are easy enough for both to finish. The second keeps all tasks, but a task that neither version finishes costs both exactly the budget, so it cannot change the difference, and a task that only one finishes costs the other the budget, however long it would really take. Either way, the budget decides which tasks the time comparison is about.

![[program-synthesis-budget-bias.svg]]

The figure shows two synthesizers on tasks ordered by difficulty. A pays an overhead on easy tasks, for example to analyse the task or to build its guidance, but its runtime grows slowly. B is fast on easy tasks, but its runtime grows quickly, as with plain enumeration. At the budget drawn, B even solves a few more tasks than A (the dots), and B is faster on every task that both solve (the shaded region), so every summary of time says that B is the faster synthesizer. At twice the budget, A solves every task in the figure and B only a few more than before. The runtimes are measured correctly in both cases. What changes is the part of the difficulty axis that the budget lets into the comparison, and the region where A wins starts just beyond the first budget.

The figure simplifies by ordering all tasks on one difficulty axis that both synthesizers share, so each solves exactly the tasks up to its dot, and one solved set contains the other. In general difficulty depends on the synthesizer, and each can solve tasks that the other cannot. The bias does not depend on this simplification: the tasks that both solve within the budget are still the tasks that are cheap for both.

Benchmarks mostly contain small tasks, and budgets are kept small to make comparisons affordable, so this bias usually favours synthesizers that do well on small problems over synthesizers that scale. A time ratio at one budget says which synthesizer is faster on the tasks that fit that budget, and little about harder ones. To compare how synthesizers scale, look at how the number of solved tasks grows with the budget, as described next, or at how runtime grows with the size of the task on a benchmark built for that question ([[#Benchmarks Built for One Question]]).

The choice of budget matters, since a synthesizer that is slow but solves harder tasks can lose at a small budget and win at a large one. You may attempt to determine which budget is reasonable by looking at how the number of solved tasks grows with the budget. Run part of the benchmark once with a generous budget, and record for every solved run the time or the number of candidates it needed. A run that solves its task at time $\tau$ also solves it under every budget above $\tau$, so this one pass gives the number of solved trials at every smaller budget: a curve of solved tasks against the budget, usually with a logarithmic horizontal axis. A budget where the curve has flattened out loses little, and a budget on its steep part makes the result depend strongly on the exact limit. The curve is expensive to compute for a whole benchmark, because every unsolved run continues to the largest budget, and that is why comparisons fix a budget in the first place. A pilot on a sample of the tasks is usually enough to choose it.

### Folds and Held-Out Examples

To measure generalization, some examples of a task are kept away from the synthesizer. The standard method is [[Model Evaluation#Cross Validation Methods|$k$-fold cross validation]], applied per task. The examples of a task are split into $k$ groups. A **fold** gives the synthesizer all examples except one group, and keeps that group as **held-out examples** to check the returned program on. With $k = 5$ every task gives five folds, and every example is held out exactly once.

A few things are specific to synthesis:

- **Tasks with very few examples.** A task with a single example has no fold, so it can only be measured on solved, not on held-out correctness.
- **Folds are part of the trial.** Every version in a comparison must get exactly the same folds, otherwise a difference may come from one version seeing easier examples. The simplest way is to generate the folds once, from a fixed seed, and store them in a table that every version reads.
- **The unit is still the task.** The five folds of one task are not five independent tasks. They share four fifths of their examples and, more importantly, the same target program. This matters for the statistics, as [[#Noise from the Benchmark]] shows.

### Where Tasks Come From

Every benchmark has to get its tasks from somewhere, and where they come from decides what a result on it means. There are roughly four sources:

- **Collected from users.** Tasks that real people needed, such as the spreadsheet transformations behind FlashFill (Gulwani 2011). They are realistic, but there are few of them, the solutions are small, and they often have only a handful of examples, so many are underspecified.
- **Generated from random programs.** Sample a program from a grammar, generate inputs, and run the program to get the outputs. This gives as many tasks as needed, guarantees that a solution exists in the grammar, and gives its size. But a random program is not what a person would ask for, and the generator decides what is easy: a synthesizer that happens to search the way the generator samples looks better than it is.
- **From a contest.** Tasks made to be hard for human programmers or programs within a fixed time, such as the ICFP Programming Contest of 2013.
- **Designed for people.** Puzzles that test general reasoning, such as ARC. They are meant to resist specialised tricks, but they come without a grammar, so a synthesizer first needs someone to write one.

One more property cuts across all four: whether the grammar is part of the task. Some benchmarks give every task its own grammar, often including exactly the constants that the solution needs. Others share one large grammar across all tasks. The first is much easier, and results on the two kinds are not comparable.

## Running a Comparison

### An Algorithm Is a Random Variable

A benchmark result is one sample. It depends on three choices that could have come out differently, and a comparison of two synthesizers has to deal with all three:

1. **The benchmark.** The tasks in a benchmark are one selection out of all tasks we could have chosen. A different selection would give different totals. The folds are a second, smaller selection inside every task.
2. **The seed.** Most modern synthesizers are stochastic: they draw random numbers, for example to choose mutations in genetic programming. A run is a deterministic function of its seed, but a different seed gives a different run.
3. **The machine.** The same computation takes a different amount of time depending on the processor, its clock speed at that moment, the other processes running, and even the memory layout of the program.

The first two change what the synthesizer does. The third changes how long it takes, and with a time limit as the budget also what it solves: a run that finishes just under the limit on one machine is cut off on a slightly slower one. In the notation of [[#Tasks, Suites and Trials]], the outcome of a run is a function $Y(a, t, f, s, m)$, and a comparison of $a$ and $b$ estimates something like

$$
\Delta = \sum_{t, f, s} \big[ Y(b, t, f, s, m) - Y(a, t, f, s, m') \big]
$$

over the tasks, folds and seeds of the benchmark. Each of the three sources is handled in a different way. Noise from the benchmark cannot be removed, since the benchmark is all we have, so it is *measured*: we attach an interval to $\Delta$ that says how much it could change under a different selection of tasks. Noise from the seed is largely *cancelled*, by giving both versions the same seeds. Noise from the machine is *removed* as far as possible by the experimental setup, and the rest is *measured* by running one version twice.

### Noise from the Benchmark

In practice a few hard tasks decide most of the difference between two synthesizers. Easy tasks are solved by both, impossible ones by neither, and only the tasks in between can show a difference. So the size of a difference depends heavily on how many such tasks happen to be in the benchmark. A comparison should therefore come with a statement of how much the difference could change if the benchmark had contained other tasks of the same kind.

The **bootstrap** (Efron 1979) gives this without assumptions about the distribution. We have only one sample, so the sampling distribution of a statistic is unknown, and the bootstrap treats the sample as if it were the population. We draw a new sample of the same size from it, *with replacement*, compute the statistic on that resample, and repeat this many times. The spread of the statistic over the resamples approximates its spread over real samples. The **percentile interval** takes the 2.5th and 97.5th percentiles of the resampled statistics as an approximate 95% confidence interval (see for example Orloff and Bloom, MIT 18.05). If the interval excludes zero, the difference is unlikely to be an accident of which tasks were chosen.

Two details decide whether the interval is honest.

**Pair the comparison.** Both versions run on the same trials, so we compute the difference per trial first, for example $+1$ if only $b$ solved it, $-1$ if only $a$ did, and $0$ if both or neither did. Then we resample these differences. Comparing the two totals as if they came from independent samples would throw away the fact that most trials behave the same in both versions, and give a much wider interval. Paired bootstrap and permutation tests are the recommended choice when the distribution of the measure is unknown and the sample is small (Dror et al. 2018).

**Resample tasks, not trials.** The folds and seeds of one task are not independent: they share a target program, and a task that one version cannot solve tends to fail on all its folds. If we resample individual trials, the bootstrap believes it has many more independent observations than it does, and the interval becomes too narrow. The fix is to resample whole tasks: draw tasks with replacement, and take all trials of every drawn task along. This is called a **cluster bootstrap**, with the task as the cluster.

```python
import random
from collections import defaultdict


def bootstrap_interval(units: list[list[int]], reps: int = 10_000, seed: int = 0) -> tuple[int, int]:
    """95% percentile interval of the summed difference, resampling whole units with replacement."""
    rng = random.Random(seed)
    totals = sorted(
        sum(sum(rng.choice(units)) for _ in units)
        for _ in range(reps)
    )
    return totals[int(0.025 * reps)], totals[int(0.975 * reps) - 1]


def compare(solved_a: dict, solved_b: dict) -> None:
    """solved_x maps a trial (task, repetition, fold) to 1 if version x solved it, else 0."""
    trials = sorted(solved_a.keys() & solved_b.keys())
    by_task = defaultdict(list)
    for trial in trials:
        by_task[trial[0]].append(solved_b[trial] - solved_a[trial])
    per_trial = [[d] for diffs in by_task.values() for d in diffs]
    per_task = list(by_task.values())
    print("difference:", sum(map(sum, per_task)))
    print("resampling trials:", bootstrap_interval(per_trial))
    print("resampling tasks: ", bootstrap_interval(per_task))
```

Take an invented but typical comparison: 100 tasks, each with 3 repetitions of 5-fold cross validation, so 1,500 trials. Both versions solve the same trials on 90 of the tasks. On the other 10, $b$ solves between 3 and 15 more trials than $a$ on eight of them, and $a$ solves 2 or 3 more on two. This prints:

```
difference: 58
resampling trials: (43, 74)
resampling tasks:  (15, 111)
```

Both intervals exclude zero, but the interval over tasks is more than three times as wide. Only 10 of the 100 tasks change at all between the two versions, and the difference of 58 trials comes from those 10, so its uncertainty is that of 10 observations rather than 1,500. Real comparisons often have this shape.

The same reasoning applies to time. A good summary of a speed difference is the ratio of the total CPU time of $b$ to that of $a$, with an interval from resampling tasks. Hoefler and Belli (2015) recommend summarizing the costs and taking the ratio of the summaries, rather than averaging per-trial ratios, and always reporting the absolute values next to a ratio.

The interval only covers tasks *of the same kind* as the benchmark. If a benchmark contains only string tasks, nothing in the interval says how a synthesizer would do on lists. This is a reason to compare on several benchmarks with different output types, and to report every benchmark separately rather than only a total over all of them.

### Noise from the Seed

A stochastic synthesizer is deterministic given its seed. This makes seeds the easiest source of noise to deal with: we control it completely.

The main technique is to make the seed part of the trial, so that both versions get the *same* seed in every trial. In simulation this is called **common random numbers**. The variance of a difference is

$$
\operatorname{Var}(X - Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) - 2\operatorname{Cov}(X, Y)
$$

so any positive covariance between the two measurements makes the difference more precise (Shimkin 2015, and [[Monte Carlo Methods#Variance Reduction]] for the general idea). Running both versions with the same seed makes them experience the same random fluctuations as far as possible, and their outcomes become positively correlated. In machine learning benchmarks, Bouthillier et al. (2021) likewise recommend pairing runs by reusing the seed for both systems.

How far the two runs stay in step depends on how different the versions are. Two versions that draw random numbers in exactly the same order make identical decisions, so their difference has no seed noise at all. A version that changes one decision early on draws its later random numbers for different purposes, and the two runs drift apart: they are then only as correlated as two runs with different seeds (simulation practitioners call this getting "out of sync", see Haas 2020). Pairing never hurts, though, so it is always worth doing. In practice a seed is derived per trial, for example as a hash of the task name, fold and repetition number, and stored in the same table as the folds.

Seed noise can be large. Henderson et al. (2018) ran the same reinforcement learning algorithm with the same hyperparameters ten times, split the runs into two groups of five seeds, and found the two groups significantly different ($p = 0.0016$). No fixed number of seeds is always enough: Colas, Sigaud and Oudeyer (2018) show that the number of runs needed depends on the size of the effect and the variance, and give a procedure to compute it from a pilot study. For benchmarks with many tasks, the tasks themselves already provide much of the repetition: the task-level interval of [[#Noise from the Benchmark]] includes the variation between seeds, since every task's trials use different seeds. One seed per fold is then often enough. For benchmarks with few tasks, more seeds per task are needed.

### Noise from the Machine

Time depends on the machine in many ways, and with a time limit as the budget the other outcomes depend on it as well, through the runs that end close to the limit:

- **Different machines.** Two nodes of the same type in a cluster can differ by a few percent for the same work, as a constant offset that is the same for every run.
- **Different cores.** Even within one machine, cores are not equal: some cores can consistently run at a slightly lower clock speed than others.
- **Load.** Processors lower their clock speed when more cores are busy, and other processes compete for caches and memory bandwidth. The same run can therefore take longer on a fully loaded machine than on an idle one.
- **Memory layout.** Mytkowicz et al. (2009) showed that changing something as innocuous as the size of the UNIX environment, or the order in which object files are linked, can change running time by several percent, enough to turn a measured speedup into a slowdown. They call this **measurement bias**: the setup favours one system over the other for reasons unrelated to the systems.
- **Warm-up.** Just-in-time compiled languages, such as Julia and Java, compile code during the first runs, so the first run in a process is much slower than later ones. Caches and file systems warm up in the same way. Kalibera and Jones (2013) recommend identifying the warm-up once per benchmark and then excluding it consistently.

CPU time is less sensitive to some of these than wall time, since it does not count the time a process waits while others run. It is the better primary measure, as long as the synthesizer runs on one thread.

The general remedy is to turn every uncontrolled factor into either a controlled one or a random one (Kalibera and Jones 2013). Mytkowicz et al. (2009) generate many experimental setups (link orders, environment sizes) and compare distributions over setups, and Hoefler and Belli (2015) also recommend randomizing what cannot be controlled. For a comparison of synthesizers on a cluster, this gives the following setup:

- **One exclusive machine.** Request a whole node, so no other jobs share it. This removes the competition from other users.
- **All versions in one job.** Every version runs on the same node, at the same time, interleaved. A difference between nodes then affects all versions equally. Results from an earlier job are never reused: every version that is compared is rerun.
- **Keep the machine fully loaded.** If all cores are busy from start to end, every run gets the same (lowered) clock speed. A job that is half empty towards its end gives its last runs a faster machine.
- **Rotate the cores.** Move every worker process to another core at a fixed interval (for example every 30 seconds), so no version keeps the faster or slower cores for its whole run.
- **One fresh single-threaded process per unit of work**, with an untimed warm-up run at its start. This isolates runs from each other's memory and compiled code, and removes the warm-up from the measurements.

The choice of what to compare follows from the same reasoning. Time is only compared within one job on one machine. Across machines, or across papers, the comparison uses solved tasks and candidates evaluated. These are free of the machine only when the budget counts candidates. Under a time limit the machine still shifts them, though far less than it shifts time.

### The A/A Comparison

After all this, some machine noise remains, and we need to know how much. The simplest way to measure it is to add a copy of one of the versions to the comparison, under a different label: an **A/A comparison**. The copy runs the same code with the same seeds, so it makes exactly the same decisions on every run that ends before the time limit, and every difference between the two copies is noise from the machine. Under a time limit that includes the solved count: a run that ends close to the limit can be solved by one copy and cut off in the other.

The A/A copy has two uses:

- **A noise floor.** A difference between two different versions, in time or in solved tasks, only counts if it is clearly larger than the difference between the two copies. The A/A difference is larger on a benchmark with few tasks, because a few long runs dominate the total.
- **A check of determinism.** If the two copies do not make identical decisions (the same programs evaluated, the same solution) on the runs that end before the time limit, something in the setup leaks into the algorithm, such as state that carries over between runs. Then the seed is not the only source of randomness, and pairing does not cancel what it should.

The resulting rule for a speed difference is: count it only if its interval over tasks excludes "no change", *and* it is larger than the A/A difference of that benchmark.

### A Protocol

Putting the pieces together, a comparison of synthesizers goes as follows:

1. **Choose the benchmarks.** Preferably several, with different output types, so that a result is not specific to one domain. Say which tasks were used and why, especially when a subset is used.
2. **Fix the trials.** Generate the folds and seeds once, store them, and give every version exactly the same trials.
3. **Run all versions together.** One machine, one job, fully loaded, cores rotated, with an A/A copy of one version.
4. **Check determinism.** The A/A copies must make identical decisions on every run that ends before the time limit.
5. **Report per benchmark.** For every version: solved, held-out correct, and total CPU time. For every pair: the paired difference with an interval from resampling tasks.
6. **Mark only what survives.** A difference counts if its interval excludes zero (or one, for a ratio) and if it is larger than the A/A difference of that benchmark.

A report of such a comparison reads best in this order: first the benchmarks (which ones, why, what they contain), then the machine (how the noise was controlled, and what was left of it), then the algorithms (what changed between the versions), and only then the results. Hoefler and Belli (2015) add two points that are easy to forget: report the absolute values next to every ratio, and report all results, not only the favourable ones.

### Summary

| Source of noise | Changes | How it is handled |
| --- | --- | --- |
| Benchmark (tasks, folds) | what is solved, and the time | measured: paired bootstrap over tasks |
| Seed | what is solved, and the time | cancelled: the same seed per trial for every version |
| Machine | the time, and under a time limit also what is solved | removed by the setup, the rest measured by an A/A copy |

| Measure | Answers | Comparable |
| --- | --- | --- |
| Solved | Does it find a program that fits the examples? | everywhere under a budget in candidates, roughly under a time limit |
| Held-out correct | Is that program right on unseen examples? | as solved |
| CPU time | What does it cost here? | within one job on one machine |
| Candidates evaluated | What does it cost, independent of the machine? | as solved, but hides the cost per candidate |

## The Benchmarks

This part describes the benchmarks that the Julia framework Herb provides (in the package HerbBenchmarks), which are the ones I have used so far. The counts are from Herb's copy of each benchmark, which does not always match the original paper exactly.

### SyGuS Strings

The **Syntax-Guided Synthesis** (SyGuS) competition, which defines the [[Program Synthesis#The Search Space|SyGuS format]], has a programming-by-example track with string tasks. The 108 string tasks introduced in the 2016 competition were taken from the public benchmarks of FlashFill and BlinkFill, and correspond to common data cleaning tasks of spreadsheet users (Alur et al. 2016). A typical task turns `"John Doe"` into `"J Doe"`.

- **Grammar.** Every task has its own grammar: string operations (concatenation, substring, replace, character at, index of, length, conversions between strings and integers, a conditional) plus the constants that the task needs. The grammar has three types, strings, integers and Booleans.
- **Outputs.** Most tasks return a string, but some return an integer or a Boolean.
- **Variants.** Some tasks come in versions with suffixes such as `-long` (100 examples) and `-repeat` (examples repeated), made to test how solvers cope with more or duplicated examples (Alur et al. 2016). Herb's copy of the 2019 track has 209 tasks with between 2 and 400 examples (median 6). Rasing (2026) removes the variants that differ only in their examples, which leaves 124 distinct tasks.
- **Folds.** With 5-fold cross validation, the 124 tasks give 449 folds, since tasks with fewer than five examples give fewer folds.

This is the most widely used benchmark of the ones here, and also the easiest: PHALCON solves 116 of the 124 tasks (Rasing 2026), and Duet solves 204 of the 205 string tasks in its evaluation (with a more general grammar than the competition's), where the remaining task turns out to have no solution (Lee 2021). Because most tasks are solved by every reasonable synthesizer, few tasks separate two versions. In one of my comparisons only 11 of the 124 tasks changed at all between two versions, so the task-level interval of [[#Noise from the Benchmark]] was three times as wide as the trial-level one.

### SyGuS Bit Vectors

The bit-vector track of the same competition comes from the ICFP Programming Contest of 2013. Its 450 original tasks were generated by sampling **$k$-nuggets** from the contest's language, programs of size $k$ for which no smaller equivalent program exists, and composing them into larger programs. Composing minimal programs makes it unlikely that a task can be solved by a much smaller equivalent program. Another 300 tasks were added with the same grammar (Alur et al. 2016).

- **Grammar.** One grammar for every task, over 64-bit vectors: the constants 0 and 1, the input, bitwise not, and, or, xor, addition, shifts left by 1 and right by 1, 4 and 16, and a conditional `if0` that returns its second argument if the first equals 1 and its third otherwise. (Herb names the shifts `smol`, `ehad`, `arba` and `shesh`, Hebrew for left, one, four and six.)
- **Examples.** Herb's copy has 753 tasks, with between 10 and 1,058 examples. Task names such as `PRE_100_10`, `PRE_100_100` and `PRE_100_1000` are the same target with 10, 100 and 1,000 examples. Rasing (2026) keeps the tasks with at most 10 examples, 151 in total.

Bit-vector tasks look small, but they are hard for a different reason than strings: there is no visible structure in a 64-bit number, so it is hard to tell from an output whether a candidate is close.

### DeepCoder

DeepCoder (Balog et al. 2017) introduced a DSL of functional list programs. A program is a sequence of calls, each applied to an input or to an earlier result: first-order functions (head, last, take, drop, access, minimum, maximum, reverse, sort, sum) and higher-order functions (map, filter, count, zipWith, scanl1) with a fixed set of lambdas such as `(*2)` and `(>0)`. Training and test tasks were generated by enumerating programs, pruning those with an obviously shorter equivalent, and generating valid inputs by propagating a range on the output backwards. Each test task has 5 examples.

The DeepCoder test tasks were never released. Neo (Feng et al. 2018) therefore generated 100 tasks with the same method: programs with at least 5 components, and 5 examples each. Herb ships these 100 tasks. Its grammar also carries Neo's specification of every function, in terms of the length, first and last element, minimum and maximum of the lists, which a deductive synthesizer can use for pruning.

DeepCoder tasks differ from the SyGuS ones in two ways: the values are lists of integers, and the solutions use higher-order functions, so the grammar has many more ways to combine a few operations.

### Robots, Pixels and String Transformations

Cropper and Dumančić (2020) introduced three domains to evaluate Brute, a learner that searches with a loss function instead of only checking whether a candidate fits. All three share one style of grammar: a program is a sequence of actions on a **state**, with `IF` and `WHILE` over conditions on the state. They are the only benchmarks here whose solutions need loops.

- **Robots.** A robot and a ball on an $n \times n$ grid. A state holds the positions of the robot and the ball and whether the robot holds the ball. The actions are the four moves, grab and drop, and the conditions test whether the robot is at an edge. Every task has a single example (a start state and an end state), so it is a one-shot task with no held-out examples. Herb has 1,100 tasks, 220 for each grid size 2, 4, 6, 8 and 10.
- **Pixels.** Draw ASCII art: the input is an empty canvas with a cursor, the output is the pixel image of a short text in a 3 by 5 font. Again one example per task. Herb has 501 tasks.
- **String transformations.** Real-world string tasks (such as extracting the month from a date) with a cursor: the actions move the cursor, change case or drop a character, and the conditions test the character under the cursor. The paper used 130 tasks with 10 examples each. Herb has 326 tasks with 8 to 13 examples.

Robots also shows how a measure of progress can mislead. Brute minimised the Manhattan distance between the output state and the target, and Cropper and Dumančić observed that this misleads the search: when the robot first has to fetch the ball, the distance rewards walking straight to the target position, and the search gets stuck around it. A benchmark in which the obvious measure of progress points the wrong way is called **deceptive**, and it is exactly what a synthesizer guided by a distance should be tested on.

### ARC

The **Abstraction and Reasoning Corpus** (Chollet 2019) consists of tasks on coloured grids. A task shows a few demonstration pairs (3.3 on average) of an input grid and an output grid, and asks for the output of one or more test inputs. Grids are between 1 by 1 and 30 by 30 cells, with 10 colours. The original corpus has 400 training tasks and 600 evaluation tasks, of which 400 are public and 200 private. ARC is designed to need only "core knowledge" priors that humans have innately, such as objects, counting and basic geometry. A test-taker gets 3 attempts per test input, and a task counts as solved only if every test output is exactly right.

ARC comes without a grammar. A popular choice is Hodel's ARC-DSL (2023), a functional DSL of 160 primitives, together with a solution program for each of the 400 training tasks. Rasing (2026) uses it as one shared grammar for all ARC tasks, which makes the search space far larger than for any of the other benchmarks.

**ARC-AGI-2** (Chollet et al. 2025) is a successor with the same format. It was made because about half of the original private tasks turned out to be solvable by brute-force program search. Every task was solved by at least two people from the general public in testing, and the semi-private and private evaluation sets have 120 tasks each. Frontier AI systems scored only a few percent at its release.

### How the Benchmarks Differ

| Benchmark | Output | Tasks in Herb | Examples per task | Grammar | Origin | Loops |
| --- | --- | --- | --- | --- | --- | --- |
| SyGuS strings | string, integer, Boolean | 209 (124 distinct) | 2 to 400 | per task, with constants | users (FlashFill) | no |
| SyGuS bit vectors | 64-bit vector | 753 | 10 to 1,058 | shared | contest, generated | no |
| DeepCoder | integer list or integer | 100 | 5 | per task | generated | no (inside functions) |
| Robots | robot state | 1,100 | 1 | shared | generated | yes |
| Pixels | image | 501 | 1 | shared | generated | yes |
| String transformations | string with cursor | 326 | 8 to 13 | shared | users | yes |
| ARC-AGI-1 | grid | 400 + 400 | about 3 demonstrations | none (ARC-DSL) | designed for people | no |

A comparison that wants to show that a synthesizer is general should cover several rows of this table, at least one per output type, so a result is not specific to strings. In my thesis comparisons I use all 124 string tasks, 40 of the bit-vector tasks with at most 10 examples, 20 DeepCoder tasks, 200 robots tasks (the ones whose output differs from the input) and 60 ARC training tasks. Pixels is left out because robots already covers the grid with a cursor. ARC-AGI-2 is left out because the versions I compare solve only 13 to 18 of the 60 ARC-AGI-1 tasks, so a harder ARC would hardly separate them.

### Benchmarks Built for One Question

Existing benchmarks answer the question "how many of these tasks does it solve", but a specific question often needs a benchmark of its own. Two examples from my thesis:

- **Scaling.** The thesis is about how the cost of synthesis grows with the size of the solution, and the existing benchmarks mostly have small solutions. So I generate random target programs of 6 to 40 string operators on 13 synthetic inputs, and keep only targets that cannot be written shorter (in the spirit of the $k$-nuggets above). The cost per extra operator can then be fitted directly. A first version of this generator counted integer subterms such as $((i + 1) + 1) - 1$ as operators, so its targets at a nominal size of 20 had solutions of about 7 operators. Checking the size of the solutions found, not only the nominal size, is what caught this.
- **Deception.** To test whether learned guidance helps exactly where a distance to the target misleads, I generate 184 robots tasks on a 10 by 10 grid that cross the length of the shortest program (12 to 24 moves) with a **detour**: how much a solution must first move away from the target before it can reach it. With robot $r$, ball $b$ and their targets $t_r$ and $t_b$, and $\lvert \cdot \rvert$ the Manhattan distance, the detour is
  $$
  \big( \lvert r - b \rvert + \lvert b - t_b \rvert + \lvert t_b - t_r \rvert \big) - \big( \lvert r - t_r \rvert + \lvert b - t_b \rvert \big)
  $$
  the length of the path that fetches the ball, minus the distance that a measure of progress sees.

The risk of such benchmarks is that the generator builds in the answer. The bias of a generator cannot be measured from inside it, so a result on a built benchmark should always be paired with a result on an existing one.

### Other Benchmarks

Several benchmarks outside Herb are worth knowing, both as candidates to add and to understand what other communities measure.

- **PSB1 and PSB2** (Helmuth and Spector 2015, Helmuth and Kelly 2021) come from the genetic programming community. PSB2 has 25 problems taken from programming challenges, katas and college courses, with many data types (integers, floats, Booleans, characters, strings, vectors) and English descriptions for people. Every problem has a few hand-chosen edge cases and a million random inputs, and the recommended setup trains on 200 examples and tests on 2,000 unseen ones. A run only counts as a success if the program is also perfect on the unseen examples, a much stricter criterion than solving the training examples. The problems were selected to be hard: none that PushGP solved in more than 60% of runs were kept.
- **BUSTLE's tasks** (Odena et al. 2021): 38 handwritten string tasks, some needing conditionals, and the 89 SyGuS string tasks whose inputs and outputs are only strings. Most tasks have 2 to 4 examples, and a task counts as solved when the examples are satisfied.
- **Karel** (Bunel et al. 2018): programs for a robot in a grid world, with loops and conditionals, generated by sampling programs from the DSL. A task has 5 examples as specification and a sixth held out, and the dataset has a million tasks. The authors name the problem that many programs fit five examples "program aliasing".
- **List functions** (Rule et al. 2024): 250 handwritten functions on lists of numbers, with 11 examples each, designed to vary widely in difficulty and tested on about 16 people per function. It is one of the few synthesis benchmarks with a direct human comparison. Its model comparison uses the first 100 functions.
- **LambdaBeam's tasks** (Shi et al. 2023): an extended DeepCoder DSL with lambdas, 100 handwritten and 100 generated tasks, with 3 or 5 examples and 2 held-out test cases to catch false positives.
- **Other SyGuS tracks**: the general track (any logical specification with a grammar), CLIA (the whole theory of linear integer arithmetic with conditionals) and invariant synthesis (Alur et al. 2016). These use full formal specifications instead of examples, so they test a different kind of synthesizer.
- **HumanEval and MBPP** (Chen et al. 2021, Austin et al. 2021): Python problems specified in natural language with unit tests, made for large language models. HumanEval has 164 handwritten problems with on average 7.7 tests each, MBPP has 974 crowd-sourced problems with 3 tests each. A problem counts as solved if any of $k$ sampled programs passes all tests. Since sampling many programs and counting passes is noisy, Chen et al. define the unbiased estimator
  $$
  \text{pass@}k = \mathbb{E}_{\text{problems}} \left[ 1 - \frac{\binom{n - c}{k}}{\binom{n}{k}} \right]
  $$
  where $n \geq k$ programs are sampled per problem and $c$ of them pass. Austin et al. estimate that about 12% of the programs counted as correct on MBPP would fail stricter tests, another face of underspecification.
- **ConceptARC and 1D-ARC** (Moskvichev et al. 2023, Xu et al. 2024): ARC-style tasks organised by concept, 16 concepts with 10 tasks each in ConceptARC, and one-dimensional versions of ARC transformations in 1D-ARC. Both are designed to be easier than ARC, so that differences between systems become visible.

For a synthesizer that aims to be general, the most useful additions are probably PSB2 (many types, loops, and a strict held-out test), String transformations from Herb (the only loop benchmark there with several examples per task), and list functions (a human baseline).

## Further Reading

Benchmarks:

- Alur et al., *SyGuS-Comp 2016: Results and Analysis* (2016), which describes where the SyGuS string and bit-vector tasks come from.
- Balog et al., *DeepCoder: Learning to Write Programs* (2017), and Feng et al., *Program Synthesis using Conflict-Driven Learning* (2018), for the DeepCoder DSL and the 100 tasks that Herb ships.
- Cropper and Dumančić, *Learning Large Logic Programs by Going Beyond Entailment* (2020), which introduces the robots, pixels and string transformation domains.
- Chollet, *On the Measure of Intelligence* (2019), which introduces ARC, and Chollet et al., *ARC-AGI-2: A New Challenge for Frontier AI Reasoning Systems* (2025).
- Hodel, *ARC-DSL* (2023), a DSL with solutions for the ARC training tasks.
- Helmuth and Kelly, *PSB2: The Second Program Synthesis Benchmark Suite* (2021), and Helmuth and Spector, *General Program Synthesis Benchmark Suite* (2015).
- Rasing, *One Task at a Time: Task-Level Adaptation for Inductive Program Synthesis* (MSc thesis, TU Delft, 2026), the PHALCON synthesizer and its benchmark protocol.

Noise and statistics:

- Mytkowicz et al., *Producing Wrong Data Without Doing Anything Obviously Wrong!* (2009), on measurement bias.
- Kalibera and Jones, *Rigorous Benchmarking in Reasonable Time* (2013), on repetition, warm-up and confidence intervals for ratios.
- Hoefler and Belli, *Scientific Benchmarking of Parallel Computing Systems* (2015), twelve rules for reporting performance.
- Efron, *Bootstrap Methods: Another Look at the Jackknife* (1979), and Orloff and Bloom, *Bootstrap Confidence Intervals* (MIT 18.05 lecture notes), for the bootstrap and the percentile interval.
- Dror et al., *The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing* (2018), on paired tests.
- Henderson et al., *Deep Reinforcement Learning that Matters* (2018), and Colas, Sigaud and Oudeyer, *How Many Random Seeds?* (2018), on seeds.
- Bouthillier et al., *Accounting for Variance in Machine Learning Benchmarks* (2021), on sources of variance and pairing.
- Shimkin, *Variance Reduction Methods* (Technion lecture notes, 2015), and Haas, *Efficiency-Improvement Techniques* (UMass lecture slides, 2020), on common random numbers.

TODO: improve readability and structure. The content is complete, but the note could read more smoothly.
