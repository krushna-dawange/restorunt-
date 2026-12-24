import { z } from "zod";

export const slugify = (input: string): string =>
  input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);

export const slugSchema = z
  .string()
  .min(2, "Slug must be at least 2 characters")
  .max(60, "Slug must be at most 60 characters")
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Slug may contain lowercase letters, numbers and hyphens only");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const passwordSchema = z.string().min(12, "Password must be at least 12 characters").max(128);

export const hospitalityTypes = [
  "restaurant",
  "cafe",
  "bakery",
  "fine_dining",
  "quick_service",
  "cloud_kitchen",
  "hotel",
  "resort",
  "bar_lounge",
  "catering",
  "food_court",
  "other",
] as const;

export const organizationSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters").max(120),
  slug: slugSchema.optional(),
  legal_name: z.string().trim().max(160).optional().or(z.literal("")),
  hospitality_type: z.enum(hospitalityTypes).optional(),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  postal_code: z.string().trim().max(20).optional().or(z.literal("")),
  country: z.string().trim().max(120).optional().or(z.literal("")),
});

export const organizationUpdateSchema = organizationSchema.partial();

export const outletSchema = z.object({
  name: z.string().trim().min(2, "Outlet name must be at least 2 characters").max(120),
  slug: slugSchema.optional(),
  code: z
    .string()
    .trim()
    .min(2, "Outlet code must be at least 2 characters")
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, "Outlet code may contain letters, numbers, dash and underscore only"),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  timezone: z.string().trim().min(1, "Timezone is required").max(60),
  currency: z.string().trim().length(3, "Currency must be a 3-letter code"),
  operating_hours: z.record(z.string(), z.string()).optional(),
});

export const outletUpdateSchema = outletSchema.partial();

export const floorSchema = z.object({
  name: z.string().trim().min(1, "Floor name is required").max(80),
  code: z
    .string()
    .trim()
    .min(1, "Floor code is required")
    .max(10)
    .regex(/^[A-Za-z0-9_-]+$/, "Floor code may contain letters, numbers, dash and underscore only"),
  sort_order: z.coerce.number().int().min(0).max(1000).default(0),
});

export const diningAreaSchema = z.object({
  name: z.string().trim().min(1, "Area name is required").max(80),
  display_order: z.coerce.number().int().min(0).max(1000).default(0),
});

export const tableShapeSchema = z.enum(["round", "square", "rectangle", "oval", "booth", "bar"]);

export const tableStatusSchema = z.enum([
  "available",
  "occupied",
  "reserved",
  "running",
  "billing",
  "cleaning",
  "unavailable",
]);

export const tableSchema = z.object({
  table_number: z
    .string()
    .trim()
    .min(1, "Table number is required")
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, "Table number may contain letters, numbers, dash and underscore only"),
  display_name: z.string().trim().max(80).optional().or(z.literal("")),
  seating_capacity: z.coerce.number().int().min(1).max(50),
  shape: tableShapeSchema.default("round"),
  floor_id: z.string().uuid().optional().nullable(),
  dining_area_id: z.string().uuid().optional().nullable(),
  status: tableStatusSchema.default("available"),
});

export const tableUpdateSchema = tableSchema.partial();

export const invitationSchema = z.object({
  email: emailSchema,
  role_id: z.string().uuid().optional().nullable(),
  outlet_id: z.string().uuid().optional().nullable(),
  expires_hours: z.coerce.number().int().min(1).max(168).default(72),
});

export type OrganizationInput = z.output<typeof organizationSchema>;
export type OutletInput = z.output<typeof outletSchema>;
export type FloorInput = z.output<typeof floorSchema>;
export type DiningAreaInput = z.output<typeof diningAreaSchema>;
export type TableInput = z.output<typeof tableSchema>;
export type InvitationInput = z.output<typeof invitationSchema>;

export const TABLE_STATUS_META: Record<z.infer<typeof tableStatusSchema>, { label: string; tone: "plum" | "coral" | "sage" | "amber" | "neutral" | "blue" }> = {
  available: { label: "Available", tone: "sage" },
  occupied: { label: "Occupied", tone: "amber" },
  reserved: { label: "Reserved", tone: "blue" },
  running: { label: "Running order", tone: "plum" },
  billing: { label: "Billing", tone: "amber" },
  cleaning: { label: "Cleaning", tone: "neutral" },
  unavailable: { label: "Unavailable", tone: "coral" },
};

export const TABLE_SHAPES: readonly ["round", "square", "rectangle", "oval", "booth", "bar"] = [
  "round", "square", "rectangle", "oval", "booth", "bar",
] as const;
