"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { createOutletAction } from "@/lib/server/actions/outlet";

export function OutletForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await createOutletAction({ name, code, address, phone, timezone, currency });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setName(""); setCode(""); setAddress(""); setPhone("");
      router.refresh();
    } catch {
      setError("Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      {error ? <div className="sm:col-span-2"><Alert tone="error">{error}</Alert></div> : null}
      <TextInput id="outlet-name" label="Name *" required value={name} onChange={(e) => setName(e.target.value)} />
      <TextInput id="outlet-code" label="Code *" required placeholder="e.g. MAIN" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      <TextInput id="outlet-address" label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
      <TextInput id="outlet-phone" label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <TextInput id="outlet-tz" label="Timezone *" required value={timezone} onChange={(e) => setTimezone(e.target.value)} />
      <SelectInput id="outlet-currency" label="Currency *" required value={currency} onChange={(e) => setCurrency(e.target.value)}>
        {["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "JPY"].map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </SelectInput>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending} size="sm">
          {pending ? "Creating…" : "Create outlet"}
        </Button>
      </div>
    </form>
  );
}
