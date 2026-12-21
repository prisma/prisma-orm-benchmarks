import cluster from 'node:cluster';
import os from 'node:os';

type Fetch = (request: Request) => Response | Promise<Response>;

export async function serveCluster(
  defaultPort: number,
  createFetch: () => Fetch | Promise<Fetch>,
): Promise<void> {
  const port = Number(process.env.PORT ?? defaultPort);

  if (cluster.isPrimary) {
    const workers = os.cpus().length;
    console.log(`Primary ${process.pid} is running, forking ${workers} workers`);
    for (let i = 0; i < workers; i++) {
      cluster.fork();
    }
    cluster.on('exit', (worker) => {
      console.log(`worker ${worker.process.pid} died`);
    });
    return;
  }

  const fetch = await createFetch();
  Bun.serve({ fetch, port, hostname: '0.0.0.0', reusePort: true });
  console.log(`Worker ${process.pid} listening on port ${port}`);
}
