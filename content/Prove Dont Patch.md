---
title: Prove, Don't Patch
description: AI now finds security holes faster than we can fix them. Patching faster is the wrong answer. Proving code correct is the right one.
tags:
  - projects
cssclasses:
  - essay
---

<p class="essay-byline">Robert Mertens, December 2026</p>

AI models can now find security holes in software faster than anyone can fix them. In the first months of Anthropic's [Project Glasswing](https://www.anthropic.com/research/glasswing-initial-update), one model and about fifty partner organisations found more than ten thousand serious vulnerabilities in widely used software. By October 2026, open-source maintainers had [fixed 516 of the 6,157](https://www.softwareimprovementgroup.com/blog/mythos-project-glasswing-security/) that were reported to them. European bank supervisors [responded](https://www.bankingsupervision.europa.eu/press/letterstobanks/shared/pdf/2026/ssm.2026_letter_on_AI_enabled_cybersecurity_threats.en.pdf) by asking banks, first of all, to patch faster.

I think patching faster is the wrong answer. Two things are happening at the same time. Mistakes in software are getting more expensive, because attackers can now find them at machine speed. And writing programs, and proofs about programs, is getting much cheaper, because AI can do most of the work. Put those together and they point at one thing: formal verification. Prove, don't patch.

### The Patch Treadmill

Almost everything we do today to make software correct comes down to looking at examples. Tests check a handful of inputs. Fuzzers try millions of random ones. Code reviewers read the code and imagine what could go wrong. Scanners look for known bad patterns. All of these look at samples of what a program does, and as Dijkstra put it, testing "can be used to show the presence of bugs, but never to show their absence".

The problem is that an attacker can use exactly the same methods. For a long time that was roughly balanced, because finding bugs took skilled people on both sides. AI broke that balance. Finding a bug now mostly costs compute, and there is a lot of compute. Fixing a bug still costs people: someone has to understand the problem, write a fix, test it and release it, and then everyone using the software has to install it.

Defenders can use the same AI to find bugs before attackers do, and they should. But a bug that has been found and not yet fixed is still a bug. So finding scales with compute and fixing scales with people. Asking defenders to patch faster puts them on a treadmill that speeds up with every new model release. That is the patch treadmill, and it is not a race defenders can win by running faster.

### Prevention Has Won Before

There is another way to deal with mistakes, and we already use it all the time: make a whole class of mistakes impossible, at the cost of some rigidity.

Type checking is the familiar example. The compiler refuses programs that might, say, treat a number as a piece of text. You pay for that with annotations and with the occasional correct program that the type checker still rejects. In return, that kind of bug simply does not happen. One [study of public JavaScript projects](https://earlbarr.com/publications/typestudy.pdf) found that adding a type checker would have caught about 15% of their bugs.

Rust's memory safety is the more recent example. Rust's compiler refuses programs that could use memory incorrectly, which is the source of a large share of all security holes. That makes Rust harder to learn and sometimes awkward to write. When Google started writing new Android code in memory-safe languages, memory safety bugs [dropped from 76% of Android's vulnerabilities in 2019 to 24% in 2024](https://security.googleblog.com/2024/09/eliminating-memory-safety-vulnerabilities-Android.html).

The pattern is the same both times. Once a class of mistakes is ruled out by a checker, it does not matter how hard an attacker looks, or how much compute they throw at it. There is nothing to find.

Formal proofs are the next step on the same ladder. You write down precisely what a program must do, which is called the specification, or spec. Then you write a proof that the program meets the spec. A proof checker, a small program whose only job is to check proofs, verifies every step. If it accepts the proof, the program meets the spec for every possible input. Not for a million samples, but for all of them. The class of mistakes ruled out is no longer "type errors" or "memory errors", but "anything that breaks the spec". I wrote about this in more detail in [[Formal Verification]].

### Why We Don't Do This Already

Because it used to be absurdly expensive. The best-known example, the seL4 operating system kernel, is about 10,000 lines of C, and proving it correct took [around 25 person-years](https://trustworthy.systems/projects/OLD/l4.verified/numbers). Very few teams can afford that for very little code, so formal verification stayed limited to aircraft, chips and a few other places where a mistake is a disaster.

That has changed quickly. In 2026, [Anthropic and Theorem used Claude](https://www.anthropic.com/research/formal-verification) to produce machine-checked proofs that 239 entry points in 123 widely used open-source libraries never crash, about 180 million lines of proof in total. Those proofs hold within a modelled machine and operating system, not on every real computer, but the scale is the point: nobody would have attempted that by hand.

### Burden of Proof

Why do AI models fit this so well? Language models produce a lot of output that looks right, and some of it is wrong. On their own, that makes them risky. But they get remarkably good once you pair them with some rigid way of checking their work. Coding agents became useful once they could run the code and the tests and see what failed.

A proof checker is the most rigid checker we have. It does not care how convincing a proof looks. A wrong proof is simply rejected. That means we don't have to trust the model at all. An unreliable generator plus a reliable checker gives reliable results. The trick is to put the burden of proof on the machine: don't ask it for code, ask it for code together with a proof that the checker accepts. I wrote more about this idea in [[Burden of proof]].

Language models are only as good as whatever checks them, and a proof checker is the strongest check there is.

### The Two Curves

This is the whole argument in two sentences. The cost of a mistake is going up, because attackers find mistakes at machine speed. The cost of writing a program, and a proof that it is correct, is going down, because AI does most of that work. Once preventing a mistake is cheaper than living with it, you prevent it. For more and more code, we are past that point.

### What Is Left to Solve

Formal verification does not make everything trivial. It moves the hard work to three places, and those are where I think effort should go.

**The spec.** A proof only shows that the program does what the spec says, so a wrong spec gives you a correctly proven wrong program. But a spec is never harder to write than the program itself. The simplest correct program is already a valid spec: any faster or cleverer version can be proven to behave exactly the same. Usually the spec is much simpler than that. "The output contains the same items as the input, in sorted order" is much easier to read than a fast sorting algorithm. So the human job shifts from reviewing the code to reviewing the spec.

**The checker.** Everything rests on the proof checker, and on the precise descriptions of what the programming language and the processor do. A proof is about those descriptions, not about the real compiler and chip, so they have to match reality. Trust does not disappear. It moves into a few small, carefully studied places, instead of being spread across millions of lines of code. Those places can then be checked independently. Lean proofs can already be rechecked by [separate checkers](https://github.com/ammkrn/nanoda_lib), and work is underway to [prove the checker itself correct](https://arxiv.org/abs/2403.14064).

**The search.** AI makes proofs cheap, but not free. Finding a program together with its proof is a search, and it still costs a lot of compute, sometimes days for a single proof. Making that search faster is an open problem, and it is the part I am most interested in.

> [!note]- But the spec itself still needs tests
> Proofs do not make tests disappear completely. Somewhere a formal spec has to meet the real world, and that boundary can only be checked with tests. Rewriting old software shows the two places where it can sit.
>
> The first is the program boundary. You write a spec for what the old program was supposed to do. You check that spec against the old program, with its existing tests and with fuzzing, so you know it agrees with everything the old program was known to do right. Then the new program is proven against the spec, not against the old code. Everything the old program did right carries over. Every bug that nobody knew about is left behind, without anyone having to find it first, simply because nobody ever wrote it into the spec.
>
> The second is the language boundary. You describe precisely what the old language does, and test that description against the real compiler. Then any program in that language can serve as a spec, and the new program can be proven to behave exactly like the old one, bugs included. That is what you want when the goal is a new platform or more speed, not fewer bugs. Describing a whole language is much harder than describing one program, but you only do it once, and then it works for every program ever written in that language. This has been done for [C](https://compcert.org) and for [Ethereum's virtual machine](https://github.com/runtimeverification/evm-semantics), amongst others.

### Where to Start

This does not mean every program should be proven. For a typical web frontend or a simple database app, the spec would be about as long as the code, and the code more or less is the spec already.

But some code sits where mistakes are expensive: code that reads input from strangers, handles cryptography, decides who is allowed to do what, or moves money. And some code is being rewritten right now anyway, like the decades of COBOL that banks are moving off their mainframes. For that code, the costs have flipped. Patching faster keeps you on the treadmill. A proof takes you off it.

Prove, don't patch.
