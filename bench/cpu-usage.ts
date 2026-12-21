import fs from 'fs';
import { parseArgs } from 'util';

const {
  values: { host, name, folder },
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

const filename = `${folder}/cpu-usage-${name}.csv`;

fs.writeFileSync(filename, 'core1,core2,core3,core4,timestamp\n', {
  flag: 'w', // 'w' means create a new file only if it does not exist
});

async function withRetries<T>(fn: () => Promise<T>, retries = 5): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === retries) throw err;
    }
  }

  throw lastError;
}

setInterval(() => {
  withRetries(() => fetch(`${host}/stats`))
    .then((res) => res.json() as Promise<number[]>)
    .then((data) => {
      if (data.length === 0 || data.some((core) => core === null)) {
        return;
      }

      const cores = [0, 1, 2, 3].map((i) => data[i] ?? '');
      fs.appendFileSync(filename, `${cores.join(',')},${new Date().getTime()}\n`);
    })
    .catch(() => {});
}, 200);
