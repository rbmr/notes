---
tags:
  - computer-science/program-synthesis
draft: false
---
## Intro

**Program synthesis** is the problem of automatically constructing a program from a description of what it should do. The process of finding such a program is called **synthesis**, and the program that finds it is called a **synthesizer**.

This note builds up the fundamentals in order. First we define what programs are (syntax) and what they mean (semantics). Then we state the synthesis problem precisely, and look at the ways to describe what we want (specifications). Then we solve the problem by searching through programs, and look at some simple optimizations that make this search feasible. Finally we briefly look beyond enumeration, and summarize.

## Programs

### Syntax and Semantics

A programming language has two sides:

- Its **syntax** is the form of programs: which strings count as valid programs, and how these strings are structured.
- Its **semantics** is the meaning of programs: what they compute when they are run.

The two are defined separately. The expressions $x + x$ and $2 \times x$ differ in syntax, but under the usual meaning of $+$ and $\times$ they have the same semantics: both double $x$. Conversely, the same syntax can be given different semantics: `7 / 2` evaluates to $3$ in C and to $3.5$ in Python 3.

We focus on syntax first, and semantics second.

### Formal Languages

- An **alphabet** $\Sigma$ is a finite set of symbols.
- A **string** over $\Sigma$ is a finite sequence of symbols from $\Sigma$. The set of all such strings is denoted $\Sigma^*$.
- A **formal language** is any subset $L \subseteq \Sigma^*$.

Viewed syntactically, a programming language is a formal language: the set of strings the compiler accepts. This set is usually infinite, so we need a finite object that describes it.

### Context-Free Grammars

A **context-free grammar** (**CFG**) is a tuple $G=(N, \Sigma, R, S)$ where:

- $N$ is a finite set of **nonterminals**, which are names for syntactic categories.
- $\Sigma$ is a finite set of **terminals**, disjoint from $N$.
- $R \subseteq N \times (N \cup \Sigma)^*$ is a finite set of **production rules**, written $A \to \beta$.
- $S \in N$ is the **start symbol**.

Let $\alpha, \gamma \in (N \cup \Sigma)^*$ and let $A \to \beta$ be a rule in $R$. Then $\alpha A \gamma$ **yields** $\alpha \beta \gamma$ in one **derivation step**, denoted as $\alpha A \gamma \Rightarrow \alpha \beta \gamma$. Note that applying the rule $A \to \beta$ does not depend on the context $\alpha$ and $\gamma$ around it. This is why the grammar is called context-free. The right-hand side $\beta$ may contain any mix of terminals and nonterminals, including $A$ itself, and it may be the empty string $\varepsilon$.

We say $\alpha$ **derives** $\beta$, written $\alpha \Rightarrow^* \beta$, if $\beta$ can be reached from $\alpha$ in zero or more steps. Formally, $\alpha$ derives $\beta$ if there exist some strings $\alpha_0, \alpha_1, \dots, \alpha_n$ with $n \geq 0$ such that:
$$
\alpha = \alpha_0 \Rightarrow \alpha_1 \Rightarrow \dots \Rightarrow \alpha_n = \beta
$$

Such a sequence of derivation steps is called a **derivation**. A derivation is called a **leftmost derivation** if every step replaces the leftmost nonterminal. The definition of a rightmost derivation follows similarly.

The **language** of a grammar $G$ is the set of all strings of terminals that can be derived from the start symbol: $L(G) = \{ w \in \Sigma^* \mid S \Rightarrow^* w \}$. A language $L \subseteq \Sigma^*$ is a **context-free language** if $L = L(G)$ for some context-free grammar $G$.

> [!note]
> Other classes of grammars and languages exist, such as **regular languages** (described by regular expressions), **context-sensitive languages**, and **Turing-recognizable languages**. This note does not cover them.

### Parse Trees

A **parse tree** of $G$ is a finite rooted tree, with ordered children and a label on every node, such that:

- The root is labelled $S$.
- Every inner node is labelled with a nonterminal $A \in N$. If its children are labelled $X_1, \dots, X_k$ from left to right, with $k \geq 1$, then $A \to X_1 \dots X_k$ is a rule in $R$. A rule $A \to \varepsilon$ gives a single child labelled $\varepsilon$.
- Every leaf is labelled with a terminal in $\Sigma$, or with $\varepsilon$.

The **yield** of a parse tree is the string obtained by concatenating its leaf labels from left to right. A string $w \in \Sigma^*$ is in $L(G)$ exactly when some parse tree has yield $w$. A parse tree records which rules were applied where, but not in which order. Several derivations can therefore share one tree, while each tree corresponds to exactly one leftmost derivation.

A string $w$ is **ambiguous** in $G$ if there are two different parse trees with yield $w$, or equivalently two different leftmost derivations of $w$. A grammar is **ambiguous** if at least one string in $L(G)$ is ambiguous in it.

For example, take the grammar $E \to E + E \mid E \times E \mid x \mid 1$ with start symbol $E$. It is ambiguous, because the string $x + 1 \times x$ has two different leftmost derivations:


| $x + (1 \times x)$           | $(x + 1) \times x$           |
| ---------------------------- | ---------------------------- |
| $E$                          | $E$                          |
| $\Rightarrow E + E$          | $\Rightarrow E \times E$     |
| $\Rightarrow x + E$          | $\Rightarrow E + E \times E$ |
| $\Rightarrow x + E \times E$ | $\Rightarrow x + E \times E$ |
| $\Rightarrow x + 1 \times E$ | $\Rightarrow x + 1 \times E$ |
| $\Rightarrow x + 1 \times x$ | $\Rightarrow x + 1 \times x$ |

The corresponding parse trees have the same yield, but a different shape:

%%
Maintainer note for the parse tree diagram below.

Preferences:
- A tree is most readable if edges exit the bottom of each node and enter the top of the next.
- Every leaf has its own column on one bottom row, so the leaves read left to right as the string.
- The two trees sit side by side, in the same order as the columns of the table above. Each table column and each tree carries the same name, the bracketed expression.
- One exception is fine: Quartz (Mermaid) shows the outer edges of a root node leaving from its sides.

Obsidian and Quartz render this with different layout engines (Pele and Mermaid), so check changes in both.

What we do to make it work:
- A flowchart without subgraphs. In Obsidian, block-beta drew edges into the sides of nodes.
- Longer arrows (--->, ---->) push all leaves down to the bottom row.
- The odd order of node declarations and edges is deliberate. It was found by testing both engines, and reordering lines may shuffle the leaves.
- The names are borderless nodes (t, u) declared first and linked to the roots with invisible edges (~~~). Their declaration is part of that order.
- The second tree has dashed borders. Backgrounds and colours stay the default of each renderer, for consistency.
%%

```mermaid
flowchart TD
    t["$$x + (1 \times x)$$"]
    u["$$(x + 1) \times x$$"]
    b3["$$E$$"]
    b7["$$x$$"]
    a9["$$x$$"]
    a7["$$E$$"]
    a6["$$\times$$"]
    a1["$$E$$"]
    b1["$$E$$"]
    b --> b1
    b ----> b2["$$\times$$"]
    b --> b3
    b1 --> b4["$$E$$"]
    b1 ---> b5["$$+$$"]
    b1 --> b6["$$E$$"]
    b4 --> b7
    b6 --> b8["$$1$$"]
    b3 ---> b9["$$x$$"]
    a --> a1
    a ----> a2["$$+$$"]
    a --> a3["$$E$$"]
    a1 ---> a4["$$x$$"]
    a3 --> a5["$$E$$"]
    a3 ---> a6
    a3 --> a7
    a5 --> a8["$$1$$"]
    a7 --> a9
    t ~~~ a["$$E$$"]
    u ~~~ b["$$E$$"]
    style t fill:none,stroke:none
    style u fill:none,stroke:none
    classDef dashed stroke-dasharray:6 4
    class b,b1,b2,b3,b4,b5,b6,b7,b8,b9 dashed
```

Two grammars are **weakly equivalent** if they generate the same strings, $L(G_1) = L(G_2)$. They are **strongly equivalent** if they also generate the same parse trees, where nonterminals (but not terminals) may be renamed one-to-one. Ambiguity can often be removed by switching to a weakly equivalent grammar. For instance, $E \to E + T \mid T$ with $T \to x \mid 1$ generates the same strings as $E \to E + E \mid x \mid 1$, but it is unambiguous: every sum associates to the left.

### Abstract Syntax Trees

So far, programs were strings. Strings need brackets and precedence rules to show their structure. A synthesizer builds programs itself and never has to read them from text, so it is simpler to represent programs directly as trees.

Let $F$ be a finite set of **function symbols**, each with a fixed number of arguments called its **arity**. Symbols of arity $0$ are constants and variables (the difference between these two only becomes relevant when we consider semantics). An **abstract syntax tree** (**AST**) over $F$ is a finite rooted tree with ordered children, in which every node is labelled with a symbol of $F$, and a node labelled with a symbol of arity $k$ has exactly $k$ children. Symbols of arity $0$ are therefore leaves. We write $f(t_1, \dots, t_k)$ for the AST with root $f$ and subtrees $t_1, \dots, t_k$.

For example, take $F = \{x, 1, \text{add}, \text{mul}\}$, where $\text{add}$ and $\text{mul}$ have arity $2$. This is the AST $\text{add}(x, \text{mul}(1, x))$, which corresponds to the string $x + (1 \times x)$:

%%
Maintainer note for the program tree (AST) diagram below.

Preferences: all children of a node are on the same row, and edges exit the bottom of a node and enter the top of the next. Unlike the parse trees above, leaves are not forced onto one bottom row, so use plain arrows (-->). Quartz showing a root's outer edges leaving from its sides is fine. Check changes in both Obsidian and Quartz.
%%

```mermaid
flowchart TD
    n["$$\text{add}$$"] --> l["$$x$$"]
    n --> m["$$\text{mul}$$"]
    m --> o["$$1$$"]
    m --> r["$$x$$"]
```

The tree contains no nonterminals, brackets or precedence rules. Its shape alone determines the structure.

### Regular Tree Grammars

Function symbols alone allow too much. If $F$ also contains $\text{le}$ ("less than or equal"), then $\text{add}(\text{le}(x, 1), 1)$ is an AST too, even though it adds a truth value to a number. A **regular tree grammar** adds types, which say which symbol may appear where. Formally a regular tree grammar is defined as a tuple $G = (N, F, R, S)$ where:

- $N$ is a finite set of nonterminals, which here act as **types**.
- $F$ is a finite set of function symbols, as above.
- $R$ is a finite set of rules of the form $A \to f(A_1, \dots, A_k)$, with $A, A_1, \dots, A_k \in N$ and $f \in F$ of arity $k$.
- $S \in N$ is the start symbol.

The **terms** of type $A$, written $T_G(A)$, are the smallest sets such that:
$$
(A \to f(A_1, \dots, A_k)) \in R \ \land\ t_1 \in T_G(A_1) \land \dots \land t_k \in T_G(A_k) \implies f(t_1, \dots, t_k) \in T_G(A)
$$
Where:
- $(A \to f(A_1, \dots, A_k)) \in R$ says that the grammar has a rule that builds a term of type $A$ from the function symbol $f$ and $k$ arguments of types $A_1, \dots, A_k$.
- $t_1 \in T_G(A_1) \land \dots \land t_k \in T_G(A_k)$ says that we already have a term of the required type for every argument.
- $f(t_1, \dots, t_k) \in T_G(A)$ is the conclusion: the tree with root $f$ and subtrees $t_1, \dots, t_k$ is a term of type $A$.
- We ask for the smallest sets (one set for each nonterminal) because the implication only says which trees must be included. Larger sets that also contain trees no rule can build may satisfy the implication as well. In the smallest sets, a tree is included only if the rules require it.

For $k = 0$ the premise about subterms is empty, which gives the base case of this recursive definition. A **program** is a term $t \in T_G(S)$, and the **program space** is the whole set $T_G(S)$.

We can also construct these smallest sets in rounds, starting from nothing:

$$
T^{0}(A) = \emptyset, \qquad T^{h+1}(A) = \{ f(t_1, \dots, t_k) \mid (A \to f(A_1, \dots, A_k)) \in R,\ t_i \in T^{h}(A_i) \}
$$

Then $T^h(A)$ contains exactly the programs of type $A$ with height at most $h$, and $T_G(A) = \bigcup_{h} T^h(A)$. In words, every program is built from smaller programs in finitely many steps. This gives us **structural induction**: to prove something about all programs, prove it for $f(t_1, \dots, t_k)$ assuming it holds for $t_1, \dots, t_k$.

The running example of this note is the following grammar, with start symbol $E$ (integer expressions) and a second type $B$ (conditions):

$$
\begin{aligned}
E &\to x \mid y \mid 0 \mid 1 \mid \text{add}(E, E) \mid \text{sub}(E, E) \mid \text{mul}(E, E) \mid \text{ite}(B, E, E) \\
B &\to \text{le}(E, E)
\end{aligned}
$$

Here $\text{ite}$ stands for "if then else". The types rule out nonsense such as $\text{add}(\text{le}(x, 1), 1)$.

### Semantics

So far $\text{add}(x, 1)$ is only a tree. **Semantics** assigns it a meaning, and thereby makes it possible to "run" it.

- For every type $A$ we choose a set of **values** $D_A$. In the example, $D_E = \mathbb{Z}$ and $D_B = \{\top, \bot\}$.
- An **input** $i$ from the input set $I$ assigns a value to every variable. In the example $I = \mathbb{Z}^2$ and $i = (i_x, i_y)$.
- For every function symbol $f$ that is not a variable we choose an **interpretation**, that is, some function $f^{D}: D_{A_1} \times \dots \times D_{A_k} \to D_A$, where $A \to f(A_1, \dots, A_k)$ is the rule for $f$. (We assume each symbol appears in one rule, as in the running example.)

The **evaluation** of a program $t \in T_G(A)$ is a function $[\![ t ]\!] : I \to D_A$, defined by structural induction:

$$
\begin{aligned}
[\![ x ]\!](i) &= i_x \quad \text{for a variable } x \\
[\![ f(t_1, \dots, t_k) ]\!](i) &= f^{D}\big( [\![ t_1 ]\!](i), \dots, [\![ t_k ]\!](i) \big)
\end{aligned}
$$

For instance, with $i = (3, 5)$:

$$
[\![ \text{ite}(\text{le}(x, y), y, x) ]\!](i) = \text{ite}^D(3 \leq 5,\ 5,\ 3) = 5
$$

The second line of the definition of evaluation has an important property called **compositionality**: the meaning of a program depends only on its root symbol and the meanings of its subprograms, not on how those subprograms are written (their syntax). Several optimizations below depend on exactly this.

### Equivalence of Programs

The map $t \mapsto [\![ t ]\!]$ is far from injective. The programs $x$, $\text{add}(x, 0)$ and $\text{mul}(1, x)$ are three different trees denoting the same function. Two programs of the same type are **semantically equivalent**, written $t \equiv t'$, when:

$$
\forall i \in I: \ [\![ t ]\!](i) = [\![ t' ]\!](i)
$$

This is an equivalence relation, so it partitions the program space into classes, one per expressible function. Synthesis searches among trees, but only cares about which class it ends up in.

### When Evaluation Is Harder

In our grammar every program terminates and returns a value. Two extensions break this:

- **Errors**, such as division by zero. We can add an element "undefined" to every value set. Every interpretation must then say what it returns on undefined arguments, and $\text{ite}$ should ignore the branch that is not taken.
- **Loops and recursion**. Evaluation may run forever, so $[\![ t ]\!]$ becomes a partial function (a function that may not be defined for every input).

## Defining Synthesis

### The Synthesis Problem

We now know how to define which programs exist and what they do. What remains is to say which ones we want.

Informally, **program synthesis** is the problem of automatically constructing a program that satisfies a user's intent, expressed as a specification. Variants of the problem differ in two choices: how the intent is expressed, and which programs are allowed.

A **specification** $\varphi$ is a description of the acceptable behaviours. Mathematically it is simply a set of functions $\varphi \subseteq \{ g \mid g : I \to D_S \}$.

The **program synthesis problem** is: given a programming language, that is a set of programs $P$ together with their semantics, and a specification $\varphi$, find a program $t$ such that

$$
t \in P \quad \text{and} \quad [\![ t ]\!] \in \varphi
$$

or report that none exists. The language says how a solution may be written, the specification says what it must do. In this note $P = T_G(S)$ for the running grammar, but the problem itself does not depend on how $P$ is described.

- The **solution set** is $\text{Sol}(P, \varphi) = \{ t \in P \mid [\![ t ]\!] \in \varphi \}$.
- A problem is **realizable** if the solution set is nonempty, and **unrealizable** otherwise. Note that unrealizability depends on both $P$ and $\varphi$.
- **Optimal synthesis** additionally asks for a solution minimizing a cost function, most commonly the size $\lvert t \rvert$.

It helps to compare synthesis with two neighbouring problems. **Evaluation** is given $t$ and $i$, and computes $[\![ t ]\!](i)$. **[[Formal Verification|Verification]]** is given $t$ and $\varphi$, and decides whether $[\![ t ]\!] \in \varphi$. Synthesis is given only $\varphi$, and has to produce $t$.

### What Can Be Solved at All

A yes-or-no question is **decidable** if some algorithm always terminates and answers it correctly for every input (the formal definition uses Turing machines and is not covered here, see [undecidable problem](https://en.wikipedia.org/wiki/Undecidable_problem)). Suppose verification is decidable. Then we can list all programs from small to large and verify each one. If a solution exists, this finds a smallest one in finite time. If none exists and $P$ is infinite, it runs forever. So enumeration is a **semi-decision procedure** for realizability. For many languages and specifications, no algorithm can always answer "unrealizable" correctly.

If verification is itself undecidable, even this fails. This is generally the case for programs with loops or recursion. It can happen even without them: with only integer constants, enough variables, addition and multiplication, the specification "the output is nonzero for every input" cannot be decided, because it would answer whether a polynomial has an integer root (Hilbert's tenth problem).

### Specifications

A specification is a set of functions, but in practice it has to be written down in a finite way. The two most common forms are a logical formula and a list of input-output examples.

### Full Formal Specifications

A **full formal specification** is a logical formula that states, for *every* input, which outputs are acceptable. It is usually given as a relation $\Phi(i, o)$, which induces:

$$
\varphi_\Phi = \{ g \mid \forall i \in I: \Phi(i, g(i)) \}
$$

For the maximum of two numbers:

$$
\Phi((x, y), o) \;:\equiv\; o \geq x \ \land\ o \geq y \ \land\ (o = x \lor o = y)
$$

- "Full" means the formula covers all inputs. It does not mean that only one function satisfies it. Drop the last clause above, and returning $x \cdot x + y \cdot y$ becomes acceptable as well. A specification that admits unintended functions is said to be **underspecified**.
- Not every specification has the form $\varphi_\Phi$. For example, commutativity, $\forall a, b: g(a, b) = g(b, a)$, relates the outputs on two different inputs.
- Checking a candidate means proving $\forall i : \Phi(i, [\![ t ]\!](i))$. A verifier, often an SMT solver, does this by searching for a **counterexample**: an input $i$ with $\neg \Phi(i, [\![ t ]\!](i))$.
- Writing such a formula can be as hard as writing the program. It is useful when stating *what* is much easier than stating *how*, as with sorting.

### Input-Output Examples

An **example-based specification** is a finite list $E = ((i_1, o_1), \dots, (i_n, o_n))$, which induces:

$$
\varphi_E = \{ g \mid \forall j \in \{1, \dots, n\}: g(i_j) = o_j \}
$$

Synthesis from such a specification is called **inductive program synthesis** or **programming by example** (**PBE**). The difference with a full specification is fundamental:

| | Full formal specification | Input-output examples |
| --- | --- | --- |
| Constrains | every input | only the listed inputs |
| Checking a candidate | a proof over all inputs | $n$ evaluations |
| Effort to write | high | low |
| A solution is | correct by definition | consistent with the examples, possibly wrong elsewhere |

Both are instances of the same problem, since both are sets of functions. If the examples are taken from an intended function that satisfies $\Phi$, then that function lies in both $\varphi_\Phi$ and $\varphi_E$. But if $I$ is infinite, $\varphi_E$ contains infinitely many functions, most of which we do not want.

### Generalization

With examples there is an **intended function** $f^* : I \to D_S$ that is never written down. We observe $o_j = f^*(i_j)$ and hope to find $t$ with $[\![ t ]\!] = f^*$ on *all* of $I$. A solution that agrees with $f^*$ on the examples but not elsewhere has failed to **generalize**.

Take $f^* = \max$ and the single example $((1, 2), 2)$. The program $y$ is consistent with it, and it is wrong for $(5, 3)$. Adding more examples does not remove the problem in principle. If $\text{ite}$ and an equality test are available, we can always write a lookup table:

$$
\text{if } i = i_1 \text{ then } o_1 \text{ else if } i = i_2 \text{ then } o_2 \text{ else} \dots \text{ else } 0
$$

This **overfits**: it satisfies every example and has learned nothing. The examples alone cannot prefer one consistent function over another. That preference has to come from somewhere else, and is called the **inductive bias**. It has two parts:

- The **restriction bias**: only functions expressible in the language are considered.
- The **preference bias**: among consistent programs, some are chosen first. Preferring the smallest program is a form of **Occam's razor**.

### Why Preferring Small Programs Works

[[Computational Learning Theory]] makes this precise. Assume inputs are drawn independently from a distribution $D$, and define the **error** of a program as $\text{err}_D(t) = \Pr_{i \sim D}\big[ [\![ t ]\!](i) \neq f^*(i) \big]$. Let $H$ be a finite set of programs. Then:

$$
\Pr\Big[ \exists t \in H \text{ consistent with all } n \text{ examples with } \text{err}_D(t) > \epsilon \Big] \leq \lvert H \rvert \, e^{-\epsilon n}
$$

*Proof.* Fix one $t \in H$ with $\text{err}_D(t) > \epsilon$. It agrees with $f^*$ on a single random input with probability less than $1 - \epsilon$. By independence, it agrees on all $n$ with probability less than $(1-\epsilon)^n$. Using $1 + x \leq e^x$ with $x = -\epsilon$, this is at most $e^{-\epsilon n}$. The union bound over at most $\lvert H \rvert$ such programs gives the result. $\square$

We prefer $e^{-\epsilon n}$ because the exponent is linear in $n$, so taking logarithms gives a simple bound on the number of examples, as shown next.

So with probability at least $1 - \delta$, *every* consistent program in $H$ has error at most $\epsilon$, provided that:

$$
n \geq \frac{1}{\epsilon} \Big( \ln \lvert H \rvert + \ln \frac{1}{\delta} \Big)
$$

Take $H$ to be all programs up to size $s$. Since $\lvert H \rvert$ grows exponentially in $s$, $\ln \lvert H \rvert$ grows linearly in $s$. Short programs need few examples before consistency becomes strong evidence, long programs need many. For example, the running grammar from [[#Regular Tree Grammars]] has about 44 million programs of type $E$ up to size 11. Only the logarithm, $\ln \lvert H \rvert \approx 17.6$, enters the bound, so $\epsilon = 0.01$ and $\delta = 0.05$ require $n \geq 2060$.

Two warnings. The bound is a worst case, and in practice far fewer examples often suffice. It also assumes random examples, while a handful of examples picked by a person is not a random sample. It can be more informative than random (a person picks the edge cases) or less (a person picks similar easy cases).

### Counterexample-Guided Synthesis

The two kinds of specification can be combined. **Counterexample-guided inductive synthesis** (**CEGIS**) solves a full specification $\Phi$ using only example-based synthesis and a verifier:

1. Start with a small set of inputs $Q \subseteq I$.
2. **Synthesize** a program $t$ that satisfies $\Phi$ on the inputs in $Q$. If none exists, the problem is unrealizable.
3. **Verify** $t$ on all of $I$. If it passes, return $t$.
4. Otherwise add the counterexample to $Q$ and go to step 2.

Every counterexample eliminates the current candidate, and every other program that fails on that input. If $I$ is finite the loop must terminate, since no input is added twice. The hope is that it terminates after very few rounds, long before $Q$ is large.

With the maximum function, a synthesizer that returns a smallest consistent program, the starting input $(0, 0)$, and a verifier that tries all inputs in $\{-5, \dots, 5\}^2$:

| Round | Candidate | Counterexample |
| --- | --- | --- |
| 1 | $x$ | $(-5, -4)$ |
| 2 | $y$ | $(-4, -5)$ |
| 3 | $\text{ite}(\text{le}(x, y), y, x)$ | none |

### Deduction and Search

There are two broad ways to solve the synthesis problem. **Deductive synthesis** derives a program from the specification by proving that the specification can be met. **Search** goes through the programs of the language and checks candidates against the specification. This note focuses on search, but first takes a brief look at deduction.

Historically, deduction was tied to full formal specifications, and the alternative was called **inductive synthesis**, after the examples it learns from. The two choices are independent, though: search can also solve full specifications, as CEGIS shows, and deduction can also be applied to examples.

Deductive synthesis starts from a full formal specification $\Phi$, and proves that an acceptable output exists for every input. If the proof is **constructive**, meaning it shows how to obtain the output and not only that one exists, a program can be read off from it. Take the maximum of two numbers, specified by:

$$
\Phi((x, y), o) \;:\equiv\; o \geq x \ \land\ o \geq y \ \land\ (o = x \lor o = y)
$$

The statement to prove is:

$$
\forall x, y \in \mathbb{Z} \ \ \exists o \in \mathbb{Z}: \ \Phi((x, y), o)
$$

We prove it by cases. If $x \leq y$, we choose $o = y$. Then $o \geq x$, $o \geq y$ and $o = y$, so all three clauses hold. Otherwise $y < x$, and the choice $o = x$ satisfies the clauses in the same way. Each case names a concrete output, and the case distinction becomes a conditional, so the proof reads as the program $\text{ite}(\text{le}(x, y), y, x)$.

The extracted program is correct by construction, and no candidate is ever tested. This comes at a price. The specification must be complete and formal, and as noted under [[#Full Formal Specifications]], writing one can be as hard as writing the program. Finding the proof is hard as well: the search moves from programs to proofs, whose number also grows exponentially, and an automated prover is not guaranteed to terminate. For these reasons, the rest of this note takes the search route, which works with any specification that can check a candidate, including input-output examples.

## Searching for Programs

### The Search Space

To search for a solution, we must be able to list the candidates. The grammar of [[#Regular Tree Grammars]] provides exactly that: the rounds $T^0, T^1, \dots$ reach every program in finitely many steps. A grammar therefore has a second role besides defining the language: it describes the **search space**, the set of programs a synthesizer considers.

The search space need not be the whole language. Often a much smaller grammar is used, a **domain-specific language** (**DSL**) with only the operations a task needs, so that the search stays small. When such a grammar is given as part of the problem, together with the specification, the synthesis is called **syntax-guided**. A well-known standard form is **syntax-guided synthesis** (**SyGuS**), where the specification is a logical formula in a fixed background theory and the grammar is context-free.

Grammars can also be compared by what their programs compute. Two grammars have the same **expressive power** if their programs denote the same set of functions. Even then they can differ enormously in how many programs they contain per function, and therefore in how hard they are to search. This makes the choice of grammar an important design decision.

A set of ASTs is a **regular tree language** if it equals $T_G(S)$ for some regular tree grammar $G$. Every search space described by a grammar is therefore a regular tree language. Regular tree languages are closed under intersection, union and complement, and it is decidable whether one is empty. So if a restriction on programs is itself a regular tree language, the restricted search space is again generated by some regular tree grammar.

Some rules of actual programming languages, such as "every variable is declared before it is used", cannot be expressed by a context-free grammar or a regular tree grammar. They are either checked afterwards, or encoded in the types when that is possible.

### Counting Programs

The **size** $\lvert t \rvert$ of a program is its number of nodes:

$$
\lvert f(t_1, \dots, t_k) \rvert = 1 + \sum_{i=1}^{k} \lvert t_i \rvert
$$

Let $c_A(s)$ be the number of programs of type $A$ and size $s$. A program of size $s$ consists of a root rule, plus subprograms whose sizes add up to $s - 1$. For an unambiguous set of rules (no two rules produce the same tree):

$$
c_A(s) = \sum_{A \to f(A_1, \dots, A_k)} \ \sum_{s_1 + \dots + s_k = s - 1} \ \prod_{i=1}^{k} c_{A_i}(s_i)
$$

As an example we will derive the closed form of $c_{E}(s)$ for the small grammar $E \to x \mid 1 \mid \text{add}(E,E) \mid \text{mul}(E,E)$. We divide this into three steps:
1. Any tree with that grammar has a size $2m+1$ for some non-negative integer $m$, where the tree has $m$ binary nodes and $m+1$ leaves. 
2. Next we determine the number of possible tree shapes. Let $C_m$ be the number of shapes with $m$ binary nodes. A single leaf is the only shape with $m = 0$. Otherwise the root is a binary node, and the other $m - 1$ binary nodes are split between its two subtrees. If the left subtree gets $k$ of them, the right subtree gets $m - 1 - k$. Summing over all $k$ gives:
	$$
	C_0 = 1, \qquad C_m = \sum_{k=0}^{m-1} C_k \, C_{m-1-k} \quad \text{for } m \geq 1
	$$
	These are the [[Combinatorics|combinatorial]] **Catalan numbers**, which are known to have the closed form:
	$$
	C_m = \frac{1}{m+1}\binom{2m}{m}
	$$
3. It remains to label a shape. Each of the $m$ binary nodes is either $\text{add}$ or $\text{mul}$, and each of the $m+1$ leaves is either $x$ or $1$. Therefore:
	$$
	c_E(2m+1) = C_m \cdot 2^m \cdot 2^{m+1} = \frac{2^{2m+1}}{m+1}\binom{2m}{m}
	$$
Since $C_m$ grows roughly like $4^m$, the count grows roughly like $16^m$. This exponential growth is the central obstacle in program synthesis.

### A Brute Force Synthesizer

The definitions translate almost line by line into Python (my comfort language). The grammar is data, and each function symbol carries its interpretation. A program is a `Program`, a function symbol together with a tuple of subtrees. For example, `Program("add", (Program("x"), Program("1")))` is the AST $\text{add}(x, 1)$, and printing it shows `add(x, 1)`.

```python
from __future__ import annotations

from itertools import product
from typing import Callable, NamedTuple


class Symbol(NamedTuple):
    """A function symbol f with argument types A1, ..., Ak and its meaning."""
    name: str                   # f
    arg_types: tuple[str, ...]  # A1, ..., Ak
    meaning: Callable | None    # the interpretation of f, None for a variable


# For each nonterminal A, the symbols f with a rule A -> f(A1, ..., Ak).
GRAMMAR: dict[str, list[Symbol]] = {
    "E": [
        Symbol("x", (), None),
        Symbol("y", (), None),
        Symbol("0", (), lambda: 0),
        Symbol("1", (), lambda: 1),
        Symbol("add", ("E", "E"), lambda a, b: a + b),
        Symbol("sub", ("E", "E"), lambda a, b: a - b),
        Symbol("mul", ("E", "E"), lambda a, b: a * b),
        Symbol("ite", ("B", "E", "E"), lambda c, a, b: a if c else b),
    ],
    "B": [
        Symbol("le", ("E", "E"), lambda a, b: a <= b),
    ],
}
MEANING = {symbol.name: symbol.meaning for symbols in GRAMMAR.values() for symbol in symbols}


class Program(NamedTuple):
    """An AST: a function symbol and its subtrees."""
    name: str
    children: tuple[Program, ...] = ()

    def __str__(self) -> str:
        if not self.children:
            return self.name
        return f"{self.name}({', '.join(map(str, self.children))})"
```

Evaluation is the structural recursion from before, with the input $i$ stored as a dictionary `i`:

```python
Input = dict[str, int]  # an input i: a value for every variable


def evaluate(program: Program, i: Input) -> int | bool:
    if program.name in i:  # a variable
        return i[program.name]
    args = (evaluate(child, i) for child in program.children)
    return MEANING[program.name](*args)
```

A specification by examples is a list of `Example`s, each an input with its desired output, and checking a candidate is $n$ evaluations:

```python
class Example(NamedTuple):
    input: Input  # the input
    output: int   # the desired output


def examples_of(f: Callable[[int, int], int], inputs: list[tuple[int, int]]) -> list[Example]:
    return [Example({"x": x, "y": y}, f(x, y)) for x, y in inputs]


def satisfies(program: Program, examples: list[Example]) -> bool:
    return all(evaluate(program, ex.input) == ex.output for ex in examples)
```

To enumerate all programs of a given size we follow the counting formula: pick a root rule, divide the remaining size over the children, and combine every choice of subprograms.

```python
from collections.abc import Iterator


def splits(total: int, k: int) -> Iterator[tuple[int, ...]]:
    """All ways to write total as an ordered sum of k positive integers."""
    if k == 0:
        if total == 0:
            yield ()
        return
    for first in range(1, total - k + 2):
        for rest in splits(total - first, k - 1):
            yield (first, *rest)


def programs(nonterminal: str, size: int) -> Iterator[Program]:
    """All programs derivable from `nonterminal` with exactly `size` nodes."""
    for symbol in GRAMMAR[nonterminal]:
        for sizes in splits(size - 1, len(symbol.arg_types)):
            options = [list(programs(t, s)) for t, s in zip(symbol.arg_types, sizes)]
            for children in product(*options):
                yield Program(symbol.name, children)


def brute_force(examples: list[Example], max_size: int = 10) -> tuple[Program | None, int]:
    tried = 0
    for size in range(1, max_size + 1):
        for program in programs("E", size):
            tried += 1
            if satisfies(program, examples):
                return program, tried
    return None, tried
```

Running it on the maximum function:

```python
examples = examples_of(max, [(1, 2), (5, 3), (-4, -7), (2, 7)])
program, tried = brute_force(examples)
print(program, tried)
# ite(le(x, y), y, x) 1225
```

This synthesizer has two guarantees:

- It is **sound**: whatever it returns satisfies the specification, because it checked.
- It is **complete** and optimal in size, up to `max_size`: if a solution of that size or smaller exists, it returns a smallest one.

It is also hopelessly slow for larger programs. Add a third variable $z$, and the natural program for the maximum of three numbers already has 16 nodes. As [[#Counting Programs]] showed, the number of candidates grows exponentially with the size, and even with two variables our grammar has tens of millions of programs of size at most 11.

### Search Strategies

Brute force is **enumerative search**. The program space can be walked through in two opposite directions: bottom-up, from the leaves towards the root, and top-down, from the root towards the leaves. In the language of [[Graph Search]], they differ in what the nodes of the search are.

### Bottom-Up Search

Brute force builds every program of a given size from scratch, so it rebuilds and re-evaluates the same subprograms over and over. Bottom-up search stores what it has built instead. It follows the construction in rounds $T^0, T^1, T^2, \dots$ from [[#Regular Tree Grammars]]: it keeps a **bank** of complete programs, and builds new programs by combining programs already in the bank. Doing this by size rather than height gives smaller steps:

1. Put all programs of size 1 (variables and constants) in the bank.
2. For $s = 2, 3, \dots$ apply every rule to every combination of banked programs with total size $s - 1$.
3. Check each new program, and add it to the bank.

Every candidate is complete, so it can be run immediately. Its outputs can be stored with it, and a parent program can then compute its own outputs from the stored outputs of its children without evaluating them again. This is compositionality at work.

```python
Outputs = tuple[int | bool, ...]  # one output per example


class Entry(NamedTuple):
    program: Program
    outputs: Outputs


def bottom_up(examples: list[Example], max_size: int = 10) -> tuple[Program | None, int]:
    inputs = [ex.input for ex in examples]
    target = tuple(ex.output for ex in examples)
    bank: dict[tuple[str, int], list[Entry]] = {}  # (nonterminal, size) -> entries
    built = 0

    for size in range(1, max_size + 1):
        for nonterminal, symbols in GRAMMAR.items():
            level = bank[nonterminal, size] = []
            for symbol in symbols:
                for sizes in splits(size - 1, len(symbol.arg_types)):
                    options = [bank[t, s] for t, s in zip(symbol.arg_types, sizes)]
                    for children in product(*options):
                        built += 1
                        program = Program(symbol.name, tuple(entry.program for entry in children))
                        if children:  # reuse the cached outputs of the children
                            outputs = tuple(map(symbol.meaning, *(entry.outputs for entry in children)))
                        else:
                            outputs = tuple(evaluate(program, i) for i in inputs)
                        level.append(Entry(program, outputs))
                        if nonterminal == "E" and outputs == target:
                            return program, built
    return None, built
```

Its weakness is that a subprogram is built without knowing where it will be used, and that the whole bank has to be kept in memory.

### Top-Down Search

Top-down search works the other way round. It follows the derivation direction of the grammar, from the start symbol towards complete programs.

- A **hole** $\square_A$ is a placeholder for a not yet chosen program of type $A$.
- A **partial program** $p$ is a term that may contain holes.
- **Expanding** a partial program picks one of its holes $\square_A$, and creates one new partial program for each rule $A \to f(A_1, \dots, A_k)$, in which that hole is replaced by $f(\square_{A_1}, \dots, \square_{A_k})$. These new partial programs are its **children**.
- The set of **completions** $\mathcal{C}(p)$ contains all complete programs obtained by filling every hole of $p$.

Repeated expansion, starting from the single hole $\square_S$, builds a **search tree**. Its nodes are partial programs, and its leaves are complete programs, which can be checked against the specification.

For example, take the running grammar, and always expand the leftmost hole. The root $\square_E$ has eight children, one for each rule for $E$. Three of them are $x$, $\text{add}(\square_E, \square_E)$ and $\text{ite}(\square_B, \square_E, \square_E)$. The first is already a complete program. Expanding $\text{add}(\square_E, \square_E)$ fills its left hole, which again gives eight children, such as $\text{add}(x, \square_E)$ and $\text{add}(\text{mul}(\square_E, \square_E), \square_E)$. Expanding $\text{add}(x, \square_E)$ fills the remaining hole, and one of its children is the complete program $\text{add}(x, 1)$. The figure shows only this part of the search tree, with $\cdots$ in place of the children that are left out:

%%
Maintainer note for the search tree diagram below: same preferences as the AST diagram (children of a node on one row, in rule order, edges from the bottom of a node to the top of the next). Labels use $$...$$ math, which both Obsidian (Pele) and Quartz (Mermaid) render. The dots nodes are borderless. Check changes in both.
%%

```mermaid
flowchart TD
    A["$$\square_E$$"] --> B["$$x$$"]
    A --> D1["$$\cdots$$"]
    A --> C["$$\text{add}(\square_E, \square_E)$$"]
    A --> D2["$$\cdots$$"]
    A --> D["$$\text{ite}(\square_B, \square_E, \square_E)$$"]
    C --> F["$$\text{add}(x, \square_E)$$"]
    C --> D3["$$\cdots$$"]
    C --> G["$$\text{add}(\text{mul}(\square_E, \square_E), \square_E)$$"]
    C --> D4["$$\cdots$$"]
    F --> D5["$$\cdots$$"]
    F --> H["$$\text{add}(x, 1)$$"]
    F --> D6["$$\cdots$$"]
    style D1 fill:none,stroke:none
    style D2 fill:none,stroke:none
    style D3 fill:none,stroke:none
    style D4 fill:none,stroke:none
    style D5 fill:none,stroke:none
    style D6 fill:none,stroke:none
```

At every step, a top-down synthesizer makes three choices:

1. **Which partial program to expand.** The partial programs that have been created but not yet expanded form the **frontier**, and choosing from it is the search strategy. **Depth-first search** expands the most recently created one. It uses little memory, but needs a size or height limit to avoid descending forever. **Breadth-first search** expands the oldest one, and so visits partial programs with fewer chosen rules first. **Best-first search** keeps the frontier in a priority queue, and always expands the most promising partial program.
2. **Which hole to fill.** The example always takes the leftmost hole. Any fixed rule works, as long as it depends only on the partial program: every complete program is then reached along exactly one path. Trying every hole instead would create the same program several times, once for every order in which its holes can be filled.
3. **What to fill the hole with.** Expansion creates one child for every applicable rule, so no option is lost. What can still vary is the order in which the children are explored, and whether some of them are discarded early. The optimizations later in this note use this freedom.

With a fixed choice of hole, the children of $p$ split $\mathcal{C}(p)$ into disjoint parts. Discarding a partial program therefore discards exactly its completions, and nothing else. That is the strength of top-down search.

The code below uses best-first search with the leftmost hole. Using the node count (holes included) as the priority yields programs from small to large, because a completion is never smaller than its partial program:

```python
import heapq
from itertools import count


class Hole(NamedTuple):
    """A placeholder for a not yet chosen program of type `nonterminal`."""
    nonterminal: str


Partial = Program | Hole  # a program in which some subtrees may be holes
Path = tuple[int, ...]    # child indices leading from the root to a subtree


def leftmost_hole(program: Partial) -> Path | None:
    """Path to the leftmost hole, or None if the program is complete."""
    if isinstance(program, Hole):
        return ()
    for i, child in enumerate(program.children):
        path = leftmost_hole(child)
        if path is not None:
            return (i, *path)
    return None


def subtree(program: Partial, path: Path) -> Partial:
    for i in path:
        program = program.children[i]
    return program


def replace(program: Partial, path: Path, new: Partial) -> Partial:
    if not path:
        return new
    children = list(program.children)
    children[path[0]] = replace(children[path[0]], path[1:], new)
    return Program(program.name, tuple(children))


def top_down(examples: list[Example], max_size: int = 10) -> tuple[Program | None, int, int]:
    tie = count()  # breaks ties between equal priorities
    frontier: list[tuple[int, int, Partial]] = [(1, next(tie), Hole("E"))]
    expanded = checked = 0
    while frontier:
        size, _, partial = heapq.heappop(frontier)
        path = leftmost_hole(partial)
        if path is None:  # a complete program
            checked += 1
            if satisfies(partial, examples):
                return partial, expanded, checked
            continue
        expanded += 1
        hole = subtree(partial, path)
        for symbol in GRAMMAR[hole.nonterminal]:
            new_size = size + len(symbol.arg_types)
            if new_size <= max_size:
                node = Program(symbol.name, tuple(Hole(t) for t in symbol.arg_types))
                child = replace(partial, path, node)
                heapq.heappush(frontier, (new_size, next(tie), child))
    return None, expanded, checked
```

Its weakness is the mirror image of bottom-up search: a partial program usually cannot be evaluated, so it is hard to tell whether it is promising.

### Comparison

| | Bottom-up | Top-down |
| --- | --- | --- |
| Search states | complete programs | partial programs |
| Builds from | the leaves towards the root | the root towards the leaves |
| Knows the surrounding context | no | yes |
| Can run what it has built | always | only once complete |
| Natural pruning | merge programs that behave the same | reject a partial program that cannot succeed |

## Making Search Fast

The running time of an enumerative synthesizer is roughly:

$$
\text{runtime} \approx (\text{number of candidates}) \times (\text{cost per candidate})
$$

The first factor is exponential in the program size, so most effort goes there. A pruning technique removes a set of programs $P$ from the search. It is **safe** if, whenever a solution exists, at least one smallest solution remains outside $P$. Safe pruning keeps both completeness and optimality.

The next sections show four pruning techniques. As a rough overview, they differ in what they look at, and in which kind of search they fit most naturally:

| | By shape (syntax, any specification) | By meaning (uses the examples) |
| --- | --- | --- |
| **Bottom-up** | checking syntactic constraints | observational equivalence |
| **Top-down** | constraint propagation | abstract interpretation |

This division is not strict. For example, syntactic constraints can also be built into the grammar, which works for both kinds of search, and abstractions can be used bottom-up as well. After pruning come three techniques that speed up the search in other ways: divide and conquer, search guidance and cheaper evaluation.

### Observational Equivalence

Semantic equivalence $t \equiv t'$ is expensive or impossible to decide. But an example-based synthesizer never observes a program outside the example inputs. Two programs of the same type are **observationally equivalent** with respect to $E$, written $t \equiv_E t'$, when:

$$
\forall j \in \{1, \dots, n\}: [\![ t ]\!](i_j) = [\![ t' ]\!](i_j)
$$

This is cheap to decide: compare the two **output vectors**. For the four inputs $(1, 2)$, $(5, 3)$, $(-4, -7)$ and $(2, 7)$ from [[#A Brute Force Synthesizer]], $\text{mul}(x, 1)$ and $x$ share the vector $(1, 5, -4, 2)$. The idea is to keep only the first program found for each output vector. It rests on two facts.

**Lemma (congruence).** If $t_m \equiv_E t'_m$ for all $m$, then $f(t_1, \dots, t_k) \equiv_E f(t'_1, \dots, t'_k)$.

*Proof.* By compositionality, for every example input $i_j$:

$$
[\![ f(t_1, \dots, t_k) ]\!](i_j) = f^D([\![ t_1 ]\!](i_j), \dots) = f^D([\![ t'_1 ]\!](i_j), \dots) = [\![ f(t'_1, \dots, t'_k) ]\!](i_j) \qquad \square
$$

**Theorem.** For every program $t \in T_G(A)$, bottom-up search with this pruning, run up to size $\lvert t \rvert$ without stopping early, keeps some $r \in T_G(A)$ with $r \equiv_E t$ and $\lvert r \rvert \leq \lvert t \rvert$.

*Proof.* By structural induction on $t = f(t_1, \dots, t_k)$. By the induction hypothesis the bank contains $r_m \equiv_E t_m$ with $\lvert r_m \rvert \leq \lvert t_m \rvert$. So the search builds $t' = f(r_1, \dots, r_k)$, which has size at most $\lvert t \rvert$, and $t' \equiv_E t$ by the lemma. Either $t'$ is kept, or an earlier and therefore no larger program with the same outputs already was. $\square$

Applied to a smallest solution $t$, the representative $r$ satisfies the same examples and is no larger. The pruning is therefore safe.

In `bottom_up`, the pruning takes one check before a new program enters the bank. A set `seen` remembers which output vectors, per type, the bank already holds:

```python
# Before the loops:
seen: set[tuple[str, Outputs]] = set()  # (type, output vector) pairs in the bank

# In the innermost loop, before a new program enters the bank:
if (nonterminal, outputs) in seen:
    continue  # an observationally equivalent program is already banked
seen.add((nonterminal, outputs))
level.append(Entry(program, outputs))
```

The effect on our grammar, with the same four inputs and a target that is never reached:

| Maximum size | All programs ($E$ and $B$) | Built and evaluated | Kept in the bank |
| ------------ | -------------------------- | ------------------- | ---------------- |
| 1            | 4                          | 4                   | 4                |
| 3            | 68                         | 68                  | 29               |
| 5            | 1,604                      | 644                 | 111              |
| 7            | 47,940                     | 4,516               | 540              |
| 9            | 1,616,708                  | 30,292              | 3,343            |
| 11           | 58,624,836                 | 214,172             | 21,931           |

Both right-hand columns come from the pruned search. A program has to be built and evaluated before the search knows whether its output vector is new, so every candidate costs an evaluation, even the duplicates that are thrown away. Only programs with a new output vector stay in the bank. 

The growth is still exponential, but with a much smaller base. Some limits of the technique:

- Equivalence must be tracked **per type**, because a program may only be replaced by one that the grammar allows in the same place.
- It needs every subprogram to have an output vector on the examples. A subprogram that uses a local variable, such as the body of a `lambda`, has none until the surrounding program binds that variable, so bottom-up search cannot compare it with others. Li et al. (2024) treat this problem.
- It depends on $E$. When CEGIS adds a counterexample, programs that were equivalent may no longer be, so the bank has to be rebuilt or repaired.

Observational equivalence also gives a way to prove that no solution exists. Suppose the bank reaches a point where no rule, applied to the vectors already in the bank, produces a new one. Then none ever will, and if the target output vector is not in the bank, no program of any size satisfies the examples: the problem is **unrealizable**. Whether that point ever comes depends on the grammar. In ours, $\text{add}$ and $1$ keep producing new integers, so it never does.

### Syntactic Constraints

Some programs can be rejected by looking only at their shape, before running anything. Such **syntactic constraints** serve two purposes (Hinnerichs, Swinkels et al. 2025). The first is to remove programs that are equivalent to another program the search will find anyway. This holds for every specification, and comes in two kinds:

- **Redundant programs** are equivalent to a smaller program. $\text{add}(a, 0)$, $\text{mul}(a, 1)$ and $\text{sub}(a, 0)$ equal $a$. Both $\text{mul}(a, 0)$ and $\text{sub}(a, a)$ equal $0$, and $\text{ite}(c, a, a)$ equals $a$.
- **Symmetric programs** are equivalent programs of the same size, such as $\text{add}(a, b)$ and $\text{add}(b, a)$. Keeping only one representative of each such set is called **symmetry breaking**.

The second purpose is a **language bias**: removing programs that are valid, and may even behave differently from every other program, but are unlikely to be wanted. A program that does not contain $x$ ignores that input, so requiring $x$ removes many useless candidates. After adding new operators to a grammar, one can require every candidate to use at least one of them, so the programs of the old grammar are not enumerated again. Such constraints are a bet, similar to preferring small programs.

The rest of this section is about the first purpose (redundant and symmetric programs) only. When is it safe to use many such rules together? Not automatically: one rule could remove $t$ in favour of $t'$ while another removes $t'$ in favour of $t$. We prevent this with a fixed **total order** $\prec$ on programs: compare sizes first, then root symbols, then the children from left to right. This order has two properties. Every nonempty set of programs has a smallest element, and replacing a subprogram by a smaller one makes the whole program smaller.

**Theorem.** Suppose each constraint only forbids programs containing a subprogram $u$ for which some $u' \prec u$ of the same type has $u' \equiv u$. Then the $\prec$-smallest program of every equivalence class satisfies all constraints.

*Proof.* Let $m$ be the smallest program of its class, and suppose a constraint forbids it. Then $m$ contains such a $u$. Replacing $u$ by $u'$ gives an equivalent program (by compositionality) that is smaller than $m$. Contradiction. $\square$

By the theorem, a subprogram can safely be forbidden if the grammar contains a smaller program of the same type with the same meaning. All the redundancy and symmetry rules above have this form, so they are safe together. An equivalence alone is not enough, though. Take for example $\text{le}(a, a)$: it is always true, but no smaller program of type $B$ means "true", so the theorem does not cover forbidding it.

The next three sections show how a search enforces these constraints: in the grammar, in bottom-up search, and in top-down search.

### Constraints in the Grammar

A constraint can be built into the grammar when the programs it allows form a regular tree language $C$. The restricted search space is then $T_G(S) \cap C$, which by closure under intersection (see [[#The Search Space]]) is again generated by a regular tree grammar, so the search can use it without any checks. For example, "the program contains $x$" is regular: split $E$ into a type for programs that contain $x$ and a type for programs that do not. Forbidding a fixed pattern such as $\text{mul}(1, a)$ is regular as well, being the complement of "contains the pattern", and several regular constraints together form their intersection. The left-associative rule $E \to E + T$ from [[#Parse Trees]] is another instance, which allows only one way to group a sum. The price is a larger grammar: the construction pairs every nonterminal with what the constraint needs to remember, such as whether $x$ has occurred yet, so the sizes multiply. Since emptiness is decidable, one can also check in advance whether the constraints leave any program at all.

Constraints that compare two subtrees are different. Forbidding $\text{ite}(c, a, a)$ requires checking that two arbitrarily large subtrees are equal, and the commutativity rule compares two arbitrary subtrees in the order $\prec$. In general no finite set of nonterminals can keep track of this, so such constraints are not regular and have to be checked during the search.

### Constraints in Bottom-Up Search

In bottom-up search, the code implements the redundancy and symmetry rules from [[#Syntactic Constraints]] as follows:

```python
def order(program: Program) -> tuple:
    """A total order on programs: by size, then by name, then by children."""
    keys = [order(child) for child in program.children]
    return (1 + sum(key[0] for key in keys), program.name, keys)


ZERO, ONE = Program("0"), Program("1")


def allowed(name: str, children: list[Program]) -> bool:
    if name in ("add", "mul") and order(children[0]) > order(children[1]):
        return False  # commutativity
    if name == "add" and ZERO in children:
        return False  # a + 0 = a
    if name == "mul" and (ZERO in children or ONE in children):
        return False  # a * 0 = 0 and a * 1 = a
    if name == "sub" and (children[1] == ZERO or children[0] == children[1]):
        return False  # a - 0 = a and a - a = 0
    if name == "ite" and children[1] == children[2]:
        return False  # both branches equal
    return True
```

In `bottom_up`, the constraints are checked before a new program is even built:

```python
# In the innermost loop, before a new program is built:
subprograms = [entry.program for entry in children]
if not allowed(symbol.name, subprograms):
    continue
```

The complete bottom-up synthesizer with both optimizations, each of which can be switched off, is:

> [!example]- Bottom-up search with both optimizations
> ```python
> Outputs = tuple[int | bool, ...]  # one output per example
>
>
> class Entry(NamedTuple):
>     program: Program
>     outputs: Outputs
>
>
> def bottom_up(
>     examples: list[Example],
>     max_size: int = 10,
>     prune: bool = True,
>     allowed: Callable[[str, list[Program]], bool] = lambda name, children: True,
> ) -> tuple[Program | None, int, int]:
>     inputs = [ex.input for ex in examples]
>     target = tuple(ex.output for ex in examples)
>     bank: dict[tuple[str, int], list[Entry]] = {}  # (nonterminal, size) -> entries
>     seen: set[tuple[str, Outputs]] = set()          # behaviours already in the bank
>     built = 0
>
>     for size in range(1, max_size + 1):
>         for nonterminal, symbols in GRAMMAR.items():
>             level = bank[nonterminal, size] = []
>             for symbol in symbols:
>                 for sizes in splits(size - 1, len(symbol.arg_types)):
>                     options = [bank[t, s] for t, s in zip(symbol.arg_types, sizes)]
>                     for children in product(*options):
>                         subprograms = [entry.program for entry in children]
>                         if not allowed(symbol.name, subprograms):
>                             continue
>                         built += 1
>                         program = Program(symbol.name, tuple(subprograms))
>                         if children:  # reuse the cached outputs of the children
>                             outputs = tuple(map(symbol.meaning, *(entry.outputs for entry in children)))
>                         else:
>                             outputs = tuple(evaluate(program, i) for i in inputs)
>                         if prune:
>                             if (nonterminal, outputs) in seen:
>                                 continue
>                             seen.add((nonterminal, outputs))
>                         level.append(Entry(program, outputs))
>                         if nonterminal == "E" and outputs == target:
>                             kept = sum(map(len, bank.values()))
>                             return program, built, kept
>     return None, built, sum(map(len, bank.values()))
> ```

The constraints can also be combined with observational equivalence, even though the bank may hold a representative that is not the $\prec$-smallest one. The identities only replace a program by a variable, a constant or one of its own subprograms, which the bank already covers, and for commutativity one of the two orders of any two banked programs is always allowed.

For the target $x^2 + y^2 + 1$, the number of candidates built and the running time of each variant are:

| Bottom-up variant | Candidates built | Time (mean ± standard error) |
| --- | --- | --- |
| Plain | 178,282 | 407.6 ± 1.5 ms |
| Syntactic constraints | 21,032 | 97.4 ± 0.2 ms |
| Observational equivalence | 7,998 | 13.4 ± 0.02 ms |
| Both | 5,657 | 22.5 ± 0.04 ms |

The times are means over 100 runs of each variant on an otherwise idle machine (Python 3.14), with the four variants interleaved in a random order. The error bars show one standard error, which is too small to see for most bars.

![[program-synthesis-bottom-up-timing.svg]]

Observational equivalence already catches these identities, since equivalent programs are in particular observationally equivalent. Adding the constraints still builds fewer candidates, but in this implementation checking them costs more time than it saves. An optimization only pays off if it is cheaper than the work it avoids. In top-down search, where observational equivalence is not directly available, syntactic constraints matter much more, and they can be used before a program is even complete.

### Constraint Propagation

Top-down search gains the most when a partial program $p$ can be rejected before it is complete, since that discards all of $\mathcal{C}(p)$ at once. This section and the next show two ways to do this. Both reason about all completions without listing them. Constraint propagation uses the shape of $p$ and the syntactic constraints, abstract interpretation uses the meaning of $p$ and the examples.

Every hole has a **domain**: the set of rules that may still fill it. At first this is every rule of the hole's nonterminal. A constraint removes a rule from a domain as soon as enough of the program is known to rule it out. For our constraints:

- Neither hole of $\text{add}(\square_E, \square_E)$ can be filled with $0$, and neither hole of $\text{mul}(\square_E, \square_E)$ with $0$ or $1$. The right hole of $\text{sub}(\square_E, \square_E)$ cannot be $0$. These rules are removed before anything is filled in.
- Once the left hole of $\text{add}(\square_E, \square_E)$ is filled with $y$, commutativity removes $x$ from the domain of the right hole, because $\text{add}(y, x)$ is the forbidden order of $\text{add}(x, y)$.

Removing a rule from one domain can in turn remove rules from others, so this is repeated until nothing changes (**constraint propagation**). If a domain becomes empty, no completion of $p$ satisfies the constraints, and $p$ is rejected. Even when nothing is rejected, the search tries fewer rules at each hole. Propagation is the core technique of constraint solvers.

Not every constraint can act this early. $\text{ite}(c, a, a)$ can only be ruled out once both branches are complete, because until then they may still turn out different.

Propagation works best when the shape of the program is fixed. Its nodes are then a fixed set of variables, so the constraints on them can be set up once and propagated repeatedly, and undoing a choice only means restoring a few domains. In plain top-down search the shape is not fixed, since filling a hole with $\text{add}$ creates two new holes. BART (Hinnerichs, Swinkels et al. 2025) therefore splits the search space into **uniform trees**: sets of programs that share one fixed shape, in which every node has a fixed number of children and a fixed type, and only the rules at the nodes are still open. A uniform tree is an ordinary constraint satisfaction problem, with one variable per node whose domain is the rules that fit there. Any standard constraint solver can then propagate the constraints and list all programs of that shape that satisfy them, and each of these is checked against the specification. For example, the shape "a node of type $E$ with two leaves" has the domain $\{\text{add}, \text{sub}, \text{mul}\}$ at the root and $\{x, y, 0, 1\}$ at both leaves. That is 48 programs, of which 18 satisfy our constraints.

### Abstract Interpretation

Constraint propagation rejects a partial program because of its shape, for every specification. **Abstract interpretation** instead rejects $p$ because no completion can satisfy the examples. It computes with an *abstraction* of values, which describes the outputs of all completions at once.

As an example, abstract every integer to its parity: even, odd, or unknown. A hole is unknown. The rules of arithmetic still give information, since even times anything is even, and odd plus odd is even. Take

$$
p = \text{mul}(\text{add}(1, 1), \square_E)
$$

The subtree $\text{add}(1,1)$ is odd plus odd, hence even, so every completion of $p$ outputs an even number. If any example output is odd, then $\mathcal{C}(p) \cap \text{Sol} = \emptyset$, and the whole subtree of the search can be removed.

This only works if the abstraction never rules out a value that some completion can actually produce. Otherwise a partial program could be removed even though one of its completions is a solution. An abstraction with this property is called **sound**. A sound abstraction may still be vague (answering "unknown" is always sound), which only means that less gets pruned. Precision costs time, so this is again a trade-off. Other abstractions include intervals, lengths of strings and types.

### Divide and Conquer

In grammars with conditionals, it can be much easier to find several small programs that each solve some of the examples than one large program that solves all of them. We then search separately for conditions that tell the groups apart, and **unify** the pieces with $\text{ite}$. For the maximum, $x$ solves some examples and $y$ solves the rest, and $\text{le}(x, y)$ separates them.

This should not be split too far. In the extreme every example gets its own piece, and the unified program is the lookup table from [[#Generalization]]: it satisfies every example and overfits. Divide and conquer therefore prefers few pieces that each cover many examples, which keeps the unified program small (see [[#Why Preferring Small Programs Works]]).

### Search Guidance

Pruning removes candidates. We can also change the *order* in which they are visited. Ordering by size, as so far, is one choice: it gives every rule a cost of 1 and tries cheap programs first. A common alternative is a **probabilistic grammar**, which assigns a probability to every rule. The probability of a program is the product over the rules it uses, and best-first search tries likely programs first. The probabilities may be set by hand, estimated from a collection of solutions, or predicted per task by a neural network. Other approaches score whole or partial programs directly instead of rule by rule, for example with a neural network that looks at the examples.

Guidance differs from pruning in what a mistake costs. A wrong pruning rule loses solutions. Wrong guidance only delays them, as long as every program keeps a nonzero probability and the order still reaches each program after finitely many others.

### Cheaper Evaluation

The second factor, the cost per candidate, can also be reduced. Some examples:

- Caching outputs, as bottom-up search does.
- Stopping at the first failed example.
- Ordering the examples so that failures happen early.
- Evaluating all examples at once with vector instructions.
- Compiling the interpreter.

## Conclusion

### Beyond Enumeration

Enumeration is not the only way to search the program space. Other approaches include:

- **Stochastic search** takes a random walk through complete programs, changing subtrees and preferring changes that satisfy more of the specification. Examples are Markov chain Monte Carlo and **genetic programming**. These methods are not complete in finite time.
- **Constraint-based synthesis** encodes "which rule goes at which node" as variables, adds the specification as constraints, and hands the whole formula to a SAT or SMT solver, or a [[Constraint Solving|constraint solver]]. The uniform trees from [[#Constraint Propagation]] go part of the way: they hand the syntactic constraints to a solver, but still check the specification by running candidates.
- **Version space algebras** compactly represent the set of *all* programs consistent with each example, and intersect these sets.

### Summary

| Concept | Question it answers | Formal object |
| --- | --- | --- |
| Syntax | Which programs exist? | $P = T_G(S)$ |
| Semantics | What does a program do? | $[\![ t ]\!] : I \to D_S$ |
| Specification | What do we want? | $\varphi \subseteq \{ g : I \to D_S \}$ |
| Synthesis | Which program does what we want? | $t \in P$ with $[\![ t ]\!] \in \varphi$ |
| Search space | Which programs do we consider? | a regular tree grammar |
| Generalization | Is it right beyond the examples? | $\text{err}_D(t)$ |
| Search | In which order do we look? | top-down, bottom-up, and others |
| Optimization | What can we skip or postpone? | equivalence, constraints, abstraction, divide and conquer, guidance |

### Further Reading

- Gulwani, Polozov and Singh, *Program Synthesis* (2017), a book-length survey.
- Alur et al., *Syntax-Guided Synthesis* (2013), which defines SyGuS.
- Solar-Lezama et al., *Combinatorial Sketching for Finite Programs* (2006), which introduces the counterexample-driven synthesis loop now known as CEGIS.
- Udupa et al., *TRANSIT: Specifying Protocols with Concolic Snippets* (2013), and Albarghouthi, Gulwani and Kincaid, *Recursive Program Synthesis* (2013), early uses of observational equivalence.
- Hinnerichs, Swinkels et al., *Modelling Program Spaces in Program Synthesis with Constraints* (2025), on syntactic constraints, including symmetry breaking and language bias.
- Li et al., *Efficient Bottom-Up Synthesis for Programs with Local Variables* (2024), on observational equivalence with local variables.
- Manna and Waldinger, *A Deductive Approach to Program Synthesis* (1980), on synthesis as theorem proving.
- Blumer et al., *Occam's Razor* (1987), on why short hypotheses generalize.
