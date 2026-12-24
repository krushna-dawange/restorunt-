"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { updateTableAction, setTableActiveAction } from "@/lib/server/actions/table";
import { TABLE_STATUS_META, TABLE_SHAPES } from "@/lib/validation/schemas";

type Table = {
  id: string;
  table_number: string;
  display_name: string | null;
  seating_capacity: number;
  shape: string;
  status: string;
  is_active: boolean;
  floor_id: string | null;
  dining_area_id: string | null;
};

type Floor = { id: string; name: string };
type Area = { id: string; name: string; floor_id: string };

export function TableEditForm({ table, floors, areas }: { table: Table; floors: Floor[]; areas: Area[] }) {
  const router = useRouter();
  const [tableNumber, setTableNumber] = useState(table.table_number);
  const [displayName, setDisplayName] = useState(table.display_name ?? "");
  const [seatingCapacity, setSeatingCapacity] = useState(String(table.seating_capacity));
  const [shape, setShape] = useState(table.shape);
  const [status, setStatus] = useState(table.status);
  const [floorId, setFloorId] = useState(table.floor_id ?? "");
  const [areaId, setAreaId] = useState(table.dining_area_id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const filteredAreas = floorId ? areas.filter((a) => a.floor_id === floorId) : areas;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setSuccess(null); setPending(true);
    try {
      const result = await updateTableAction(
        {
          table_number: tableNumber,
          display_name: displayName || null,
          seating_capacity: Number(seatingCapacity),
          shape,
          status,
          floor_id: floorId || null,
          dining_area_id: areaId || null,
        } as never,
        table.id,
      );
      if (!result.ok) { setError(result.error); return; }
      setSuccess("Table updated.");
      router.refresh();
    } catch {
      setError("Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function toggleActive() {
    setPending(true);
    try {
      const result = await setTableActiveAction(table.id, !table.is_active);
      if (!result.ok) { setError(result.error); return; }
      setSuccess(`Table ${!table.is_active ? "activated" : "deactivated"}.`);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      {error ? <div className="sm:col-span-2"><Alert tone="error">{error}</Alert></div> : null}
      {success ? <div className="sm:col-span-2"><Alert tone="success">{success}</Alert></div> : null}
      <TextInput id="table-number" label="Table number" required value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} />
      <TextInput id="table-label" label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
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
      <SelectInput id="table-floor" label="Floor" value={floorId} onChange={(e) => { setFloorId(e.target.value); setAreaId(""); }}>
        <option value="">— no floor —</option>
        {floors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </SelectInput>
      <SelectInput id="table-area" label="Dining area" value={areaId} onChange={(e) => setAreaId(e.target.value)} disabled={!floorId}>
        <option value="">— no area —</option>
        {filteredAreas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </SelectInput>
      <div className="sm:col-span-2 flex gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
        <Button variant="outline" type="button" disabled={pending} onClick={toggleActive}>
          {table.is_active ? "Deactivate table" : "Activate table"}
        </Button>
      </div>
    </form>
  );
}
