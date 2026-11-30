def countEntries : List Nat → Nat
  | [] => 0
  | _ :: tail => countEntries tail + 1

theorem countEntries_append_one (xs : List Nat) (x : Nat) :
    countEntries (xs ++ [x]) = countEntries xs + 1 := by
  induction xs with
  | nil =>
      rfl
  | cons head tail ih =>
      change countEntries (tail ++ [x]) + 1 = (countEntries tail + 1) + 1
      rw [ih]
