module
prelude
public import Expected
import Anneal.AiPcc.MirPcc
import Anneal.MirWp
import Init.Data.Nat.Lemmas

namespace Proof

open Trusted.MirAst Trusted.MirSemantics Anneal.MirWp Anneal.AiPcc Spec

private theorem validWord (b : BitVec 128) (h : truncateBits .i32 b = b) :
    checkVal (u32Val b) (.int .i32 false) = true :=
  checkVal_int_iff.mpr ⟨b, rfl, h⟩

private abbrev slot (b : BitVec 128) : LocalSlot := .immediate (some (u32Val b))
private abbrev emptySlot : LocalSlot := .immediate none

private theorem writeWord (ls next : List LocalSlot) (index : Nat) (b : BitVec 128)
    (valid : truncateBits .i32 b = b)
    (old : Trusted.MirSemantics.getElem? ls index = some emptySlot)
    (updated : setElem? ls index (slot b) = some next) :
    writePlace ls entryMemory index (.int .i32 false) (u32Val b) =
      .ok (next, entryMemory) := by
  unfold writePlace
  rw [ite_bool_false (by rw [validWord b valid]; rfl), old, updated]

private theorem validVisit (c : BitVec 128) (hc : truncateBits .i32 c = c) :
    ValidEntryArgs Captured.body_0 [u32Val c] := by
  change checkArgsMatch _ [.int .i32 false] = true
  rw [checkArgsMatch_cons_iff]
  exact ⟨_, [], rfl, validWord c hc, rfl⟩

private theorem validPolicy (s d : BitVec 128)
    (hs : truncateBits .i32 s = s) (hd : truncateBits .i32 d = d) :
    ValidEntryArgs Captured.body_1 [u32Val s, u32Val d] := by
  change checkArgsMatch _ [.int .i32 false, .int .i32 false] = true
  rw [checkArgsMatch_cons_iff]
  refine ⟨_, _, rfl, validWord s hs, ?_⟩
  rw [checkArgsMatch_cons_iff]
  exact ⟨_, [], rfl, validWord d hd, rfl⟩

private theorem visitExecution (c : BitVec 128) (hc : truncateBits .i32 c = c) :
    let resultBits := word (decodeScalar (u32Scalar c) + 1)
    Executes Captured.body_0
      (mkState 0 0 (initLocalsLoop Captured.body_0 [u32Val c] 0 Captured.body_0.locals))
      (u32Val resultBits) := by
  intro resultBits
  have initial : initLocalsLoop Captured.body_0 [u32Val c] 0 Captured.body_0.locals =
      [emptySlot, slot c, .dead] := rfl
  rw [initial]
  have step0 : evalStep (bodyProg Captured.body_0) 0
      (mkState 0 0 [emptySlot, slot c, .dead]) =
      .step (mkState 0 1 [emptySlot, slot c, emptySlot]) := rfl
  have step1 : evalStep (bodyProg Captured.body_0) 0
      (mkState 0 1 [emptySlot, slot c, emptySlot]) =
      .step (mkState 0 2 [emptySlot, slot c, slot c]) := by
    have write := writeWord [emptySlot, slot c, emptySlot] [emptySlot, slot c, slot c] 2 c hc rfl rfl
    have value : evalRvalue Captured.body_0.locals [emptySlot, slot c, emptySlot] entryMemory (.int .i32 false)
        (.use (.copy ⟨1, []⟩)) =
        .ok (u32Val c, [emptySlot, slot c, emptySlot], entryMemory) := by
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_0] at value
    dsimp only [Captured.body_0, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step2 : evalStep (bodyProg Captured.body_0) 0
      (mkState 0 2 [emptySlot, slot c, slot c]) =
      .step (mkState 0 3 [slot resultBits, slot c, emptySlot]) := by
    have write := writeWord [emptySlot, slot c, emptySlot] [slot resultBits, slot c, emptySlot] 0 resultBits (truncateBits_idem .i32 _) rfl rfl
    have value : evalRvalue Captured.body_0.locals [emptySlot, slot c, slot c] entryMemory (.int .i32 false)
        (.binaryOp .add (.move ⟨2, []⟩) (.constant ⟨.int .i32 false, .scalar (BitVec.ofNat 128 1)⟩)) =
        .ok (u32Val resultBits, [emptySlot, slot c, emptySlot], entryMemory) := by
      change (match evalBinOp .add (u32Val c) (u32Val (BitVec.ofNat 128 1)) with
        | .error k => Except.error k
        | .ok v => Except.ok (v, [emptySlot, slot c, emptySlot], entryMemory)) = _
      unfold Spec.u32Val
      rw [evalBinOp_add_eq]
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_0] at value
    dsimp only [Captured.body_0, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step3 : evalStep (bodyProg Captured.body_0) 0
      (mkState 0 3 [slot resultBits, slot c, emptySlot]) =
      .step (mkState 0 4 [slot resultBits, slot c, .dead]) := rfl
  exact .next step0 (.next step1 (.next step2 (.next step3 (.ret rfl))))

private theorem policyExecution (s d : BitVec 128)
    (hs : truncateBits .i32 s = s) (hd : truncateBits .i32 d = d) :
    let product := word (decodeScalar (u32Scalar s) * 3)
    let resultBits := word (decodeScalar (u32Scalar product) + decodeScalar (u32Scalar d))
    Executes Captured.body_1
      (mkState 0 0 (initLocalsLoop Captured.body_1 [u32Val s, u32Val d] 0 Captured.body_1.locals))
      (u32Val resultBits) := by
  intro product resultBits
  have initial : initLocalsLoop Captured.body_1 [u32Val s, u32Val d] 0 Captured.body_1.locals =
      [emptySlot, slot s, slot d, .dead, .dead, .dead] := rfl
  rw [initial]
  have step0 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 0 [emptySlot, slot s, slot d, .dead, .dead, .dead]) =
      .step (mkState 0 1 [emptySlot, slot s, slot d, emptySlot, .dead, .dead]) := rfl
  have step1 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 1 [emptySlot, slot s, slot d, emptySlot, .dead, .dead]) =
      .step (mkState 0 2 [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead]) := rfl
  have step2 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 2 [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead]) =
      .step (mkState 0 3 [emptySlot, slot s, slot d, emptySlot, slot s, .dead]) := by
    have write := writeWord [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead] [emptySlot, slot s, slot d, emptySlot, slot s, .dead] 4 s hs rfl rfl
    have value : evalRvalue Captured.body_1.locals [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead] entryMemory (.int .i32 false)
        (.use (.copy ⟨1, []⟩)) =
        .ok (u32Val s, [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead], entryMemory) := by
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_1] at value
    dsimp only [Captured.body_1, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step3 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 3 [emptySlot, slot s, slot d, emptySlot, slot s, .dead]) =
      .step (mkState 0 4 [emptySlot, slot s, slot d, slot product, emptySlot, .dead]) := by
    have write := writeWord [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead] [emptySlot, slot s, slot d, slot product, emptySlot, .dead] 3 product (truncateBits_idem .i32 _) rfl rfl
    have value : evalRvalue Captured.body_1.locals [emptySlot, slot s, slot d, emptySlot, slot s, .dead] entryMemory (.int .i32 false)
        (.binaryOp .mul (.move ⟨4, []⟩) (.constant ⟨.int .i32 false, .scalar (BitVec.ofNat 128 3)⟩)) =
        .ok (u32Val product, [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead], entryMemory) := by
      change (match evalBinOp .mul (u32Val s) (u32Val (BitVec.ofNat 128 3)) with
        | .error k => Except.error k
        | .ok v => Except.ok (v, [emptySlot, slot s, slot d, emptySlot, emptySlot, .dead], entryMemory)) = _
      unfold Spec.u32Val
      rw [evalBinOp_mul_eq]
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_1] at value
    dsimp only [Captured.body_1, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step4 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 4 [emptySlot, slot s, slot d, slot product, emptySlot, .dead]) =
      .step (mkState 0 5 [emptySlot, slot s, slot d, slot product, .dead, .dead]) := rfl
  have step5 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 5 [emptySlot, slot s, slot d, slot product, .dead, .dead]) =
      .step (mkState 0 6 [emptySlot, slot s, slot d, slot product, .dead, emptySlot]) := rfl
  have step6 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 6 [emptySlot, slot s, slot d, slot product, .dead, emptySlot]) =
      .step (mkState 0 7 [emptySlot, slot s, slot d, slot product, .dead, slot d]) := by
    have write := writeWord [emptySlot, slot s, slot d, slot product, .dead, emptySlot] [emptySlot, slot s, slot d, slot product, .dead, slot d] 5 d hd rfl rfl
    have value : evalRvalue Captured.body_1.locals [emptySlot, slot s, slot d, slot product, .dead, emptySlot] entryMemory (.int .i32 false)
        (.use (.copy ⟨2, []⟩)) =
        .ok (u32Val d, [emptySlot, slot s, slot d, slot product, .dead, emptySlot], entryMemory) := by
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_1] at value
    dsimp only [Captured.body_1, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step7 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 7 [emptySlot, slot s, slot d, slot product, .dead, slot d]) =
      .step (mkState 0 8 [slot resultBits, slot s, slot d, emptySlot, .dead, emptySlot]) := by
    have write := writeWord [emptySlot, slot s, slot d, emptySlot, .dead, emptySlot] [slot resultBits, slot s, slot d, emptySlot, .dead, emptySlot] 0 resultBits (truncateBits_idem .i32 _) rfl rfl
    have value : evalRvalue Captured.body_1.locals [emptySlot, slot s, slot d, slot product, .dead, slot d] entryMemory (.int .i32 false)
        (.binaryOp .add (.move ⟨3, []⟩) (.move ⟨5, []⟩)) =
        .ok (u32Val resultBits, [emptySlot, slot s, slot d, emptySlot, .dead, emptySlot], entryMemory) := by
      change (match evalBinOp .add (u32Val product) (u32Val d) with
        | .error k => Except.error k
        | .ok v => Except.ok (v, [emptySlot, slot s, slot d, emptySlot, .dead, emptySlot], entryMemory)) = _
      unfold Spec.u32Val
      rw [evalBinOp_add_eq]
      rfl
    unfold evalStep bodyProg evalStatement activeFrameBody attachCallers
    dsimp only [Captured.body_1] at value
    dsimp only [Captured.body_1, Trusted.MirSemantics.getElem?, mkState]
    rw [ite_bool_false (rfl : (!([].isEmpty)) = false), value]
    dsimp only
    rw [write]
  have step8 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 8 [slot resultBits, slot s, slot d, emptySlot, .dead, emptySlot]) =
      .step (mkState 0 9 [slot resultBits, slot s, slot d, emptySlot, .dead, .dead]) := rfl
  have step9 : evalStep (bodyProg Captured.body_1) 0
      (mkState 0 9 [slot resultBits, slot s, slot d, emptySlot, .dead, .dead]) =
      .step (mkState 0 10 [slot resultBits, slot s, slot d, .dead, .dead, .dead]) := rfl
  exact .next step0 (.next step1 (.next step2 (.next step3 (.next step4 (.next step5 (.next step6 (.next step7 (.next step8 (.next step9 (.ret rfl))))))))))

private theorem word_of_nat (n : Nat) (h : n < 4294967296) :
    (word (Int.ofNat n)).toNat = n := by
  unfold word
  rw [truncateBits_bvOfInt_ofNat_toNat]
  exact Nat.mod_eq_of_lt h

private theorem decodeWord (x : BitVec 128) (h : x.toNat < 4294967296) :
    decodeScalar (u32Scalar x) = Int.ofNat x.toNat :=
  decodeScalar_unsigned_of_lt h

private theorem incrementNat (x : BitVec 128) (hx : x.toNat < 4294967295) :
    (visitBits x).toNat = x.toNat + 1 := by
  unfold visitBits
  rw [decodeWord x (Nat.lt_trans hx (by decide))]
  exact word_of_nat (x.toNat + 1) (Nat.succ_lt_succ hx)

private theorem checkedBackupBounds : backupBounds := by
  intro edge node hOrder hLimit
  have he := incrementNat edge (Nat.lt_of_le_of_lt hOrder hLimit)
  have hn := incrementNat node hLimit
  refine ⟨he, hn, ?_⟩
  rw [he, hn]
  exact Nat.succ_le_succ hOrder

private theorem checkedPolicyBounds : policyBounds := by
  intro square direction hs hd
  have hb : square.toNat * 3 + direction.toNat < 90 :=
    Nat.lt_succ_of_le (Nat.add_le_add
      (Nat.mul_le_mul_right 3 (Nat.le_of_lt_succ hs)) (Nat.le_of_lt_succ hd))
  have hm : square.toNat * 3 < 4294967296 :=
    Nat.lt_trans (Nat.lt_of_le_of_lt (Nat.le_add_right _ _) hb) (by decide)
  have resultNat : (policyBits square direction).toNat = square.toNat * 3 + direction.toNat := by
    unfold policyBits
    rw [decodeWord square (Nat.lt_trans hs (by decide)),
        decodeWord direction (Nat.lt_trans hd (by decide))]
    change (word (decodeScalar (u32Scalar (word (Int.ofNat (square.toNat * 3)))) +
      Int.ofNat direction.toNat)).toNat = _
    have productNat := word_of_nat (square.toNat * 3) hm
    have productBound : (word (Int.ofNat (square.toNat * 3))).toNat < 4294967296 := by
      rw [productNat]
      exact hm
    rw [decodeWord _ productBound, productNat]
    exact word_of_nat _ (Nat.lt_trans hb (by decide))
  dsimp only
  rw [resultNat]
  refine ⟨rfl, hb, Nat.lt_trans hb (by decide), ?_, Nat.mul_add_mod_of_lt hd⟩
  rw [Nat.mul_comm square.toNat 3, Nat.mul_add_div (by decide : 3 > 0),
      Nat.div_eq_of_lt hd, Nat.add_zero]

public theorem verify : Expected.claim := by
  refine ⟨rfl, rfl, rfl, rfl, rfl, rfl, ?_, ?_⟩
  · intro id body found
    cases id with
    | zero =>
      have same : Captured.program.bodies[0] = body := Option.some.inj found
      subst body
      exact AutoProve.bodyVerified_of_autoVerifyAcyclic found rfl rfl
    | succ id =>
      cases id with
      | zero =>
        have same : Captured.program.bodies[1] = body := Option.some.inj found
        subst body
        exact AutoProve.bodyVerified_of_autoVerifyAcyclic found rfl rfl
      | succ _ => cases found
  · refine ⟨?_, ?_, checkedBackupBounds, checkedPolicyBounds⟩
    · intro c hc
      exact behavior_of_returns rfl rfl (validVisit c hc) (executes_returns (visitExecution c hc))
    · intro s d hs hd
      exact behavior_of_returns rfl rfl (validPolicy s d hs hd) (executes_returns (policyExecution s d hs hd))

end Proof
