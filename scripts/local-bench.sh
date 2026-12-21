#!/usr/bin/env bash
set -euo pipefail
set -m

cd "$(dirname "$0")/.."

required_node_major=26
folder=results
container=drizzle-benchmarks-pg2
export DATABASE_URL=${DATABASE_URL:-postgres://postgres:postgres@localhost:15435/postgres}

node_major=$(node -p 'process.versions.node.split(".")[0]')
if [ "$node_major" != "$required_node_major" ]; then
  echo "Node.js $required_node_major is required, found $(node --version); run inside nix develop" >&2
  exit 1
fi

services=("$@")
[ ${#services[@]} -eq 0 ] && services=(drizzle pg prisma7 prisma8)
for service in "${services[@]}"; do
  case "$service" in
    drizzle|pg|prisma7|prisma8) ;;
    *) echo "Unknown service: $service (expected drizzle, pg, prisma7 or prisma8)" >&2; exit 1 ;;
  esac
done

port_of() {
  case "$1" in
    drizzle) echo 3000 ;;
    prisma7) echo 3001 ;;
    prisma8) echo 3002 ;;
    pg) echo 3003 ;;
  esac
}

entry_of() {
  case "$1" in
    drizzle) echo src/drizzle-server-node.ts ;;
    prisma7) echo src/prisma-server-node.ts ;;
    prisma8) echo src/prisma8-server-node.mts ;;
    pg) echo src/pg-server-node.ts ;;
  esac
}

server_pid=
stop_server() {
  if [ -n "$server_pid" ]; then
    kill -TERM -- "-$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
    server_pid=
  fi
}
trap stop_server EXIT
trap 'exit 130' INT TERM

if [ -z "$(docker ps -q -f "name=^${container}$")" ]; then
  echo "==> Starting PostgreSQL in Docker"
  pnpm start:docker
else
  echo "==> PostgreSQL container $container is already running"
fi

echo "==> Seeding the database"
pnpm start:seed

if [ ! -f data/requests.json ]; then
  echo "==> Generating the request list"
  pnpm start:generate
fi

if [ ! -d src/generated/prisma ]; then
  echo "==> Generating the Prisma 7 client"
  pnpm prepare:prisma
fi

mkdir -p "$folder"

for service in "${services[@]}"; do
  port=$(port_of "$service")
  url="http://localhost:$port"

  if curl -s -o /dev/null "$url"; then
    echo "Port $port is already in use; stop whatever listens on it first" >&2
    exit 1
  fi

  echo "==> Starting $service on port $port with Node.js $(node --version)"
  node_modules/.bin/tsx "$(entry_of "$service")" &
  server_pid=$!

  ready=
  for _ in $(seq 1 60); do
    if curl -sf -o /dev/null "$url/stats"; then
      ready=1
      break
    fi
    sleep 1
  done
  if [ -z "$ready" ]; then
    echo "$service did not respond on $url/stats within 60s" >&2
    exit 1
  fi

  echo "==> Benchmarking $service"
  pnpm tsx bench/index --host "$url" --name "$service" --folder "$folder"

  echo "==> Stopping $service"
  stop_server
done

echo "==> Combining results from $folder into data.json"
pnpm tsx bench/prepare --folder "$folder"

echo "==> Serving the visualization (Ctrl-C to stop)"
pnpm tsx bench/serve.ts
