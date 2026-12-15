"use client";

import { useState, type ChangeEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

type Values = {
  phone: string;
  email: string;
  region: string;
  zone: string;
  woreda: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelation: string;
  bloodGroup: string;
};

export function StudentProfileForm({ initial }: { initial: Values }) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure this request.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch("/api/students/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify(values),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Profile update failed.");
      setNotice("Profile saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Profile update failed.");
    } finally {
      setBusy(false);
    }
  }

  const field = (name: keyof Values, label: string, type = "text", required = false) => (
    <label key={name} className="block"><span className="form-label">{label}</span><input className="form-input mt-2" name={name} type={type} value={values[name]} onChange={update} required={required} /></label>
  );
  return (
    <section className="app-panel space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("phone", "Phone", "tel", true)}
        {field("email", "Email", "email")}
        {field("region", "Region")}
        {field("zone", "Zone")}
        {field("woreda", "Woreda")}
        {field("emergencyName", "Emergency contact")}
        {field("emergencyPhone", "Emergency phone", "tel")}
        {field("emergencyRelation", "Relationship")}
        <label className="block"><span className="form-label">Blood group</span><select className="form-input mt-2" name="bloodGroup" value={values.bloodGroup} onChange={update}><option value="">Not provided</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      </div>
      {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
      <div className="flex justify-end border-t border-border pt-5"><Button type="button" disabled={busy} onClick={() => void save()}>{busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save profile</Button></div>
    </section>
  );
}
