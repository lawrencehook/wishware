-- After "intro hp", the context contains hp : P and the goal is P ∧ P.
example (P : Prop) : P → P ∧ P := by
  intro hp
  exact And.intro hp hp

-- An implication can also be written as a function taking a proof.
example (P : Prop) : P → P ∧ P :=
  fun hp => And.intro hp hp
