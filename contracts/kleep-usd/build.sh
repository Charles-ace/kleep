#!/usr/bin/env bash
# Build + test the KUSD stand-in token contract. Needs Rust with the
# wasm32v1-none target: rustup target add wasm32v1-none
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.cargo/bin:$PATH"

echo "--- cargo test --release ---"
cargo test --release

echo "--- wasm build ---"
cargo build --target wasm32v1-none --release
ls -l target/wasm32v1-none/release/kleep_usd.wasm
sha256sum target/wasm32v1-none/release/kleep_usd.wasm
