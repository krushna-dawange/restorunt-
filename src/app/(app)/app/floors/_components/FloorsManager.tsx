"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, OutlineButton } from "@/components/ui/Button";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Alert } from "@/components/ui/Alert";
import { createFloorAction, setFloorActiveAction, createDiningAreaAction, setDiningAreaActiveAction } from "@/lib/server/actions/floor";

type OutletOption = { id: string; name: string };
type Area = { id: string; name: string; is_active: boolean };
type Floor = { id: string; name: string; code: string; sort_order: number; is_active: boolean; areas: Area[] };
type OutletWithFloors = { outlet: { id: string; name: string }; floors: Floor[] };

export function FloorsManager({
  outletOptions,
  outletsWithFloors,
}: {
  outletOptions: OutletOption[];
  outletsWithFloors: OutletWithFloors[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [outletId, setOutletId] = useState(outletOptions[0]?.id ?? "");
  const [floorName, setFloorName] = useState("");
  const [floorCode, setFloorCode] = useState("");
  const [areaName, setAreaName] = useState<Record<string, string>>({});

  async function createFloor() {
    setError(null);
    if (!outletId) { setError("Choose an outlet first."); return; }
    setPending("floor");
    const result = await createFloorAction({ name: floorName, code: floorCode, sort_order: 0 }, outletId);
    setPending(null);
    if (!result.ok) { setError(result.error); return; }
    setFloorName(""); setFloorCode("");
    router.refresh();
  }

  async function toggleFloor(floorId: string, active: boolean) {
    setPending(floorId);
    const result = await setFloorActiveAction(floorId, active);
    setPending(null);
    if (!result.ok) { setError(result.error); return; }
    router.refresh();
  }

  async function createArea(floorId: string) {
    const name = (areaName[floorId] ?? "").trim();
    if (!name) return;
    setPending(`area-${floorId}`);
    const result = await createDiningAreaAction({ name, display_order: 0 }, floorId);
    setPending(null);
    if (!result.ok) { setError(result.error); return; }
    setAreaName({ ...areaName, [floorId]: "" });
    router.refresh();
  }

  async function toggleArea(areaId: string, active: boolean) {
    setPending(`area-${areaId}`);
    const result = await setDiningAreaActiveAction(areaId, active);
    setPending(null);
    if (!result.ok) { setError(result.error); return; }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {outletsWithFloors.map(({ outlet, floors }) => (
        <Card key={outlet.id} className="p-5">
          <h2 className="text-base font-semibold text-charcoal-900">{outlet.name}</h2>
          {floors.length === 0 ? (
            <p className="mt-2 text-sm text-charcoal-700">No floors yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-ivory-100">
              {floors.map((floor) => (
                <li key={floor.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-charcoal-900">
                        {floor.name} <span className="text-xs text-charcoal-700">({floor.code})</span>
                      </p>
                      <Badge tone={floor.is_active ? "sage" : "neutral"}>{floor.is_active ? "active" : "inactive"}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <OutlineButton size="sm" disabled={pending === floor.id} onClick={() => toggleFloor(floor.id, !floor.is_active)}>
                        {floor.is_active ? "Deactivate" : "Activate"}
                      </OutlineButton>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2">
                    {floor.areas.map((area) => (
                      <div key={area.id} className="flex items-center justify-between rounded-lg border border-ivory-200 bg-ivory-50/60 px-3 py-2">
                        <span className="text-sm text-charcoal-800">{area.name}</span>
                        <OutlineButton size="sm" disabled={pending === `area-${area.id}`} onClick={() => toggleArea(area.id, !area.is_active)}>
                          {area.is_active ? "Deactivate" : "Activate"}
                        </OutlineButton>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add dining area…"
                        value={areaName[floor.id] ?? ""}
                        onChange={(e) => setAreaName({ ...areaName, [floor.id]: e.target.value })}
                        className="flex-1 rounded-lg border border-ivory-200 bg-white px-3 py-1.5 text-sm focus:border-plum-400 focus:outline-none focus:ring-2 focus:ring-plum-200"
                      />
                      <OutlineButton size="sm" disabled={pending === `area-${floor.id}`} onClick={() => createArea(floor.id)}>
                        Add area
                      </OutlineButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}

      <Card className="p-5">
        <h2 className="text-base font-semibold text-charcoal-900">Add floor</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <SelectInput id="floor-outlet" label="Outlet" value={outletId} onChange={(e) => setOutletId(e.target.value)}>
            {outletOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </SelectInput>
          <TextInput id="floor-name" label="Name" value={floorName} onChange={(e) => setFloorName(e.target.value)} placeholder="e.g. Ground floor" required />
          <TextInput id="floor-code" label="Code" value={floorCode} onChange={(e) => setFloorCode(e.target.value.toUpperCase())} placeholder="e.g. G" required />
          <div className="sm:col-span-3">
            <Button type="button" size="sm" disabled={pending === "floor" || !floorName.trim() || !floorCode.trim()} onClick={createFloor}>
              {pending === "floor" ? "Creating…" : "Create floor"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
