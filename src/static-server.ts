import { Hono } from 'hono';
import { serveCluster } from './bun-cluster';
import cpuUsage from './cpu-usage';

const app = new Hono();
app.route('', cpuUsage);

app.get('/', (c) => c.text('Hello, world!'));

serveCluster(3004, () => app.fetch);
