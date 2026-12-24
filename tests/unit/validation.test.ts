import { describe, expect, it } from "vitest";
import {
  slugify,
  organizationSchema,
  outletSchema,
  floorSchema,
  tableSchema,
  invitationSchema,
  TABLE_SHAPES,
} from "@/lib/validation/schemas";
import { isValidTokenFormat, buildQrUrl } from "@/lib/qr/token";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("The Golden Fork")).toBe("the-golden-fork");
  });
  it("strips invalid characters", () => {
    expect(slugify("  Café & Bar!  ")).toBe("caf-bar");
  });
  it("truncates to 60 characters", () => {
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(60);
  });
});

describe("organizationSchema", () => {
  it("accepts a minimal valid org", () => {
    const parsed = organizationSchema.parse({ name: "The Golden Fork" });
    expect(parsed.name).toBe("The Golden Fork");
  });

  it("rejects a too-short name", () => {
    expect(() => organizationSchema.parse({ name: "x" })).toThrow();
  });

  it("rejects an invalid hospitality type", () => {
    expect(() =>
      organizationSchema.parse({ name: "House", hospitality_type: "spaceship" as never }),
    ).toThrow();
  });

  it("lowercases an email", () => {
    const parsed = organizationSchema.parse({ name: "House", email: "ADMIN@Example.COM" });
    expect(parsed.email).toBe("admin@example.com");
  });
});

describe("outletSchema", () => {
  it("accepts a valid outlet", () => {
    const parsed = outletSchema.parse({
      name: "Downtown",
      code: "DT1",
      timezone: "Asia/Kolkata",
      currency: "INR",
    });
    expect(parsed.code).toBe("DT1");
  });

  it("rejects a 5-letter currency", () => {
    expect(() =>
      outletSchema.parse({ name: "Downtown", code: "DT1", timezone: "Asia/Kolkata", currency: "INRX" }),
    ).toThrow();
  });

  it("rejects a slug with invalid characters", () => {
    expect(() =>
      outletSchema.parse({ name: "Downtown", code: "DT1", timezone: "Asia/Kolkata", currency: "INR", slug: "NO!!SLUG" }),
    ).toThrow();
  });
});

describe("tableSchema", () => {
  it("defaults status to available", () => {
    const parsed = tableSchema.parse({ table_number: "T01", seating_capacity: 4 });
    expect(parsed.status).toBe("available");
  });

  it("coerces seating capacity strings to numbers", () => {
    const parsed = tableSchema.parse({ table_number: "T01", seating_capacity: "6" });
    expect(parsed.seating_capacity).toBe(6);
  });

  it("rejects seating over 50", () => {
    expect(() =>
      tableSchema.parse({ table_number: "T01", seating_capacity: 51 }),
    ).toThrow();
  });

  it("rejects an invalid shape", () => {
    expect(() =>
      tableSchema.parse({ table_number: "T01", seating_capacity: 4, shape: "hexagon" as never }),
    ).toThrow();
  });

  it("rejects a table number with invalid characters", () => {
    expect(() =>
      tableSchema.parse({ table_number: "T 0!", seating_capacity: 4 }),
    ).toThrow();
  });

  it("exposes exactly the supported shapes", () => {
    expect(TABLE_SHAPES).toContain("rectangle");
    expect(TABLE_SHAPES).toContain("booth");
    expect(TABLE_SHAPES).not.toContain("hexagon");
  });

  it("accepts all documented status values", () => {
    for (const status of ["available", "occupied", "reserved", "running", "billing", "cleaning", "unavailable"] as const) {
      const parsed = tableSchema.parse({ table_number: "T01", seating_capacity: 4, status });
      expect(parsed.status).toBe(status);
    }
  });
});

describe("invitationSchema", () => {
  it("normalizes email to lowercase", () => {
    const parsed = invitationSchema.parse({ email: "Staff@Example.COM" });
    expect(parsed.email).toBe("staff@example.com");
  });

  it("defaults expiry to 72 hours", () => {
    const parsed = invitationSchema.parse({ email: "staff@example.com" });
    expect(parsed.expires_hours).toBe(72);
  });

  it("rejects expiry over 168 hours", () => {
    expect(() => invitationSchema.parse({ email: "staff@example.com", expires_hours: 200 })).toThrow();
  });
});

describe("QR token format", () => {
  it("accepts a URL-safe base64 string", () => {
    expect(isValidTokenFormat("abcDEF123_-".repeat(3).slice(0, 24))).toBe(true);
  });

  it("rejects too-short tokens", () => {
    expect(isValidTokenFormat("short")).toBe(false);
  });

  it("rejects tokens with unsafe characters", () => {
    expect(isValidTokenFormat("abc def! @#$%^&*()1234567890abcdef")).toBe(false);
  });
});

describe("buildQrUrl", () => {
  it("builds a customer URL without internal ids", () => {
    expect(buildQrUrl("https://app.example.com/", "downtown", "token-abc")).toBe(
      "https://app.example.com/q/downtown/token-abc",
    );
  });

  it("encodes URL components", () => {
    expect(buildQrUrl("https://app.example.com", "down town", "tok/en")).toBe(
      "https://app.example.com/q/down%20town/tok%2Fen",
    );
  });
});
