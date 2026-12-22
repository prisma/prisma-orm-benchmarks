import { sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';
import http from 'k6/http';
import { stages } from './stages.js';

const data = new SharedArray('requests', function () {
  // return JSON.parse(open('./data/requests.json'));
  return JSON.parse(open('../data/requests.json')).filter((it) => !it.startsWith('/search'));
});

const host = __ENV.HOST || `http://192.168.31.144:3000`; // drizzle
// const host = `http://192.168.31.144:3001`; // prisma
// const host = `http://192.168.31.144:3002`; // go

export const options = {
  stages,
};

export default function () {
  const params = data[scenario.iterationInTest % data.length];
  const url = `${host}${params}`;
  // const url = `${host}${params}`;

  http.get(url, {
    tags: { name: 'fetch' },
    timeout: '30s',
  });

  sleep(0.075 * (scenario.iterationInTest % 6));
}
