import Init.Data.Int.Lemmas

namespace CoordinatePythagoras

/-- A displacement given by its horizontal and vertical components. -/
structure Vec2 (R : Type) where
  x : R
  y : R

def plus {R : Type} [Add R] (u v : Vec2 R) : Vec2 R :=
  ⟨u.x + v.x, u.y + v.y⟩

def dot {R : Type} [Add R] [Mul R] (u v : Vec2 R) : R :=
  u.x * v.x + u.y * v.y

def lengthSq {R : Type} [Add R] [Mul R] (u : Vec2 R) : R :=
  dot u u

/-- The familiar arithmetic rules used below, stated as proof inputs. -/
structure ArithmeticLaws (R : Type) [Add R] [Mul R] [OfNat R 0] : Prop where
  addAssoc : ∀ a b c : R, (a + b) + c = a + (b + c)
  addComm : ∀ a b : R, a + b = b + a
  addZero : ∀ a : R, a + 0 = a
  mulComm : ∀ a b : R, a * b = b * a
  mulAdd : ∀ a b c : R, a * (b + c) = a * b + a * c
  addMul : ∀ a b c : R, (a + b) * c = a * c + b * c

variable {R : Type} [Add R] [Mul R] [OfNat R 0]

/-- Swap the two middle terms of a sum of four terms. -/
theorem swapMiddle (laws : ArithmeticLaws R) (a b c d : R) :
    (a + b) + (c + d) = (a + c) + (b + d) := by
  calc
    (a + b) + (c + d) = a + (b + (c + d)) := laws.addAssoc a b (c + d)
    _ = a + ((b + c) + d) := congrArg (fun t => a + t) (laws.addAssoc b c d).symm
    _ = a + ((c + b) + d) := congrArg (fun t => a + (t + d)) (laws.addComm b c)
    _ = a + (c + (b + d)) := congrArg (fun t => a + t) (laws.addAssoc c b d)
    _ = (a + c) + (b + d) := (laws.addAssoc a c (b + d)).symm

/-- Expand one coordinate square and collect the cross terms. -/
theorem squareAdd (laws : ArithmeticLaws R) (x y : R) :
    (x + y) * (x + y) = (x * x + y * y) + (x * y + x * y) := by
  calc
    (x + y) * (x + y) = (x * x + x * y) + (y * x + y * y) := by
      rw [laws.addMul x y (x + y), laws.mulAdd x x y, laws.mulAdd y x y]
    _ = (x * x + x * y) + (x * y + y * y) := by rw [laws.mulComm y x]
    _ = (x * x + x * y) + (y * y + x * y) := by rw [laws.addComm (x * y) (y * y)]
    _ = (x * x + y * y) + (x * y + x * y) :=
      swapMiddle laws (x * x) (x * y) (y * y) (x * y)

/-- Two leg squares plus two copies of the dot product. -/
theorem lengthSqPlus (laws : ArithmeticLaws R) (u v : Vec2 R) :
    lengthSq (plus u v) = (lengthSq u + lengthSq v) + (dot u v + dot u v) := by
  change
    (u.x + v.x) * (u.x + v.x) + (u.y + v.y) * (u.y + v.y) =
      ((u.x * u.x + u.y * u.y) + (v.x * v.x + v.y * v.y)) +
        ((u.x * v.x + u.y * v.y) + (u.x * v.x + u.y * v.y))
  rw [squareAdd laws u.x v.x, squareAdd laws u.y v.y]
  rw [swapMiddle laws (u.x * u.x + v.x * v.x) (u.x * v.x + u.x * v.x)
       (u.y * u.y + v.y * v.y) (u.y * v.y + u.y * v.y)]
  rw [swapMiddle laws (u.x * u.x) (v.x * v.x) (u.y * u.y) (v.y * v.y)]
  rw [swapMiddle laws (u.x * v.x) (u.x * v.x) (u.y * v.y) (u.y * v.y)]

/-- The coordinate Pythagorean theorem for two perpendicular displacements. -/
theorem pythagoras (laws : ArithmeticLaws R) (u v : Vec2 R) (rightAngle : dot u v = 0) :
    lengthSq (plus u v) = lengthSq u + lengthSq v := by
  calc
    lengthSq (plus u v) = (lengthSq u + lengthSq v) + (dot u v + dot u v) :=
      lengthSqPlus laws u v
    _ = (lengthSq u + lengthSq v) + (0 + 0) := by rw [rightAngle]
    _ = lengthSq u + lengthSq v := by
      rw [laws.addZero (0 : R), laws.addZero (lengthSq u + lengthSq v)]

def integerLaws : ArithmeticLaws Int where
  addAssoc := Int.add_assoc
  addComm := Int.add_comm
  addZero := Int.add_zero
  mulComm := Int.mul_comm
  mulAdd := Int.mul_add
  addMul := Int.add_mul

/-- The legs of lengths 3 and 4 give a diagonal of squared length 25. -/
theorem threeFourFive : lengthSq (plus (⟨3, 0⟩ : Vec2 Int) ⟨0, 4⟩) = 25 := by
  let u : Vec2 Int := ⟨3, 0⟩
  let v : Vec2 Int := ⟨0, 4⟩
  change lengthSq (plus u v) = 25
  have rightAngle : dot u v = 0 := by decide
  calc
    lengthSq (plus u v) = lengthSq u + lengthSq v := pythagoras integerLaws u v rightAngle
    _ = 25 := by decide

end CoordinatePythagoras

#print axioms CoordinatePythagoras.pythagoras
#print axioms CoordinatePythagoras.threeFourFive
