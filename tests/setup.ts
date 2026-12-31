/** Shared env for tests: in-memory database, deterministic secrets. */
process.env.NODE_ENV = "test";
process.env.PGLITE_DATA_DIR = "memory://";
process.env.SEED_DEMO_DATA = "true";
process.env.RUN_MIGRATIONS_ON_BOOT = "true";
process.env.NEXT_PUBLIC_SITE_URL = "https://unheard.example";
process.env.APP_SECRET = "test-secret-key-that-is-long-enough-for-tests";
process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
process.env.ADMIN_BOOTSTRAP_TOKEN = "bootstrap-token-for-tests-1234";
