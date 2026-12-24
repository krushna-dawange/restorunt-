import { beforeEach, describe, expect, it } from "vitest";
import { asSupabase, makeFakeDb, type FakeDb } from "../helpers/fakeSupabase";
import { createOrganization, getOrganization } from "@/lib/services/orgs";
import { createOutlet, listOutlets, getOutlet, setOutletActive } from "@/lib/services/outlets";
import { createFloor, listDiningAreas } from "@/lib/services/floors";
import { createTable, updateTable, getTable, setTableActive, listTables } from "@/lib/services/tables";
import { generateQrToken, revokeQrToken, regenerateQrToken, lookupQr, getQrForTable } from "@/lib/services/qr";
import { inviteStaff, acceptInvitation, hashInviteToken, listOrgMembers } from "@/lib/services/staff";
import type { CurrentUser } from "@/lib/auth/context";

const owner: CurrentUser = { id: "user-owner", email: "owner@example.com", fullName: "Owner" };
const otherUser: CurrentUser = { id: "user-other", email: "other@example.com", fullName: "Other" };

describe("tenant isolation (service layer, fake DB)", () => {
  let db: FakeDb;
  let service: ReturnType<typeof asSupabase>;

  beforeEach(() => {
    db = makeFakeDb();
    service = asSupabase(db as never);
    // NOTE: asSupabase widens; FakeDb also called through the service layer.
  });

  async function seedOrg(name: string, hospitality: string = "restaurant") {
    const org = await createOrganization(service, owner, {
      name,
      hospitality_type: hospitality as never,
    });
    return org;
  }

  async function seedOutlet(orgId: string, name = "Downtown", code = "DT1") {
    return createOutlet(service, orgId, owner, {
      name,
      code,
      timezone: "Asia/Kolkata",
      currency: "INR",
    });
  }

  describe("organizations", () => {
    it("seeds 9 roles and owner membership on create", async () => {
      const org = await seedOrg("Org One");
      const roles = db.tables["roles"].filter((r) => r.organization_id === org.id);
      expect(roles.length).toBe(9);
      const ownerRole = roles.find((r) => r.name === "Owner");
      expect(ownerRole).toBeTruthy();

      const memberships = db.tables["organization_memberships"].filter(
        (m) => m.organization_id === org.id,
      );
      expect(memberships.length).toBe(1);
      expect(memberships[0].user_id).toBe(owner.id);
      expect(memberships[0].status).toBe("active");

      const ownersRole = await getOrganization(service, org.id);
      expect(ownersRole?.name).toBe("Org One");
    });

    it("rejects a duplicate slug", async () => {
      await seedOrg("Org One");
      await expect(
        createOrganization(service, otherUser, { name: "Org One", slug: "org-one" }),
      ).rejects.toThrow(/already exists/i);
    });
  });

  describe("outlets", () => {
    it("scopes listing to the organization", async () => {
      const org = await seedOrg("Org One");
      const otherOrg = await seedOrg("Org Two");
      await seedOutlet(org.id, "Downtown", "DT1");
      await seedOutlet(otherOrg.id, "Other One", "OO1");

      const outlets = await listOutlets(service, org.id);
      expect(outlets.length).toBe(1);
      expect(outlets[0].name).toBe("Downtown");
    });

    it("returns null for cross-org fetch", async () => {
      const orgA = await seedOrg("Org A");
      const orgB = await seedOrg("Org B");
      const outletB = await seedOutlet(orgB.id, "B Store", "B01");

      const result = await getOutlet(service, orgA.id, outletB.id);
      expect(result).toBeNull();
    });

    it("rejects duplicate outlet codes within an org", async () => {
      const org = await seedOrg("Org One");
      await seedOutlet(org.id, "Downtown", "DT1");
      await expect(
        createOutlet(service, org.id, owner, { name: "Downtown 2", code: "DT1", timezone: "Asia/Kolkata", currency: "INR" }),
      ).rejects.toThrow();
    });

    it("deactivates an outlet", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const updated = await setOutletActive(service, org.id, outlet.id, false);
      expect(updated?.is_active).toBe(false);
    });
  });

  describe("tables", () => {
    it("scopes listing to the outlet", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      await createTable(service, org.id, outlet.id, owner, {
        table_number: "T01",
        seating_capacity: 4,
        shape: "round" as const,
        status: "available" as const,
      });
      const list = await listTables(service, org.id, outlet.id);
      expect(list.length).toBe(1);
      expect(list[0].table_number).toBe("T01");
    });

    it("rejects duplicate table numbers within an outlet", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      await expect(
        createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const }),
      ).rejects.toThrow(/already exists/);
    });

    it("accepts the same table number in a different outlet", async () => {
      const org = await seedOrg("Org One");
      const outlet1 = await seedOutlet(org.id, "First", "FST");
      const outlet2 = await seedOutlet(org.id, "Second", "SEC");
      await createTable(service, org.id, outlet1.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const row = await createTable(service, org.id, outlet2.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      expect(row.id).toBeTruthy();
    });

    it("rejects a floor that belongs to another organization", async () => {
      const orgA = await seedOrg("Org A");
      const orgB = await seedOrg("Org B");
      const outlet = await seedOutlet(orgA.id);
      const outletB = await seedOutlet(orgB.id, "B Store", "B01");
      // Floor for org B via direct seeding.
      const floorB = await createFloor(service, orgB.id, outletB.id, owner, { name: "Basement", code: "B", sort_order: 0 });
      await expect(
        createTable(service, orgA.id, outlet.id, owner, {
          table_number: "T01",
          seating_capacity: 4,
          shape: "round" as const,
          status: "available" as const,
          floor_id: floorB.id,
        }),
      ).rejects.toThrow();
    });

    it("returns null for cross-org table fetch", async () => {
      const orgA = await seedOrg("Org A");
      const orgB = await seedOrg("Org B");
      const outletB = await seedOutlet(orgB.id, "B Store", "B01");
      const table = await createTable(service, orgB.id, outletB.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const result = await getTable(service, orgA.id, table.id);
      expect(result).toBeNull();
    });

    it("deactivates an already-active table", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const table = await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const updated = await setTableActive(service, org.id, table.id, false);
      expect(updated?.is_active).toBe(false);
      expect(updated?.status).toBe("unavailable");
    });

    it("updates the shape and status of an existing table", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const table = await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const updated = await updateTable(service, org.id, table.id, { shape: "rectangle", status: "occupied" });
      expect(updated?.shape).toBe("rectangle");
      expect(updated?.status).toBe("occupied");
    });
  });

  describe("QR tokens", () => {
    it("generates a token for a table, and re-generation yields a fresh token", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const table = await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });

      const first = await generateQrToken(service, org.id, outlet.id, table.id, owner);
      expect(first.token?.token).toBeTruthy();
      expect(first.token?.status).toBe("active");

      const again = await generateQrToken(service, org.id, outlet.id, table.id, owner);
      expect(again.token?.id).toBe(first.token?.id); // idempotent — same active token

      const fresh = await regenerateQrToken(service, org.id, outlet.id, table.id, owner);
      expect(fresh?.token).not.toBe(first.token?.token);

      const old = await getQrForTable(service, org.id, table.id);
      expect(old?.id).toBe(fresh?.id);
      expect(old?.status).toBe("active"); // latest is active
    });

    it("revoking a token makes it invalid for customers", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const table = await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const { token } = await generateQrToken(service, org.id, outlet.id, table.id, owner);

      await revokeQrToken(service, org.id, token!.id, owner);

      const result = await lookupQr(service, outlet.slug, token!.token);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.reason).toBe("revoked");
    });

    it("rejects an unknown token", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id);
      const result = await lookupQr(service, outlet.slug, "a-very-long-unknown-token-string-12345");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.reason).toBe("not_found");
    });

    it("rejects a token belonging to a different outlet slug", async () => {
      const org = await seedOrg("Org One");
      const outlet = await seedOutlet(org.id, "Downtown", "DT1");
      const otherOutlet = await seedOutlet(org.id, "Far", "FAR");
      const table = await createTable(service, org.id, outlet.id, owner, { table_number: "T01", seating_capacity: 4, shape: "round" as const, status: "available" as const });
      const { token } = await generateQrToken(service, org.id, outlet.id, table.id, owner);

      const result = await lookupQr(service, otherOutlet.slug, token!.token);
      expect(result.ok).toBe(false);
    });
  });

  describe("invitations", () => {
    it("stores only a hash of the invite token", async () => {
      const org = await seedOrg("Org One");
      const result = await inviteStaff(service, org.id, owner, {
        email: "member@example.com",
        role_id: null,
        outlet_id: null,
        expires_hours: 24,
      });

      const invites = db.tables["invitations"].filter((i) => i.organization_id === org.id);
      expect(invites.length).toBe(1);
      expect(invites[0].token_hash).toBe(hashInviteToken(result.rawToken));
      expect(invites[0].token_hash).not.toBe(result.rawToken);
    });

    it("rejects a duplicate pending invitation for the same email", async () => {
      const org = await seedOrg("Org One");
      await inviteStaff(service, org.id, owner, {
        email: "member@example.com",
        role_id: null,
        outlet_id: null,
        expires_hours: 24,
      });
      await expect(
        inviteStaff(service, org.id, owner, {
          email: "member@example.com",
          role_id: null,
          outlet_id: null,
          expires_hours: 24,
        }),
      ).rejects.toThrow(/already exists|already pending|pending invitation/i);
    });

    it("acceptance requires matching email", async () => {
      const org = await seedOrg("Org One");
      const result = await inviteStaff(service, org.id, owner, {
        email: "member@example.com",
        role_id: null,
        outlet_id: null,
        expires_hours: 24,
      });

      const wrongUser = { ...owner, id: "user-stranger", email: "stranger@example.com" };
      const rejected = await acceptInvitation(service, wrongUser, result.rawToken);
      expect(rejected.ok).toBe(false);

      const rightUser = { ...owner, id: "user-member", email: "member@example.com" };
      const accepted = await acceptInvitation(service, rightUser, result.rawToken);
      expect(accepted.ok).toBe(true);

      const memberships = db.tables["organization_memberships"].filter(
        (m) => m.organization_id === org.id && m.user_id === rightUser.id,
      );
      expect(memberships.length).toBe(1);
      expect(memberships[0].status).toBe("active");
    });

    it("is idempotent: accepting twice does not create two memberships", async () => {
      const org = await seedOrg("Org One");
      const result = await inviteStaff(service, org.id, owner, {
        email: "member@example.com",
        role_id: null,
        outlet_id: null,
        expires_hours: 24,
      });
      const rightUser = { ...owner, id: "user-member", email: "member@example.com" };
      await acceptInvitation(service, rightUser, result.rawToken);

      // Second acceptance of the same token — already accepted.
      const second = await acceptInvitation(service, rightUser, result.rawToken);
      expect(second.ok).toBe(false);

      const memberships = db.tables["organization_memberships"].filter(
        (m) => m.organization_id === org.id && m.user_id === rightUser.id,
      );
      expect(memberships.length).toBe(1);
    });

    it("rejects role ids from another organization", async () => {
      const orgA = await seedOrg("Org A");
      const orgB = await seedOrg("Org B");
      const roleB = db.tables["roles"].find((r) => r.organization_id === orgB.id);
      await expect(
        inviteStaff(service, orgA.id, owner, {
          email: "member@example.com",
          role_id: roleB?.id ?? null,
          outlet_id: null,
          expires_hours: 24,
        }),
      ).rejects.toThrow();
    });
  });

  describe("staff listing", () => {
    it("lists only org-scoped members with roles resolved", async () => {
      const org = await seedOrg("Org One");
      const otherOrg = await seedOrg("Org Two");
      const listed = await listOrgMembers(service, org.id);
      expect(listed.length).toBe(1);
      expect(listed[0].user_id).toBe(owner.id);
      expect(listed[0].role_name).toBe("Owner");
    });
  });
});
