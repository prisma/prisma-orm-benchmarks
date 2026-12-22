import { config, service } from '@prisma/composer-prisma-cloud/control';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  deploy: config('static-benchmark', {
    static: service({
      install: null,
      build: 'cd ../.. && node_modules/.bin/bun build.mts static',
      start: 'bun dist/server.js',
    }),
  }),
});
