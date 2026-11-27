"""Headless environment for one near-contact YAM insertion phase."""
import json
from pathlib import Path

import gymnasium as gym
import mujoco as mj
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SPEC = json.loads((ROOT / "contract.json").read_text())
ORIGIN = np.array(SPEC["origin"])
IK = np.array(SPEC["ik"])
HOME = np.array(SPEC["home"])
OFFSET_LIMIT = .008


def spiral(tick):
    radius = min(1., tick / (SPEC["horizon"] - 1))
    phase = tick * .25
    return radius * np.array([np.cos(phase), np.sin(phase)])


class Insertion(gym.Env):
    def __init__(self):
        assets_dir = ROOT.parent / "yam-sandbox/scene"
        assets = {p: (assets_dir / p).read_bytes() for p in SPEC["assets"]}
        self.model = mj.MjModel.from_xml_string(
            (ROOT / "scene/insertion.xml").read_text(), assets
        )
        self.data = mj.MjData(self.model)
        self.qidx = [self.model.joint(n).qposadr.item() for n in SPEC["arm"]]
        self.site = self.model.site("peg_tip").id
        self.fixture = self.model.body("fixture").id
        self.force_address = self.model.sensor("peg_normal").adr.item()
        self.action_space = gym.spaces.Box(-1, 1, (2,), dtype=np.float32)
        self.observation_space = gym.spaces.Box(-5, 5, (8,), dtype=np.float32)

    def observe(self):
        relative = self.data.site_xpos[self.site] - ORIGIN
        return np.clip(np.array([
            relative[0] / SPEC["xyScale"], relative[1] / SPEC["xyScale"],
            relative[2] / SPEC["zTravel"], self.force / SPEC["forceScale"],
            *self.action, self.tick / SPEC["horizon"], self.previous_force / SPEC["forceScale"],
        ], dtype=np.float32), -5, 5)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        options = options or {}
        self.offset = np.array(options["offset"] if "offset" in options else
                               self.np_random.uniform(-OFFSET_LIMIT, OFFSET_LIMIT, size=2))
        self.model.body_pos[self.fixture, :2] = ORIGIN[:2] + self.offset
        mj.mj_resetData(self.model, self.data)
        self.data.qpos[self.qidx] = HOME
        self.data.ctrl[:6] = HOME
        for side, sign in (("left", 1), ("right", -1)):
            self.data.joint(f"left_{side}_finger").qpos[0] = sign * .032
        self.data.actuator("left_gripper").ctrl[0] = .032
        mj.mj_forward(self.model, self.data)
        self.tick = self.dwell = 0
        self.force = self.previous_force = self.peak_load = 0.
        self.action = np.zeros(2)
        return self.observe(), {}

    def seating(self):
        tip = self.data.site_xpos[self.site]
        axis = self.data.site_xmat[self.site, [2, 5, 8]]
        relative = tip[:2] - self.model.body_pos[self.fixture, :2]
        depth = SPEC["rim"] - tip[2]
        error = float(max(np.max(np.abs(relative)),
                          np.max(np.abs(relative + depth * axis[:2] / min(-.5, axis[2])))))
        seated = (depth >= SPEC["depth"] and tip[2] >= SPEC["floor"] - .00025
                  and error <= SPEC["radialSlack"] + .00005
                  and axis[2] <= -np.cos(SPEC["maxTilt"]))
        return seated, depth, error

    def step(self, action):
        self.previous_force = self.force
        self.action = np.clip(action, -1, 1)
        target = np.r_[self.action * SPEC["xyScale"],
                       -min(SPEC["zTravel"], (self.tick + 1) * SPEC["descendPerTick"])]
        self.data.ctrl[:6] = HOME + IK @ target
        for _ in range(SPEC["substeps"]):
            mj.mj_step(self.model, self.data)
            self.force = float(self.data.sensordata[self.force_address])
            self.peak_load = max(self.peak_load, self.force)
        # Refresh site position after integrating the last substep.
        mj.mj_kinematics(self.model, self.data)
        self.tick += 1
        seated, depth, error = self.seating()
        self.dwell = self.dwell + 1 if seated else 0
        success = bool(self.dwell >= SPEC["dwell"])
        timeout = self.tick >= SPEC["horizon"] and not success
        # Privileged shaping affects training only. The actor gets the public observation.
        reward = (1.0 * np.clip(depth / SPEC["zTravel"], -1, 1)
                  - 1.5 * min(error / SPEC["xyScale"], 2)
                  - .02 * min(self.force, 10.) + (12. if success else 0.))
        return self.observe(), float(reward), success, timeout, {
            "success": success, "depth_mm": 1000 * depth, "error_mm": 1000 * error,
            "peak_load_n": self.peak_load, "load_n": self.force,
            "actuators": self.data.ctrl[:6].tolist(), "tip": self.data.site_xpos[self.site].tolist(),
        }
