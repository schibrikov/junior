import type { MigrationV1 } from "@sentry/junior-migrations";

const migration = {
  apiVersion: 1,
  async up(context) {
    return await context.tasks.run("agent-turn-session-actor-v1");
  },
} satisfies MigrationV1;

export default migration;
