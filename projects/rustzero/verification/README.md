# RustZero proofs

The game uses `kernels.rs` directly from its Rust library. Anneal independently captures
the same file in its dependency-free Linux scalar profile.

- `next_visit_count` uses normal Rust addition. The captured unchecked-overflow
  configuration returns the 32-bit modular result. Lean proves that below the
  stated bound this equals ordinary addition, and that applying it to the edge
  and node preserves their order.
- `policy_index` returns the move's logit index. Lean proves bounds and recovers
  both components by division and remainder. This implies injectivity.
- The check covers the scalar function bodies and the stated preconditions.
  Rust tests cover search call sites. Browser checks cover the compiled WASM and Worker.

Run from the RustZero directory on x86-64 Linux:

```sh
cargo install --locked cargo-anneal@0.2.0-alpha.16
cargo anneal setup
bash verification/check.sh "$PWD/target/anneal"
```

The check saves an Anneal receipt and requires each of two deliberately changed
functions to fail when checked against the original proof. The website deployment
builds the browser runtime from the same commit and runs the existing parity and Worker tests.
