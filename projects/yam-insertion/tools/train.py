"""Train or continue PPO in bounded chunks, saving after complete updates."""
import argparse
import json
from pathlib import Path
import time

import torch
from stable_baselines3 import PPO
from stable_baselines3.common.env_checker import check_env
from stable_baselines3.common.env_util import make_vec_env

from .environment import Insertion, ROOT, SPEC

N_ENVS = 4
ROLLOUT = 512 * N_ENVS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--steps", type=int, default=98304, help="Additional transitions")
    parser.add_argument("--seconds", type=float, default=180, help="Stop between chunks")
    parser.add_argument("--chunk", type=int, default=32768)
    parser.add_argument("--seed", type=int, default=41)
    parser.add_argument("--resume", type=Path)
    parser.add_argument("--out", type=Path, default=ROOT / "models")
    args = parser.parse_args()
    if any(n <= 0 or n % ROLLOUT for n in (args.steps, args.chunk)) or args.seconds <= 0:
        parser.error(f"steps/chunk must be positive multiples of {ROLLOUT}, seconds must be positive")
    torch.set_num_threads(1)
    check_env(Insertion())
    env = make_vec_env(Insertion, n_envs=N_ENVS, seed=args.seed)
    if args.resume:
        metadata = json.loads(args.resume.with_suffix(".json").read_text())
        if metadata["scene_sha256"] != SPEC["sceneSha256"]:
            parser.error("checkpoint scene does not match")
        agent = PPO.load(args.resume, env=env, device="cpu")
        agent.set_random_seed(args.seed)
    else:
        agent = PPO("MlpPolicy", env, device="cpu", seed=args.seed, n_steps=512,
                    batch_size=128, n_epochs=6, learning_rate=3e-4, gamma=.98,
                    policy_kwargs={"net_arch": [32, 32], "log_std_init": -.55})
    args.out.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    initial = agent.num_timesteps
    completed = 0
    while completed < args.steps and time.monotonic() - started < args.seconds:
        count = min(args.chunk, args.steps - completed)
        # A full rollout is the smallest safe stopping boundary.
        while count and time.monotonic() - started < args.seconds:
            agent.learn(ROLLOUT, reset_num_timesteps=False)
            count -= ROLLOUT
            completed += ROLLOUT
        elapsed = time.monotonic() - started
        agent_path = args.out / f"ppo-{agent.num_timesteps:06}"
        temporary = agent_path.with_suffix(".tmp.zip")
        agent.save(temporary)
        temporary.replace(agent_path.with_suffix(".zip"))
        record = {
            "seed": args.seed, "transitions": agent.num_timesteps,
            "initial_transitions": initial, "wall_seconds": round(elapsed, 3),
            "steps_per_second": round(completed / elapsed, 2),
            "scene_sha256": SPEC["sceneSha256"], "resume": args.resume.name if args.resume else None,
            "n_envs": N_ENVS, "rollout": ROLLOUT,
        }
        agent_path.with_suffix(".json").write_text(json.dumps(record, indent=2) + "\n")
        print(json.dumps(record), flush=True)
    env.close()


if __name__ == "__main__":
    main()
