import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

export type FakeRow = Record<string, any>;

type ErrorLike = { message: string; code?: string } | null;

function fakeError(message: string, code?: string) {
  return { message, code } satisfies ErrorLike;
}

// Column-name groups that must be unique within the table (single row).
const UNIQUE_SINGLE: Record<string, string[]> = {
  organizations: ["slug"],
  permissions: ["key"],
  qr_tokens: ["token"],
  invitations: ["token_hash"],
};

// Composite unique groups per table.
const UNIQUE_COMPOSITE: Record<string, string[][]> = {
  roles: [["organization_id", "name"]],
  role_permissions: [["role_id", "permission_id"]],
  outlets: [
    ["organization_id", "code"],
    ["organization_id", "slug"],
  ],
  floors: [["organization_id", "outlet_id", "code"]],
  dining_areas: [["floor_id", "name"]],
  tables: [["outlet_id", "table_number"]],
  organization_memberships: [["organization_id", "user_id"]],
  outlet_memberships: [["outlet_id", "user_id"]],
};

let fakeClock = 0;

export class FakeDb {
  constructor(public tables: Record<string, FakeRow[]> = {}) {
    for (const t of Object.keys(UNIQUE_COMPOSITE)) this.tables[t] ??= [];
    for (const t of Object.keys(UNIQUE_SINGLE)) this.tables[t] ??= [];
    this.tables["audit_logs"] ??= [];
    this.tables["organization_settings"] ??= [];
  }

  from(table: string) {
    if (!this.tables[table]) this.tables[table] = [];
    return new FakeQuery(this, table);
  }
}

export function makeFakeDb(): FakeDb {
  return new FakeDb();
}

// Monotonic timestamps so ordering by created_at is deterministic in tests.
function stampNow(): string {
  fakeClock += 1;
  return new Date(Date.now() + fakeClock).toISOString();
}

class FakeQuery implements PromiseLike<{ data: any; error: ErrorLike }> {
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private vals: FakeRow[] = [];
  private patch: FakeRow = {};
  private filters: Array<(row: FakeRow) => boolean> = [];
  private orderSpecs: { col: string; asc: boolean }[] = [];
  private limitN: number | null = null;
  private singleMode: "single" | "maybe" | null = null;
  private upsertConflict: string[] = [];

  constructor(private db: FakeDb, private table: string) {}

  select(_cols?: string) {
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push((r) => r[col] !== val);
    return this;
  }

  is(col: string, val: unknown) {
    this.filters.push((r) =>
      val === null ? r[col] === null || r[col] === undefined : r[col] === val,
    );
    return this;
  }

  not(col: string, op: string, val: unknown) {
    if (op === "is" && val === null) {
      this.filters.push((r) => r[col] !== null && r[col] !== undefined);
    }
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  ilike(col: string, pattern: string) {
    const p = pattern.toLowerCase();
    this.filters.push((r) => {
      const val = String(r[col] ?? "").toLowerCase();
      if (p.includes("%")) {
        const re = new RegExp("^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$");
        return re.test(val);
      }
      return val === p;
    });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderSpecs.push({ col, asc: opts?.ascending !== false });
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  insert(vals: FakeRow | FakeRow[]) {
    this.op = "insert";
    this.vals = Array.isArray(vals) ? vals : [vals];
    return this;
  }

  update(patch: FakeRow) {
    this.op = "update";
    this.patch = patch;
    return this;
  }

  upsert(vals: FakeRow | FakeRow[], opts?: { onConflict?: string }) {
    this.op = "upsert";
    this.vals = Array.isArray(vals) ? vals : [vals];
    this.upsertConflict = (opts?.onConflict ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybe";
    return this.execute();
  }

  single() {
    this.singleMode = "single";
    return this.execute();
  }

  then<TResult1 = { data: any; error: ErrorLike }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: ErrorLike }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  async execute(): Promise<{ data: any; error: ErrorLike }> {
    const rows = this.db.tables[this.table] ?? (this.db.tables[this.table] = []);

    if (this.op === "insert") return this.executeInsert(rows);
    if (this.op === "upsert") return this.executeUpsert(rows);
    if (this.op === "update") return this.executeUpdate(rows);
    if (this.op === "delete") {
      const before = rows.length;
      this.db.tables[this.table] = rows.filter((r) => !this.filters.every((f) => f(r)));
      const removed = before - this.db.tables[this.table].length;
      return { data: [], error: removed === 0 ? { message: "0 rows deleted", code: "PGRST106" } : null };
    }

    let out = rows.filter((r) => this.filters.every((f) => f(r)));
    out = this.sortRows(out);
    if (this.limitN !== null) out = out.slice(0, this.limitN);

    if (this.singleMode === "maybe") return { data: out[0] ?? null, error: null };
    if (this.singleMode === "single") {
      if (out.length !== 1) {
        return { data: null, error: fakeError("JSON object requested, multiple (or no) rows returned", "PGRST116") };
      }
      return { data: out[0], error: null };
    }
    return { data: out, error: null };
  }

  private executeInsert(rows: FakeRow[]) {
    const inserted: FakeRow[] = [];
    for (const v of this.vals) {
      const row: FakeRow = {
        id: v.id ?? randomUUID(),
        created_at: v.created_at ?? stampNow(),
        ...v,
      };
      const conflict = this.findUniqueConflict(rows, row);
      if (conflict) {
        return { data: null, error: fakeError(`duplicate key value violates unique constraint "${conflict}"`, "23505") };
      }
      rows.push(row);
      inserted.push(row);
    }
    if (this.singleMode === "maybe") return { data: inserted[0] ?? null, error: null };
    if (this.singleMode === "single") {
      if (inserted.length !== 1) return { data: null, error: fakeError("JSON object requested, multiple (or no) rows returned", "PGRST116") };
      return { data: inserted[0], error: null };
    }
    return { data: inserted, error: null };
  }

  private executeUpsert(rows: FakeRow[]) {
    const conflictCols = this.upsertConflict.length > 0 ? this.upsertConflict : ["id"];
    const out: FakeRow[] = [];
    for (const v of this.vals) {
      const match = rows.find((r) => conflictCols.every((c) => r[c] === v[c]));
      if (match) {
        const merged = { ...match, ...v, id: match.id, created_at: match.created_at };
        Object.assign(match, merged);
        out.push(merged);
      } else {
        const row: FakeRow = { id: v.id ?? randomUUID(), created_at: v.created_at ?? stampNow(), ...v };
        const conflict = this.findUniqueConflict(rows, row);
        if (conflict) {
          return { data: null, error: fakeError(`duplicate key value violates unique constraint "${conflict}"`, "23505") };
        }
        rows.push(row);
        out.push(row);
      }
    }
    if (this.singleMode === "maybe") return { data: out[0] ?? null, error: null };
    if (this.singleMode === "single") {
      if (out.length !== 1) return { data: null, error: fakeError("JSON object requested, multiple (or no) rows returned", "PGRST116") };
      return { data: out[0], error: null };
    }
    return { data: out, error: null };
  }

  private executeUpdate(rows: FakeRow[]) {
    const updated: FakeRow[] = [];
    for (const row of rows) {
      if (this.filters.every((f) => f(row))) {
        const merged = { ...row, ...this.patch };
        Object.assign(row, merged);
        updated.push(merged);
      }
    }
    // Enforce unique constraints (on the would-be value of the merged row).
    for (const row of updated) {
      const conflict = this.findUniqueConflict(rows.filter((r) => r !== row), row);
      if (conflict) {
        return { data: null, error: fakeError(`duplicate key value violates unique constraint "${conflict}"`, "23505") };
      }
    }
    if (this.singleMode === "maybe") return { data: updated[0] ?? null, error: null };
    if (this.singleMode === "single") {
      if (updated.length !== 1) return { data: null, error: fakeError("JSON object requested, multiple (or no) rows returned", "PGRST116") };
      return { data: updated[0], error: null };
    }
    return { data: updated, error: null };
  }

  private findUniqueConflict(existing: FakeRow[], candidate: FakeRow): string | null {
    const single = UNIQUE_SINGLE[this.table];
    if (single) {
      const col = single[0];
      if (candidate[col] !== undefined && candidate[col] !== null) {
        for (const other of existing) {
          if (other.id !== candidate.id && other[col] === candidate[col]) {
            return `${this.table}_${col}_key`;
          }
        }
      }
    }
    for (const group of UNIQUE_COMPOSITE[this.table] ?? []) {
      for (const other of existing) {
        if (other.id === candidate.id) continue;
        if (group.every((c) => other[c] === candidate[c] && candidate[c] !== undefined && candidate[c] !== null)) {
          return `${this.table}_${group.join("_")}_key`;
        }
      }
    }
    // Composite unique constraints on floors/dining_areas also apply to the (id-equal) guard.
    return null;
  }

  private sortRows(rows: FakeRow[]): FakeRow[] {
    if (!this.orderSpecs.length) return rows;
    const specs = [...this.orderSpecs];
    return [...rows].sort((a, b) => {
      for (const { col, asc } of specs) {
        const va = a[col];
        const vb = b[col];
        if (va === vb) continue;
        if (va === null || va === undefined) return asc ? -1 : 1;
        if (vb === null || vb === undefined) return asc ? 1 : -1;
        if (va < vb) return asc ? -1 : 1;
        if (va > vb) return asc ? 1 : -1;
      }
      return 0;
    });
  }
}

export class FakeSupabaseClient {
  constructor(public db: FakeDb) {}

  from(table: string) {
    return this.db.from(table);
  }
}

export function asSupabase(fake: FakeSupabaseClient): SupabaseClient {
  return fake as unknown as SupabaseClient;
}
