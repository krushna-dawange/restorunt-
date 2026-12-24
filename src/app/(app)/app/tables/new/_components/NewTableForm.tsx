"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { createTableAction } from "@/lib/server/actions/table";
import { TABLE_STATUS_META, TABLE_SHAPES } from "@/lib/validation/schemas";

type Outlet = { id: string; name: string };

export function NewTableForm({ outlets }: { outlets: Outlet[] }) {
  const router = useRouter();
  const [outletId, setOutletId] = useState(outlets[0]?.id ?? "");
  const [tableNumber, setTableNumber] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [seatingCapacity, setSeatingCapacity] = useState("4");
  const [shape, setShape] = useState("rectangle");
  const [status, setStatus] = useState("available");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await createTableAction(
        {
          table_number: tableNumber,
          display_name: displayName || null,
          seating_capacity: Number(seatingCapacity),
          shape,
          status,
        } as never,
        outletId,
      );
      if (!result.ok) { setError(result.error); return; }
      router.push(`/app/tables/${result.data.id}/edit`);
      router.refresh();
    } catch {
      setError("Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      {error ? <div className="sm:col-span-2"><Alert tone="error">{error}</Alert></div> : null}
      <SelectInput id="table-outlet" label="Outlet *" required value={outletId} onChange={(e) => setOutletId(e.target.value)}>
        {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </SelectInput>
      <TextInput id="table-number" label="Table number *" required value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="e.g. T01" />
      <TextInput id="table-display-name" label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Window table" />
      <SelectInput id="table-seating" label="Seating capacity" value={seatingCapacity} onChange={(e) => setSeatingCapacity(e.target.value)}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </SelectInput>
      <SelectInput id="table-shape" label="Shape" value={shape} onChange={(e) => setShape(e.target.value)}>
        {TABLE_SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
      </SelectInput>
      <SelectInput id="table-status" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        {Object.entries(TABLE_STATUS_META).map(([key, meta]) => (
          <option key={key} value={key}>{meta.label}</option>
        ))}
      </SelectInput>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create table"}
        </Button>
      </div>
    </form>
  );
}
