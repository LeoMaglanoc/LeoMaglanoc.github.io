#!/usr/bin/env bash
set -euo pipefail

output="$(realpath -m "${1:?pass an output directory for the receipt and mutation logs}")"
mkdir -p "$output"
cd "$(dirname "$0")"
cargo anneal verify --request request.json --receipt-out "$output/receipt.json"

# Change only the compiled function. Keep the claim and proof untouched.
mutant="$(mktemp -d)"
trap 'rm -rf "$mutant"' EXIT
cp request.json Spec.lean Proof.lean "$mutant/"
reject_mutant() {
  local name="$1" from="$2" to="$3" status=0
  sed "s/$from/$to/" kernels.rs > "$mutant/kernels.rs"
  cmp -s kernels.rs "$mutant/kernels.rs" && { echo "Mutation did not change $name"; exit 1; }
  cargo anneal verify --request "$mutant/request.json" >"$output/$name.log" 2>&1 || status=$?
  if [[ "$status" != 1 ]]; then
    cat "$output/$name.log"
    echo "Expected a proof failure for $name; got exit $status" >&2
    exit 1
  fi
}
reject_mutant visit-increment 'count + 1' 'count + 2'
reject_mutant policy-index 'square \* 3' 'square * 4'
