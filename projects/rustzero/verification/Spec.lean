module
prelude
public import Trusted.MirSemantics

@[expose] public section

namespace Spec

open Trusted.MirAst Trusted.MirSemantics

def u32Val (bits : BitVec 128) : Val := .scalar ⟨.i32, false, bits⟩

def u32Scalar (bits : BitVec 128) : ScalarVal := ⟨.i32, false, bits⟩

noncomputable def word (n : Int) : BitVec 128 :=
  truncateBits .i32 (bvOfInt 128 n)

noncomputable def visitBits (c : BitVec 128) : BitVec 128 :=
  word (decodeScalar (u32Scalar c) + 1)

noncomputable def policyBits (s d : BitVec 128) : BitVec 128 :=
  let product := word (decodeScalar (u32Scalar s) * 3)
  word (decodeScalar (u32Scalar product) + decodeScalar (u32Scalar d))

def returned (bits : BitVec 128) : TerminalOut :=
  .returned ⟨u32Val bits, ⟨[]⟩⟩

noncomputable def visit (p : Program) (id : Nat) : Prop :=
  ∀ c : BitVec 128, truncateBits .i32 c = c →
    Behavior (entryProgForBody p id) { args := [u32Val c] } (returned (visitBits c))

noncomputable def policy (p : Program) (id : Nat) : Prop :=
  ∀ s d : BitVec 128, truncateBits .i32 s = s → truncateBits .i32 d = d →
    Behavior (entryProgForBody p id) { args := [u32Val s, u32Val d] } (returned (policyBits s d))

noncomputable def backupBounds : Prop :=
  ∀ edge node : BitVec 128, edge.toNat ≤ node.toNat → node.toNat < 4294967295 →
    (visitBits edge).toNat = edge.toNat + 1 ∧
    (visitBits node).toNat = node.toNat + 1 ∧
    (visitBits edge).toNat ≤ (visitBits node).toNat

noncomputable def policyBounds : Prop :=
  ∀ square direction : BitVec 128, square.toNat < 30 → direction.toNat < 3 →
    let index := (policyBits square direction).toNat
    index = square.toNat * 3 + direction.toNat ∧
    index < 90 ∧ index < 108 ∧ index / 3 = square.toNat ∧ index % 3 = direction.toNat

noncomputable def specs : Specs :=
  ⟨fun _ _ => True, fun p => visit p 0 ∧ policy p 1 ∧ backupBounds ∧ policyBounds⟩

end Spec

end
