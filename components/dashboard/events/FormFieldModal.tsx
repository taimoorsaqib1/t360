"use client";

import React from "react";
import {
  createFormField, updateFormField,
  type FormField, type FormFieldInput, type FieldType,
} from "@/lib/events";
import { Modal, Field, TextInput, SelectInput, CheckRow, BtnPrimary, BtnGhost, inputStyle } from "./ui";

const CUSTOM_TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "yes_no", label: "Yes/No (radio)" },
  { value: "multiple_choice", label: "Multiple choice (radio)" },
  { value: "checkboxes", label: "Checkboxes" },
  { value: "dropdown", label: "Dropdown select" },
];

const NEEDS_OPTIONS: FieldType[] = ["multiple_choice", "checkboxes", "dropdown"];

/* Configure a custom question. On save, creates or updates a FormField. */
export function CustomFieldModal({
  eventId, initial, sortOrder, onClose, onSaved,
}: {
  eventId: string; initial?: FormField; sortOrder: number; onClose: () => void; onSaved: () => void;
}) {
  const [label, setLabel] = React.useState(initial?.label ?? "");
  const [fieldType, setFieldType] = React.useState<FieldType>(initial?.fieldType ?? "text");
  const [options, setOptions] = React.useState<string[]>(initial?.options?.length ? initial.options : ["", ""]);
  const [required, setRequired] = React.useState(initial?.required ?? false);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");

  const needsOptions = NEEDS_OPTIONS.includes(fieldType);

  async function save() {
    if (!label.trim()) { setErr("Enter a question or label."); return; }
    const cleanOptions = needsOptions ? options.map((o) => o.trim()).filter(Boolean) : [];
    if (needsOptions && cleanOptions.length < 2) { setErr("Add at least two options."); return; }
    setBusy(true);
    setErr("");
    try {
      const payload: FormFieldInput = { eventId, label: label.trim(), fieldType, required, options: cleanOptions, sortOrder };
      if (initial) await updateFormField(initial.id, payload);
      else await createFormField(payload);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit field" : "Custom field"}
      onClose={onClose}
      width={520}
      footer={<><BtnGhost onClick={onClose}>Cancel</BtnGhost><BtnPrimary onClick={save} disabled={busy}>{busy ? "Saving..." : "Save field"}</BtnPrimary></>}
    >
      <Field label="Question or label" required>
        <TextInput value={label} onChange={setLabel} placeholder="Ex, Have you already attempted the legal certification exam?" />
      </Field>
      <Field label="Field type">
        <SelectInput value={fieldType} onChange={(v) => setFieldType(v as FieldType)} options={CUSTOM_TYPES} />
      </Field>

      {needsOptions && (
        <Field label="Options">
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {options.map((opt, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  value={opt}
                  onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                  placeholder={`Option ${i + 1}`}
                  style={{ ...inputStyle, flex: 1 }}
                />
                {options.length > 2 && (
                  <button type="button" onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))} aria-label="Remove option" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: 15 }}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => setOptions((prev) => [...prev, ""])} style={{ alignSelf: "flex-start", background: "none", border: "none", cursor: "pointer", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, display: "inline-flex", alignItems: "center", gap: 7, padding: 0 }}>
              <i className="fa-solid fa-plus" style={{ fontSize: 11 }} /> Add option
            </button>
          </div>
        </Field>
      )}

      <CheckRow checked={required} onChange={setRequired} label="Required" />
      {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: 0 }}>{err}</p>}
    </Modal>
  );
}
