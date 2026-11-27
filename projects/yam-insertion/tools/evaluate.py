"""Evaluate matched offsets, then export the actor and native parity fixtures."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy.stats import qmc
from stable_baselines3 import PPO
import torch

from .environment import Insertion, ROOT, SPEC, spiral


class Actor(torch.nn.Module):
    def __init__(self, policy):
        super().__init__()
        self.policy = policy

    def forward(self, obs):
        latent = self.policy.mlp_extractor.forward_actor(obs)
        return self.policy.action_net(latent)


def run(env, method, offset, agent, capture=False):
    obs, _ = env.reset(options={"offset": offset})
    trace = []
    for tick in range(SPEC["horizon"]):
        if method == "ppo":
            action, _ = agent.predict(obs, deterministic=True)
        elif method == "spiral":
            action = spiral(tick)
        else:
            action = np.zeros(2)
        next_obs, _, success, timeout, result = env.step(action)
        if capture:
            trace.append(dict(obs=obs.tolist(), action=action.tolist(), **result))
        obs = next_obs
        if success or timeout:
            break
    row = {k: result[k] for k in ("success", "depth_mm", "error_mm", "peak_load_n")}
    return dict(offset=offset, ticks=tick + 1, **row), trace


def write(path, value):
    path.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkpoint", type=Path)
    parser.add_argument("--out", type=Path, default=ROOT)
    args = parser.parse_args()
    checkpoint = args.checkpoint
    info = json.loads(checkpoint.with_suffix(".json").read_text())
    if info["scene_sha256"] != SPEC["sceneSha256"]:
        parser.error("checkpoint scene does not match")
    torch.set_num_threads(1)
    agent = PPO.load(checkpoint, device="cpu")
    env = Insertion()
    methods = ("straight", "spiral", "ppo")
    data = {key: [] for key in methods}
    # Fixed before training, with fresh continuous offsets and identical reset for all methods.
    offsets = ((qmc.Halton(2, scramble=True, seed=7901).random(48) * 2 - 1) * .008).tolist()
    for offset in offsets:
        for method in methods:
            row, _ = run(env, method, offset, agent)
            data[method].append(row)
    summary = {key: dict(successes=sum(r["success"] for r in rows), trials=len(rows),
                         median_peak_load_n=round(float(np.median([r["peak_load_n"] for r in rows])), 3))
               for key, rows in data.items()}
    ppo = data["ppo"]
    scripted = data["spiral"]
    summary["paired"] = dict(
        ppo_only=sum(p["success"] and not s["success"] for p, s in zip(ppo, scripted)),
        spiral_only=sum(s["success"] and not p["success"] for p, s in zip(ppo, scripted)),
    )

    args.out.mkdir(parents=True, exist_ok=True)
    for name in ("models", "results"):
        (args.out / name).mkdir(exist_ok=True)
    actor_path = args.out / "models/actor.onnx"
    torch.onnx.export(Actor(agent.policy).eval(), torch.zeros(1, 8), actor_path,
                      input_names=["observation"], output_names=["action"], opset_version=17,
                      dynamo=False)
    report = dict(summary=summary, rows=data, training=info,
                  checkpoint_sha256=hashlib.sha256(checkpoint.read_bytes()).hexdigest(),
                  actor_sha256=hashlib.sha256(actor_path.read_bytes()).hexdigest())
    write(args.out / "results/evaluation.json", report)
    write(args.out / "results/summary.json", dict(**summary, training_steps=info["transitions"]))

    examples, traces, golden = {}, {}, []
    cases = dict(SPEC["standardCases"])
    # A labeled illustration selected after evaluation, never used to select weights.
    recovery = next((p["offset"] for p, s, d in zip(ppo, scripted, data["straight"])
                     if p["success"] and not s["success"] and not d["success"]), None)
    if recovery is not None:
        cases["recovery"] = recovery
    for name, offset in cases.items():
        examples[name] = {}
        for method in methods:
            row, trace = run(env, method, offset, agent, capture=True)
            examples[name][method] = row
            traces[f"{name}:{method}"] = trace
            if method == "ppo":
                for i in [0, min(8, len(trace) - 1), len(trace) - 1]:
                    golden.append(dict(tick=i, **{k: trace[i][k] for k in ("obs", "action", "actuators")}))
    write(args.out / "results/browser-fixtures.json", dict(golden=golden, cases=examples))
    compressed = gzip.compress(json.dumps(traces, separators=(",", ":")).encode(), mtime=0)
    (args.out / "results/example-traces.json.gz").write_bytes(compressed)
    print(json.dumps(dict(summary=summary, examples=examples), indent=2))


if __name__ == "__main__":
    main()
