---
tags:
  - computer-science/program-synthesis
draft: true
---
### Intro

**Program synthesis** is the problem of automatically constructing a program from a description of what it should do. The process of finding such a program is called **synthesis**, and the program that finds it is called a **synthesizer**.

This note builds up the fundamentals in order. First we define what programs are (syntax) and what they mean (semantics). Then we state the synthesis problem precisely, and look at the ways to describe what we want (specifications). Finally we solve the problem by searching through programs, and look at some simple optimizations that make this search feasible.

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
    t["x + (1 × x)"]
    u["(x + 1) × x"]
    b3["E"]
    b7["x"]
    a9["x"]
    a7["E"]
    a6["×"]
    a1["E"]
    b1["E"]
    b --> b1
    b ----> b2["×"]
    b --> b3
    b1 --> b4["E"]
    b1 ---> b5["#43;"]
    b1 --> b6["E"]
    b4 --> b7
    b6 --> b8["1"]
    b3 ---> b9["x"]
    a --> a1
    a ----> a2["#43;"]
    a --> a3["E"]
    a1 ---> a4["x"]
    a3 --> a5["E"]
    a3 ---> a6
    a3 --> a7
    a5 --> a8["1"]
    a7 --> a9
    t ~~~ a["E"]
    u ~~~ b["E"]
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
    n["add"] --> l["x"]
    n --> m["mul"]
    m --> o["1"]
    m --> r["x"]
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

Here $\text{ite}$ stands for "if then else". The types rule out nonsense such as $\text{add}(\text{le}(x, y), 1)$.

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

### The Synthesis Problem

Informally, **program synthesis** is the problem of automatically constructing a program that satisfies a user's intent, expressed as a specification. Variants of the problem differ in two choices: how the intent is expressed, and which programs are allowed.

We now know which programs exist and what they do. What remains is to say which ones we want.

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

- "Full" means the formula covers all inputs. It does not mean that only one function satisfies it. Drop the last clause above, and returning $x \cdot x + y \cdot y$ becomes acceptable. A specification that admits unintended functions is **underspecified**.
- Not every specification has the form $\varphi_\Phi$. Commutativity, $\forall a, b: g(a, b) = g(b, a)$, relates the outputs on two different inputs.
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

As an example we will derive the closed form of $c_{E}(s)$ for the small grammar $E \to x \mid 1 \mid \text{add}(E,E) \mid \text{mul}(E,E)$. We divide this in three steps:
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

The definitions translate almost line by line into Python (my comfort language). The grammar is data, and each rule carries its interpretation. A program is a nested tuple, for example `("add", ("x",), ("1",))`.

```python
from itertools import product

# A rule  A -> f(A1, ..., Ak)  together with the meaning of f.
GRAMMAR = {
    "E": [
        ("x", [], None),
        ("y", [], None),
        ("0", [], lambda: 0),
        ("1", [], lambda: 1),
        ("add", ["E", "E"], lambda a, b: a + b),
        ("sub", ["E", "E"], lambda a, b: a - b),
        ("mul", ["E", "E"], lambda a, b: a * b),
        ("ite", ["B", "E", "E"], lambda c, a, b: a if c else b),
    ],
    "B": [
        ("le", ["E", "E"], lambda a, b: a <= b),
    ],
}
MEANING = {name: fn for rules in GRAMMAR.values() for name, _, fn in rules}
```

Evaluation is the structural recursion from before, with the input stored in `env`:

```python
def evaluate(program, env):
    name, *children = program
    if name in env:  # a variable
        return env[name]
    return MEANING[name](*(evaluate(c, env) for c in children))
```

A specification by examples is a list of pairs, and checking a candidate is $n$ evaluations:

```python
def examples_of(f, inputs):
    return [({"x": x, "y": y}, f(x, y)) for x, y in inputs]

def satisfies(program, examples):
    return all(evaluate(program, env) == out for env, out in examples)
```

To enumerate all programs of a given size we follow the counting formula: pick a root rule, divide the remaining size over the children, and combine every choice of subprograms.

```python
def splits(total, k):
    """All ways to write total as an ordered sum of k positive integers."""
    if k == 0:
        if total == 0:
            yield ()
        return
    for first in range(1, total - k + 2):
        for rest in splits(total - first, k - 1):
            yield (first, *rest)

def programs(nonterminal, size):
    """All programs derivable from `nonterminal` with exactly `size` nodes."""
    for name, child_types, _ in GRAMMAR[nonterminal]:
        for sizes in splits(size - 1, len(child_types)):
            options = [list(programs(t, s)) for t, s in zip(child_types, sizes)]
            for children in product(*options):
                yield (name, *children)

def brute_force(examples, max_size=10):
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
print(brute_force(examples))
# (('ite', ('le', ('x',), ('y',)), ('y',), ('x',)), 1225)
```

This synthesizer has two guarantees:

- It is **sound**: whatever it returns satisfies the specification, because it checked.
- It is **complete** and optimal in size, up to `max_size`: if a solution of that size or smaller exists, it returns a smallest one.

It is also hopelessly slow for larger programs. Add a third variable $z$, and the natural program for the maximum of three numbers already has 16 nodes. As [[#Counting Programs]] showed, the number of candidates grows exponentially with the size, and even with two variables our grammar has tens of millions of programs of size at most 11.
