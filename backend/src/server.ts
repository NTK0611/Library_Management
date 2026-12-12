import { app } from './app';
import { prisma } from './database/prisma.client';
import { env } from './config/env.config';
import { startCronJobs } from './jobs';

async function start(): Promise<void> {
  await prisma.$connect();
  startCronJobs();
  app.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
    console.log(`Swagger UI available at http://localhost:${env.port}/api-docs`);
  });
}

start().catch(async (error) => {
  console.error('Unable to start server', error);
  await prisma.$disconnect();
  process.exit(1);
});

