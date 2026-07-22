"use client";

import React from "react";
import { EVENT_TYPES, TIMEZONES, type EventInput, type LocationType } from "@/lib/events";
import { compressImageToDataUrl } from "@/lib/image";
import { Section, Field, TextInput, TextArea, SelectInput, PillGroup, CheckRow, inputStyle } from "./ui";

type Patch = (patch: Partial<EventInput>) => void;

export function EventBasicsForm({ form, set }: { form: EventInput; set: Patch }) {
  return (
    <div>
      <TitleSection form={form} set={set} />
      <LocationSection form={form} set={set} />
      <DateTimeSection form={form} set={set} />
      <ContactSection form={form} set={set} />
    </div>
  );
}

/* ── Title and description ── */
function TitleSection({ form, set }: { form: EventInput; set: Patch }) {
  return (
    <Section title="Title and description" defaultOpen>
      <ImageDrop value={form.imageUrl ?? ""} onChange={(v) => set({ imageUrl: v })} />

      <Field
        label="Event title"
        required
        counter={`${form.title.length}/100`}
        help="This is the name your registrants will see when signing up for your event."
      >
        <TextInput value={form.title} onChange={(v) => set({ title: v })} maxLength={100} placeholder="Ex, Yoga class, Jazz concert, etc." />
      </Field>

      <Field label="Event type" required>
        <SelectInput
          value={form.eventType}
          onChange={(v) => set({ eventType: v })}
          placeholder="Select an event type"
          options={EVENT_TYPES.map((t) => ({ value: t, label: t }))}
        />
      </Field>

      <Field label="Description" counter={`${(form.description ?? "").length}/600`}>
        <TextArea
          value={form.description ?? ""}
          onChange={(v) => set({ description: v })}
          maxLength={600}
          rows={5}
          placeholder="Ex, Join us for our monthly marketing workshop. There'll be guest speakers and lunch will be served!"
        />
      </Field>
    </Section>
  );
}

/* ── Location ── */
function LocationSection({ form, set }: { form: EventInput; set: Patch }) {
  const showPhysical = form.locationType === "Physical" || form.locationType === "Both";
  const showVirtual = form.locationType === "Virtual" || form.locationType === "Both";
  return (
    <Section title="Location">
      <Field label="Type" required>
        <PillGroup
          value={form.locationType}
          onChange={(v) => set({ locationType: v as LocationType })}
          options={[
            { value: "Physical", label: "Physical" },
            { value: "Virtual", label: "Virtual" },
            { value: "Both", label: "Both" },
            { value: "ToBeAnnounced", label: "To be announced" },
          ]}
        />
      </Field>

      {showPhysical && (
        <>
          <Field label="Location name">
            <TextInput value={form.locationName ?? ""} onChange={(v) => set({ locationName: v })} placeholder="Ex, Downtown Conference Center" />
          </Field>
          <Field label="Address">
            <TextInput value={form.locationAddress ?? ""} onChange={(v) => set({ locationAddress: v })} placeholder="Street, city, state, ZIP" />
          </Field>
        </>
      )}

      {showVirtual && (
        <Field label="Virtual meeting link">
          <TextInput value={form.virtualLink ?? ""} onChange={(v) => set({ virtualLink: v })} placeholder="https://... Zoom, Teams, or Meet link" />
        </Field>
      )}
    </Section>
  );
}

/* ── Date and time ── */
function DateTimeSection({ form, set }: { form: EventInput; set: Patch }) {
  return (
    <Section title="Date and time">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Start date" required>
          <input type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} style={inputStyle} />
        </Field>
        <Field label="Start time" required>
          <input type="time" value={form.startTime} onChange={(e) => set({ startTime: e.target.value })} style={inputStyle} />
        </Field>
        <Field label="End date" required>
          <input type="date" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} style={inputStyle} />
        </Field>
        <Field label="End time" required>
          <input type="time" value={form.endTime} onChange={(e) => set({ endTime: e.target.value })} style={inputStyle} />
        </Field>
      </div>

      <CheckRow checked={form.displayEndDate} onChange={(v) => set({ displayEndDate: v })} label="Display end date" />
      <CheckRow checked={form.closeRegistrationAuto} onChange={(v) => set({ closeRegistrationAuto: v })} label="Close registration automatically" />

      <Field label="Timezone">
        <SelectInput value={form.timezone} onChange={(v) => set({ timezone: v })} options={TIMEZONES} />
      </Field>
      <CheckRow checked={form.displayTimezone} onChange={(v) => set({ displayTimezone: v })} label="Display time zone" />
    </Section>
  );
}

/* ── Contact info ── */
function ContactSection({ form, set }: { form: EventInput; set: Patch }) {
  return (
    <Section title="Contact info">
      <Field label="From address" required help="This is the email that will be used for your confirmation emails.">
        <TextInput type="email" value={form.fromEmail} onChange={(v) => set({ fromEmail: v })} placeholder="you@yourdomain.com" />
      </Field>

      <Field label="Reply to address" help="This is the email registrants can use to contact you when they sign up.">
        <TextInput type="email" value={form.replyToEmail ?? ""} onChange={(v) => set({ replyToEmail: v })} placeholder="Do not display an email address" />
      </Field>

      <Field label="Phone number">
        <TextInput value={form.phoneNumber ?? ""} onChange={(v) => set({ phoneNumber: v })} placeholder="Optional" />
      </Field>

      <Field label="Organization" counter={`${(form.organization ?? "").length}/200`}>
        <TextInput value={form.organization ?? ""} onChange={(v) => set({ organization: v })} maxLength={200} placeholder="Optional" />
      </Field>

      <CheckRow checked={form.displayContactInfo} onChange={(v) => set({ displayContactInfo: v })} label="Display contact information to registrants" />
      <CheckRow checked={form.notifyOnRegistration} onChange={(v) => set({ notifyOnRegistration: v })} label="Send me an email when someone registers for this event" />
    </Section>
  );
}

/* ── Image dropzone (browser-side compress to fit Firestore's 1MB doc limit) ── */
function ImageDrop({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [drag, setDrag] = React.useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const url = await compressImageToDataUrl(file, { maxWidth: 2160, maxHeight: 1080, quality: 0.82, maxBytes: 850_000 });
      onChange(url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not use that image.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <Field label="Event image" help="Recommended size, 2160x1080px (2 to 1 ratio), max 5MB.">
      <input ref={ref} type="file" accept="image/*" onChange={(e) => handle(e.target.files?.[0])} style={{ display: "none" }} />
      {value ? (
        <div style={{ position: "relative", borderRadius: "var(--radius-md)", overflow: "hidden", border: "1px solid var(--border-subtle)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" style={{ width: "100%", aspectRatio: "2 / 1", objectFit: "cover", display: "block" }} />
          <div style={{ position: "absolute", top: 10, right: 10, display: "flex", gap: 8 }}>
            <button type="button" onClick={() => ref.current?.click()} style={overlayBtn}>Replace</button>
            <button type="button" onClick={() => onChange("")} style={{ ...overlayBtn, color: "#b3261e" }}>Remove</button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => ref.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files?.[0]); }}
          style={{
            border: `2px dashed ${drag ? "var(--t360-blue)" : "var(--border-default)"}`,
            borderRadius: "var(--radius-md)", padding: "30px 20px", textAlign: "center", cursor: "pointer",
            background: drag ? "var(--blue-50)" : "var(--gray-50)", transition: "background var(--dur-fast), border-color var(--dur-fast)",
          }}
        >
          <i className="fa-solid fa-image" style={{ fontSize: 26, color: "var(--text-muted)" }} />
          <div style={{ marginTop: 10 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--t360-blue)" }}>
              <i className="fa-solid fa-plus" style={{ fontSize: 12 }} /> {busy ? "Processing..." : "Choose image"}
            </span>
          </div>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "6px 0 0" }}>or drag and drop here</p>
        </div>
      )}
      {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#b3261e", margin: "6px 0 0" }}>{err}</p>}
    </Field>
  );
}

const overlayBtn: React.CSSProperties = {
  appearance: "none", border: "none", cursor: "pointer", background: "rgba(255,255,255,.92)",
  color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12,
  padding: "6px 12px", borderRadius: "var(--radius-pill)", boxShadow: "var(--shadow-sm)",
};
