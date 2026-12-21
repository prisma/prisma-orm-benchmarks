import 'dotenv/config';
import { config, prismaPostgres, service, urlVariableName } from '@prisma/composer-prisma-cloud/control';
import { defineConfig as definePostgresConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

const bunService = (name: string, prebuild?: string) => ({
  [`${name}Db`]: prismaPostgres({ migrate: 'node_modules/.bin/tsx src/seed.ts', dir: '.' }),
  [name]: service({
    dir: `./compute/${name}`,
    install: null,
    build: [`cd ../..`, prebuild, `node_modules/.bin/bun build.mts ${name}`].filter(Boolean).join(' && '),
    start: `DATABASE_URL=$${urlVariableName(`${name}Db`)} bun dist/server.js`,
  }),
});

export default definePrismaConfig({
  orm: definePostgresConfig({
    contract: 'src/prisma-next-contract.prisma',
    output: 'src/generated/prisma8',
    db: {
      connection: process.env['DATABASE_URL'],
    },
  }),
  deploy: config('orm-benchmarks', {
    ...bunService('drizzle'),
    ...bunService('pg'),
    ...bunService('prisma7', '{ test -f src/generated/prisma/client.ts || node_modules/.bin/prisma7 generate --schema src/schema.prisma; }'),
    ...bunService('prisma8'),
  }),
});
