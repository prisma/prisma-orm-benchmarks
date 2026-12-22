import concurrently from 'concurrently';
import fs from 'fs';
import { parseArgs } from 'util';

// const host = `http://192.168.31.144:3000`; // drizzle
// const host = `http://192.168.31.144:3001`; // prisma
// const host = `http://192.168.31.144:3002`; // go

const {
  values: { host, name, folder, script },
} = parseArgs({
  args: process.argv,
  options: {
    host: {
      type: 'string',
    },
    name: {
      type: 'string',
    },
    folder: {
      type: 'string',
      default: 'results',
    },
    script: {
      type: 'string',
      default: 'bench/bench.js',
    },
  },
  strict: true,
  allowPositionals: true,
});

if (!host) {
  throw new Error('host is required');
}

if (!name) {
  throw new Error('name is required');
}

if (!folder) {
  throw new Error('folder is required');
}

fs.mkdirSync(folder, { recursive: true });

const { result } = concurrently(
  [
    { command: `tsx bench/cpu-usage.ts --host ${host} --name ${name} --folder ${folder}`, name: 'cpu-usage' },
    {
      command: `sleep 1 && k6 run -e HOST=${host} ${script} --out csv=${folder}/${name}.csv && duckdb :memory: "COPY (SELECT * FROM '${folder}/${name}.csv') TO '${folder}/${name}.parquet' (FORMAT 'parquet');" && rm ${folder}/${name}.csv`,
      name: 'bench',
    },
  ],
  {
    prefix: 'name',
    killOthers: ['success'],
  },
);
result.then(
  () => console.log('All done!'),
  (closeEvents) => {
    // When killOthers terminates a process, concurrently rejects with close events.
    // The bench command finishing (success) kills cpu-usage, which may exit with
    // a non-zero code due to in-flight fetch requests being aborted. That's expected.
    const benchEvent = closeEvents.find((e: { command: { name: string } }) => e.command.name === 'bench');
    if (benchEvent && benchEvent.exitCode === 0) {
      console.log('All done!');
      return;
    }
    console.error('Benchmark failed:', closeEvents);
    process.exit(1);
  },
);
