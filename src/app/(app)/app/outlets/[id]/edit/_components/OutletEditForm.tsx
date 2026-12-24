"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { updateOutletAction, setOutletActiveAction } from "@/lib/server/actions/outlet";

type Outlet = {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  currency: string;
  is_active: boolean;
};

export function OutletEditForm({ outlet }: { outlet: Outlet }) {
  const router = useRouter();
  const [name, setName] = useState(outlet.name);
  const [code, setCode] = useState(outlet.code);
  const [address, setAddress] = useState(outlet.address ?? "");
  const [phone, setPhone] = useState(outlet.phone ?? "");
  const [email, setEmail] = useState(outlet.email ?? "");
  const [timezone, setTimezone] = useState(outlet.timezone);
  const [currency, setCurrency] = useState(outlet.currency);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setSuccess(null); setPending(true);
    try {
      const result = await updateOutletAction(
        { name, code, address, phone, email, timezone, currency },
        outlet.id,
      );
      if (!result.ok) { setError(result.error); return; }
      setSuccess("Outlet updated.");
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
      const result = await setOutletActiveAction(outlet.id, !outlet.is_active);
      if (!result.ok) { setError(result.error); return; }
      setSuccess(`Outlet ${!outlet.is_active ? "activated" : "deactivated"}.`);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error ? <div className="sm:col-span-2"><Alert tone="error">{error}</Alert></div> : null}
        {success ? <div className="sm:col-span-2"><Alert tone="success">{success}</Alert></div> : null}
        <TextInput id="outlet-name" label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <TextInput id="outlet-code" label="Code" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <TextInput id="outlet-address" label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <TextInput id="outlet-phone" label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TextInput id="outlet-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextInput id="outlet-tz" label="Timezone" required value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        <SelectInput id="outlet-currency" label="Currency" required value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "JPY"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </SelectInput>
        <div className="sm:col-span-2 flex gap-2">
          <Button type="submit" disabled={pending} size="sm">{pending ? "Saving…" : "Save changes"}</Button>
          <Button variant="outline" size="sm" disabled={pending} onClick={toggleActive} type="button">
            {outlet.is_active ? "Deactivate outlet" : "Activate outlet"}
          </Button>
        </div>
      </form>
    </div>
  );
}
