import Mathlib.Data.Set.Image

theorem preimage_inter_by_membership {α β : Type*}
    (f : α → β) (s t : Set β) :
    f ⁻¹' (s ∩ t) = f ⁻¹' s ∩ f ⁻¹' t := by
  apply Set.ext
  intro x
  change (f x ∈ s ∧ f x ∈ t) ↔ (f x ∈ s ∧ f x ∈ t)
  exact Iff.rfl

-- The same statement is already in Mathlib.
example {α β : Type*} (f : α → β) (s t : Set β) :
    f ⁻¹' (s ∩ t) = f ⁻¹' s ∩ f ⁻¹' t :=
  Set.preimage_inter
