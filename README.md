# Pythagoras from two perpendicular displacements

Walk three units east and four units north. The diagonal from your starting point to your ending point is five units long. For any right triangle with leg lengths $a$ and $b$ and hypotenuse length $c$, the relationship is $a^2+b^2=c^2$. It holds even if the whole triangle is turned so that neither leg follows a coordinate axis.

## Check the file

[Pythagoras.lean](Pythagoras.lean) uses **Lean 4.19.0** and has **no Mathlib dependency**. The `lean-toolchain` file pins the version for [Elan](https://github.com/leanprover/elan). In the directory containing the proof, run these commands with Lean on your path.

```sh
lean --version
lean -j1 -o Pythagoras.olean Pythagoras.lean
```

The two `#print axioms` commands in the source report that the general theorem uses no axioms. The integer example uses `propext`, Lean's built-in principle that logically equivalent propositions are equal. I checked the file with [the official Lean 4.19.0 release](https://github.com/leanprover/lean4/releases/tag/v4.19.0) on Windows x86-64, commit `6caaee842e94`.

## Follow the proof

1. **Draw the triangle with two arrows.** Start at $A=(0,0)$, follow the arrow $u$ to $B=u$, then follow $v$ to $C=u+v$. In the file, `Vec2` stores an arrow's two coordinates and `plus` adds two arrows component by component. Thus `plus u v` points along the hypotenuse.
2. **Translate lengths and the right angle into arithmetic.** `dot u v` is $u_xv_x+u_yv_y$. Accordingly, `lengthSq u = dot u u` is $u_x^2+u_y^2$, the squared length in the Euclidean dot product. Perpendicular nonzero arrows have dot product zero. At $B$, the leg pointing back to $A$ has direction $-u$, and reversing an arrow preserves orthogonality. The input `rightAngle : dot u v = 0` expresses the condition using the tip-to-tail arrows.
3. **Expand one square.** In `squareAdd`, distributivity turns $(x+y)^2$ into $x^2+xy+yx+y^2$. Multiplication commutes, so the two mixed products are equal. The small `swapMiddle` lemma changes the order and grouping of four terms using only associativity and commutativity of addition.
4. **Collect the pieces by what they measure.** `lengthSqPlus` applies `squareAdd` to each coordinate. It groups the four pure squares into `lengthSq u + lengthSq v`. Of the remaining four terms, two give the dot product and two give a second copy. This proves the identity even when the arrows are slanted or the triangle has no right angle.
5. **Use the right angle.** In `pythagoras` the two copies of the dot product become zero. The hypotenuse squared is then exactly the sum of the two leg squares. `threeFourFive` applies the theorem to $(3,0)$ and $(0,4)$ over the integers and checks that the squared diagonal is 25.

The general theorem takes six ordinary arithmetic laws as explicit proof inputs. They hold for real numbers, so the same argument covers arbitrary real displacements in the plane. `integerLaws` shows a concrete instantiation using Lean's verified integer arithmetic.

## What Lean checks

Lean is a **proof assistant**. You give it an exact mathematical statement and enough steps to construct a proof. A **type** describes what kind of object a term is. For example, `Int` is the type of integers and `Vec2 Int` is the type of arrows with integer coordinates. A **proposition** is a type whose terms are proofs. Here `dot u v = 0` is the proposition that the dot product equals zero, and `rightAngle` is a proof of it.

A **tactic** tells Lean how to work on the current goal. Here `rw` substitutes equals for equals, `change` unfolds the definitions behind a statement, and `decide` checks the closed numerical equalities. `calc` lays out a chain of equalities for the reader. Lean elaborates these steps into a proof term. The **kernel** checks that the term really proves the declared proposition. **Mathlib** is a community library of definitions, theorems, and tactics that builds on Lean. [Theorem Proving in Lean](https://leanprover.github.io/theorem_proving_in_lean4/) · [Mathematics in Lean](https://leanprover-community.github.io/mathematics_in_lean/C01_Introduction.html)

## Where else Lean helps

- **Research mathematics.** The Liquid Tensor Experiment used Lean to check a theorem about liquid vector spaces. [Project report](https://leanprover-community.github.io/blog/posts/lte-final/)
- **Software and hardware models.** AWS uses Lean to check properties of its Cedar authorization language. Lean formalizations of RISC-V instruction semantics let researchers check how models of a processor's instructions relate. [Cedar](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/) · [RISC-V semantics](https://github.com/opencompl/riscv-lean)
- **Cryptography.** ArkLib builds reusable formal definitions and proofs for cryptographic arguments, including zero-knowledge protocols. [ArkLib](https://lean-lang.org/use-cases/arklib/)
- **AI and teaching.** A model can propose a formal proof for Lean to check. A student can get similar feedback while writing small proofs in the Natural Number Game. [AI proof-search research](https://cdn.openai.com/papers/Formal_Mathematics_Statement_Curriculum_Learning__ICML_2022.pdf) · [Learning Lean](https://lean-lang.org/learn/)
