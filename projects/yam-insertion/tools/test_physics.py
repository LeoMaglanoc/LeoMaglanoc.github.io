"""Mechanical checks that run independently of PPO and its reward."""
import unittest

import numpy as np

from .environment import Insertion, ORIGIN, SPEC
from .evaluate import run


class PhysicsTests(unittest.TestCase):
    def setUp(self):
        self.env = Insertion()

    def test_centered_seats(self):
        row, _ = run(self.env, "straight", [0., 0.], None)
        self.assertTrue(row["success"])
        self.assertGreaterEqual(row["depth_mm"], SPEC["depth"] * 1000)

    def test_rim_prevents_insertion(self):
        row, _ = run(self.env, "straight", SPEC["standardCases"]["edge"], None)
        self.assertFalse(row["success"])
        self.assertGreater(row["peak_load_n"], 1.)
        self.assertLess(row["depth_mm"], 1.)

    def test_collision_negative_control(self):
        for suffix in ("north", "south", "east", "west"):
            geom = self.env.model.geom("wall_" + suffix)
            geom.contype[:] = geom.conaffinity[:] = 0
        row, _ = run(self.env, "straight", SPEC["standardCases"]["edge"], None)
        self.assertFalse(row["success"])
        self.assertGreater(row["depth_mm"], 8.)
        self.assertEqual(row["peak_load_n"], 0.)

    def test_oracle_rejects_partial_seating_and_floor_penetration(self):
        self.env.reset(options={"offset": [0., 0.]})
        site = self.env.data.site_xpos[self.env.site]
        site[:] = [*ORIGIN[:2], SPEC["rim"] - .004]
        self.assertFalse(self.env.seating()[0])
        site[2] = SPEC["floor"] - .001
        self.assertFalse(self.env.seating()[0])

    def test_every_target_respects_joint_limits(self):
        bounds = self.env.model.actuator_ctrlrange[:6]
        for sign in (-1, 1):
            self.env.reset(seed=7)
            for x in (-1, 1):
                for _ in range(25):
                    _, _, _, _, row = self.env.step(np.array([x, sign]))
                    self.assertTrue(np.all(bounds[:, 0] <= row["actuators"]))
                    self.assertTrue(np.all(bounds[:, 1] >= row["actuators"]))


if __name__ == "__main__":
    unittest.main()
