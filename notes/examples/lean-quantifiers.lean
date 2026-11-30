theorem flip_surjective :
    ∀ y : Bool, ∃ x : Bool, Bool.not x = y := by
  intro y
  cases y with
  | false => exact ⟨true, rfl⟩
  | true => exact ⟨false, rfl⟩

theorem successor_not_surjective :
    ¬ (∀ y : Nat, ∃ x : Nat, Nat.succ x = y) := by
  intro h
  rcases h 0 with ⟨x, hx⟩
  cases hx
