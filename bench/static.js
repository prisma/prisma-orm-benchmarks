import { sleep } from 'k6';
import { scenario } from 'k6/execution';
import http from 'k6/http';
import { stages } from './stages.js';

const host = __ENV.HOST;

export const options = {
  stages,
};

export default function () {
  http.get(`${host}/`, {
    tags: { name: 'fetch' },
    timeout: '30s',
  });

  sleep(0.075 * (scenario.iterationInTest % 6));
}
