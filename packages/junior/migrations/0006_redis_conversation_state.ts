import type { MigrationV1 } from "@sentry/junior-migrations";

const migration = {
  apiVersion: 1,
  async up(context) {
    return await context.tasks.run("redis-conversation-state-v1");
  },
} satisfies MigrationV1;

export default migration;
