/* Create the first owner account.
 *
 *   ADMIN_BOOTSTRAP_TOKEN=... APP_ENCRYPTION_KEY=... npm run admin:bootstrap -- \
 *     --username owner --name "Owner" --password 'a-long-passphrase!'
 *
 * Deliberately NOT a web-only flow: the token is compared in constant time, the
 * command refuses to run when any administrator already exists, and the account
 * is created without an authenticator — the owner must enrol TOTP at first
 * sign-in before the panel unlocks.
 */
import { getResolved } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { bootstrapOwner, hasAnyAdmin } from "../src/lib/admin/auth";
import { config } from "../src/lib/env";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  if (!config.bootstrapToken) {
    console.error("ADMIN_BOOTSTRAP_TOKEN is not set. Refusing to create an owner account.");
    process.exit(1);
  }
  if (!config.encryptionKey) {
    console.error("APP_ENCRYPTION_KEY is not set, so TOTP secrets cannot be encrypted. Enrolment would be impossible.");
    process.exit(1);
  }

  const { runner } = await getResolved();
  await runMigrations(runner);
  if (await hasAnyAdmin()) {
    console.error("An administrator already exists. Use the panel (or a database migration) to add more accounts.");
    await runner.close();
    process.exit(1);
  }

  const username = arg("username");
  const name = arg("name");
  const password = arg("password");
  if (!username || !name || !password) {
    console.error("Usage: npm run admin:bootstrap -- --username <user> --name <display name> --password '<password>'");
    await runner.close();
    process.exit(1);
  }

  const result = await bootstrapOwner({
    token: config.bootstrapToken,
    username,
    displayName: name,
    password,
    email: arg("email"),
  });
  await runner.close();

  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log(result.message);
  console.log("Next: sign in at /rstmc/login and enrol an authenticator when prompted.");
}

main().catch((error) => {
  console.error("bootstrap failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
