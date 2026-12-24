import { describe, it } from "vitest";

// Cross-tenant isolation tests must be written against a live Supabase project
// once migrations are applied (see docs/database.md). This suite is intentionally
// SKIPPED, not faked: shipping a placeholder that asserts `true` would present an
// untested boundary as tested. Do not treat `npm test` success as evidence of
// tenant isolation.
describe.skip("tenant isolation (requires a live database)", () => {
  it("denies cross-organization access for a user in org A when reading org B data", () => {
    // TODO: create orgs A/B, users in A, records in both, assert denied.
  });

  it("denies cross-outlet access for outlet members", () => {
    // TODO: create outlets A1/A2, user in A1, assert A2 data denied.
  });

  it("requires a verified session before any tenant query", () => {
    // TODO: assert unauthenticated requests are rejected.
  });
});
