#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

folder=results-compute
services=("$@")
[ ${#services[@]} -eq 0 ] && services=(drizzle pg prisma7 prisma8)
for service in "${services[@]}"; do
  case "$service" in
    drizzle|pg|prisma7|prisma8) ;;
    *) echo "Unknown service: $service (expected drizzle, pg, prisma7 or prisma8)" >&2; exit 1 ;;
  esac
done

echo "==> Deploying to Prisma Compute"
PRISMA_REGION=${PRISMA_REGION:-eu-central-1} pnpm run deploy

deployed=$(pnpm -s prisma deploy list --json)

service_url() {
  node -e '
    const [json, address] = process.argv.slice(1);
    const node = JSON.parse(json).result.nodes.find((n) => n.address === address);
    const url = node?.entities.find((e) => e.url)?.url;
    if (!url) { console.error(`No URL for ${address}`); process.exit(1); }
    console.log(url);
  ' "$deployed" "orm-benchmarks.$1"
}

result_name() {
  case "$1" in
    prisma8) echo prisma-next ;;
    *) echo "$1" ;;
  esac
}

mkdir -p "$folder"

for service in "${services[@]}"; do
  url=$(service_url "$service")
  name=$(result_name "$service")

  echo "==> Waking $service ($url)"
  for _ in $(seq 1 60); do
    curl -sf -o /dev/null "$url/stats" && break
    sleep 1
  done

  echo "==> Benchmarking $service as $name"
  pnpm tsx bench/index --host "$url" --name "$name" --folder "$folder"
done

echo "==> Combining results from $folder into data.json"
pnpm tsx bench/prepare --folder "$folder"

echo "==> Serving the visualization (Ctrl-C to stop)"
node_modules/.bin/bun bench/serve.ts
