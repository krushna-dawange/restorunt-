"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { slugify } from "@/lib/validation/schemas";
import { Card } from "@/components/ui/Card";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { createOrganizationAction, updateOrganizationAction } from "@/lib/server/actions/org";

const HOSPITALITY_TYPES = [
  "restaurant", "cafe", "bakery", "fine_dining", "quick_service",
  "cloud_kitchen", "hotel", "resort", "bar_lounge", "catering", "food_court", "other",
];

const inputClass = "";

export function OrganizationForm({
  mode,
  org,
  defaultName,
}: {
  mode: "create" | "edit";
  org?: Record<string, unknown> | null;
  defaultName?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState((org?.name as string) ?? defaultName ?? "");
  const [legalName, setLegalName] = useState((org?.legal_name as string) ?? "");
  const [hospitalityType, setHospitalityType] = useState(
    (org?.hospitality_type as string) ?? "restaurant",
  );
  const [phone, setPhone] = useState((org?.phone as string) ?? "");
  const [email, setEmail] = useState((org?.email as string) ?? "");
  const [address, setAddress] = useState((org?.address as string) ?? "");
  const [city, setCity] = useState((org?.city as string) ?? "");
  const [postalCode, setPostalCode] = useState((org?.postal_code as string) ?? "");
  const [country, setCountry] = useState((org?.country as string) ?? "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setPending(true);
    try {
      if (mode === "create") {
        const result = await createOrganizationAction({
          name,
          hospitality_type: hospitalityType,
          legal_name: legalName,
          phone,
          email,
          address,
          city,
          postal_code: postalCode,
          country,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setSuccess("Organization created.");
        router.push("/app/outlets");
        router.refresh();
        return;
      }
      const result = await updateOrganizationAction(
        {
          name,
          legal_name: legalName,
          hospitality_type: hospitalityType as never,
          phone,
          email,
          address,
          city,
          postal_code: postalCode,
          country,
        },
        String(org?.id ?? ""),
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess("Organization updated.");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="grid gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {success ? <Alert tone="success">{success}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput id="org-name" label="Business name *" required value={name} onChange={(e) => setName(e.target.value)} />
          <SelectInput
            id="org-type"
            label="Hospitality type"
            required
            value={hospitalityType}
            onChange={(e) => setHospitalityType(e.target.value)}
          >
            {HOSPITALITY_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
            ))}
          </SelectInput>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput id="org-legal" label="Legal name" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
          <TextInput id="org-phone" label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>

        <TextInput id="org-email" label="Business email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <TextInput id="org-address" label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />

        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput id="org-city" label="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <TextInput id="org-postal" label="Postal code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
          <TextInput id="org-country" label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        </div>

        <p className="text-xs text-charcoal-700">
          Slug: <code className="rounded bg-ivory-100 px-1.5 py-0.5">{slugify(name || "your-business")}</code>
          . Used for QR URLs and internal routing.
        </p>

        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : mode === "create" ? "Create organization" : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
