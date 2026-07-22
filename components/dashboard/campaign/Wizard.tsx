"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "@/lib/firebase";
import {
  getCampaign, createCampaign, updateCampaign, emptyCampaign, listContactLists, recipientsFor, blocksToRows,
  type Campaign,
} from "@/lib/campaigns";
import { StepSetup } from "./StepSetup";
import { StepRecipients } from "./StepRecipients";
import { EmailBuilder } from "./EmailBuilder";
import { StepSummary, validate } from "./StepSummary";
import { Analytics } from "./Analytics";

const STEPS = ["Setup", "Recipients", "Design", "Summary"] as const;
const MAROON = "#8a1f2b";

export function Wizard() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") || "";
  const analyticsView = params.get("view") === "analytics";

  const [campaign, setCampaign] = React.useState<Campaign | null>(null);
  const [step, setStep] = React.useState(0);
  const [recipientCount, setRecipientCount] = React.useState(0);
  const [savedId, setSavedId] = React.useState(id);
  const [busy, setBusy] = React.useState<string>("");
  const [notice, setNotice] = React.useState<{ ok: boolean; msg: string } | null>(null);

  React.useEffect(() => {
    if (id) {
      getCampaign(id).then((c) => {
        if (c) {
          // Migrate legacy flat blocks into the rows model on load.
          if ((!c.rows || !c.rows.length) && c.blocks?.length) c.rows = blocksToRows(c.blocks);
          setCampaign(c);
          setRecipientCount(c.stats?.totalContacts ?? 0);
        } else {
          setCampaign({ id: "", ...emptyCampaign() } as Campaign);
        }
      });
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCampaign({ id: "", ...emptyCampaign() } as Campaign);
    }
  }, [id]);

  if (!campaign) {
    return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>;
  }

  if (analyticsView && campaign.id) {
    return <Analytics campaign={campaign} />;
  }

  const set = (d: Partial<Campaign>) => setCampaign((c) => (c ? { ...c, ...d } : c));

  async function persist(extra: Partial<Campaign> = {}): Promise<string> {
    const c = { ...campaign!, ...extra };
    const payload = {
      name: c.name, type: c.type, process: c.process, subject: c.subject, preheader: c.preheader,
      fromName: c.fromName, fromEmail: c.fromEmail, replyTo: c.replyTo, bccAddresses: c.bccAddresses,
      status: c.status, targetLists: c.targetLists, blocks: c.blocks, rows: c.rows ?? [],
      themeColor: c.themeColor, background: c.background, direction: c.direction, emailWidth: c.emailWidth,
      headingFont: c.headingFont ?? "", bodyFont: c.bodyFont ?? "",
      scheduledAt: c.scheduledAt, timezone: c.timezone, utmTracking: c.utmTracking, customSMTP: c.customSMTP,
      smartRouting: c.smartRouting, sentAt: c.sentAt,
      stats: {
        totalContacts: recipientCount,
        sent: c.stats?.sent ?? 0,
        openRate: c.stats?.openRate ?? 0,
        clickRate: c.stats?.clickRate ?? 0,
      },
    };
    if (savedId) {
      await updateCampaign(savedId, payload);
      return savedId;
    }
    const newId = await createCampaign(payload);
    setSavedId(newId);
    router.replace(`/dashboard/campaigns/new?id=${newId}`);
    return newId;
  }

  async function saveDraft() {
    setBusy("draft");
    try {
      await persist();
      setNotice({ ok: true, msg: "Draft saved." });
    } catch {
      setNotice({ ok: false, msg: "Could not save. Check your connection." });
    } finally {
      setBusy("");
    }
  }

  async function token(): Promise<string> {
    return (await auth.currentUser?.getIdToken()) || "";
  }

  async function sendTest(email: string): Promise<{ ok: boolean; error?: string }> {
    const t = await token();
    const res = await fetch("/api/campaign/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({
        test: true,
        campaignId: savedId || "test",
        subject: campaign!.subject, preheader: campaign!.preheader, rows: campaign!.rows ?? [],
        theme: campaign!.themeColor, background: campaign!.background, direction: campaign!.direction, width: campaign!.emailWidth,
        headingFont: campaign!.headingFont, bodyFont: campaign!.bodyFont,
        fromName: campaign!.fromName, fromEmail: campaign!.fromEmail, replyTo: campaign!.replyTo, bccAddresses: [],
        utmTracking: campaign!.utmTracking,
        recipients: [{ email, firstName: "", lastName: "", name: "" }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: data?.error };
  }

  // Schedule the campaign without sending (no SMTP needed) — it just becomes a
  // "scheduled" campaign in the list so you can see how it looks.
  async function scheduleCampaign() {
    const problems = validate(campaign!, recipientCount);
    if (problems.length) { setStep(3); setNotice({ ok: false, msg: "Fix the highlighted items before scheduling." }); return; }
    setBusy("send");
    setNotice(null);
    try {
      const cid = await persist({ status: "scheduled" });
      const lists = await listContactLists();
      const count = recipientsFor(lists, campaign!.targetLists).length;
      await updateCampaign(cid, { status: "scheduled", stats: { totalContacts: count, sent: 0, openRate: 0, clickRate: 0 } });
      router.push("/dashboard/campaigns");
    } catch (e) {
      setNotice({ ok: false, msg: e instanceof Error ? e.message : "Could not schedule the campaign." });
    } finally {
      setBusy("");
    }
  }

  async function sendNow() {
    const problems = validate(campaign!, recipientCount);
    if (problems.length) { setStep(3); setNotice({ ok: false, msg: "Fix the highlighted items before sending." }); return; }

    setBusy("send");
    setNotice(null);
    try {
      const cid = await persist({ status: "sending" });
      const lists = await listContactLists();
      const recips = recipientsFor(lists, campaign!.targetLists).map((s) => ({
        email: s.email, firstName: s.firstName, lastName: s.lastName, name: s.name,
      }));
      const t = await token();
      const res = await fetch("/api/campaign/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
        body: JSON.stringify({
          campaignId: cid,
          subject: campaign!.subject, preheader: campaign!.preheader, rows: campaign!.rows ?? [],
          theme: campaign!.themeColor, background: campaign!.background, direction: campaign!.direction, width: campaign!.emailWidth,
          headingFont: campaign!.headingFont, bodyFont: campaign!.bodyFont,
          fromName: campaign!.fromName, fromEmail: campaign!.fromEmail, replyTo: campaign!.replyTo, bccAddresses: campaign!.bccAddresses,
          utmTracking: campaign!.utmTracking, process: campaign!.process,
          recipients: recips,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        await updateCampaign(cid, { status: "draft" });
        setNotice({ ok: false, msg: data?.error || "Sending failed." });
        return;
      }
      const sentAt = new Date().toISOString();
      await updateCampaign(cid, { status: "sent", sentAt, stats: { totalContacts: recips.length, sent: data.sent ?? recips.length, openRate: 0, clickRate: 0 } });
      router.push(`/dashboard/campaigns/new?id=${cid}&view=analytics`);
    } catch (e) {
      setNotice({ ok: false, msg: e instanceof Error ? e.message : "Sending failed." });
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      {/* Header + progress */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 6, flexWrap: "wrap" }}>
        <button onClick={() => router.push("/dashboard/campaigns")} style={backBtn}>
          <i className="fa-solid fa-arrow-left" /> Campaigns
        </button>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
          {campaign.name || "Untitled campaign"}{savedId ? "" : " (unsaved)"}
        </span>
      </div>

      <Progress step={step} onJump={(s) => setStep(s)} />

      {notice && (
        <div style={{ margin: "0 0 18px", padding: "11px 15px", borderRadius: 10, fontFamily: "var(--font-body)", fontSize: 13.5, background: notice.ok ? "#e6f6ef" : "#fdeceb", color: notice.ok ? "#1a7f52" : "#b3261e" }}>
          {notice.msg}
        </div>
      )}

      {/* Step body — forms stay a comfortable width; the design builder goes wide. */}
      <div style={{ minHeight: 320, maxWidth: step === 2 ? "none" : 1040 }}>
        {step === 0 && <StepSetup c={campaign} set={set} />}
        {step === 1 && <StepRecipients c={campaign} set={set} onCount={setRecipientCount} />}
        {step === 2 && (
          <EmailBuilder
            rows={campaign.rows ?? []}
            settings={{ theme: campaign.themeColor || "#2554A5", background: campaign.background || "#f2f4f8", direction: campaign.direction || "ltr", width: campaign.emailWidth || 600, headingFont: campaign.headingFont || "", bodyFont: campaign.bodyFont || "" }}
            onRows={(rows) => set({ rows })}
            onSettings={(s) => set({
              themeColor: s.theme ?? campaign.themeColor, background: s.background ?? campaign.background,
              direction: s.direction ?? campaign.direction, emailWidth: s.width ?? campaign.emailWidth,
              headingFont: s.headingFont ?? campaign.headingFont, bodyFont: s.bodyFont ?? campaign.bodyFont,
            })}
          />
        )}
        {step === 3 && <StepSummary c={campaign} set={set} recipientCount={recipientCount} onEditStep={setStep} onSendTest={sendTest} />}
      </div>

      {/* Footer bar */}
      <div style={{ position: "sticky", bottom: 0, background: "#fff", borderTop: "1px solid var(--border-subtle)", padding: "14px 0", marginTop: 24, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <GhostBtn onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} icon="fa-solid fa-arrow-left">
          Previous
        </GhostBtn>
        <GhostBtn onClick={() => router.push("/dashboard/campaigns")}>Cancel</GhostBtn>
        <div style={{ flex: 1 }} />
        <SecondaryBtn onClick={saveDraft} disabled={busy === "draft"}>
          {busy === "draft" ? "Saving…" : "Save as Draft"}
        </SecondaryBtn>
        {step < 3 ? (
          <PrimaryBtn onClick={() => setStep((s) => Math.min(3, s + 1))} icon="fa-solid fa-arrow-right" iconAfter>Next</PrimaryBtn>
        ) : (
          <PrimaryBtn onClick={campaign.scheduledAt ? scheduleCampaign : sendNow} disabled={busy === "send"} bg={MAROON} glow="rgba(138,31,43,.36)" icon={campaign.scheduledAt ? "fa-solid fa-clock" : "fa-solid fa-paper-plane"}>
            {busy === "send" ? (campaign.scheduledAt ? "Scheduling…" : "Sending…") : campaign.scheduledAt ? "Schedule Campaign" : "Send Campaign"}
          </PrimaryBtn>
        )}
      </div>
    </div>
  );
}

function Progress({ step, onJump }: { step: number; onJump: (s: number) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, margin: "10px 0 24px" }}>
      {STEPS.map((label, i) => (
        <React.Fragment key={label}>
          <StepChip label={label} index={i} step={step} onJump={onJump} />
          {i < STEPS.length - 1 && <span style={{ flex: 1, height: 2, background: i < step ? "var(--t360-teal)" : "var(--border-default)", margin: "0 12px", minWidth: 24 }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function StepChip({ label, index, step, onJump }: { label: string; index: number; step: number; onJump: (s: number) => void }) {
  const [h, setH] = React.useState(false);
  const done = index < step;
  const active = index === step;
  return (
    <button
      onClick={() => onJump(index)}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "flex", alignItems: "center", gap: 9, background: "none", border: "none", cursor: "pointer", padding: 0, transform: h && !active ? "translateY(-1px)" : "none", transition: "transform var(--dur-fast)" }}
    >
      <span style={{
        display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: "50%", flex: "none",
        background: active ? "var(--t360-blue)" : done ? "var(--t360-teal)" : h ? "var(--blue-100)" : "var(--gray-100)",
        color: active || done ? "#fff" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13,
        boxShadow: active ? "0 4px 12px rgba(37,84,165,.32)" : h ? "0 3px 8px rgba(15,23,42,.12)" : "none",
        transition: "background var(--dur-fast), box-shadow var(--dur-fast)",
      }}>
        {done ? <i className="fa-solid fa-check" style={{ fontSize: 11 }} /> : index + 1}
      </span>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: active ? "var(--gray-900)" : h ? "var(--gray-800)" : "var(--text-muted)", transition: "color var(--dur-fast)" }}>{label}</span>
    </button>
  );
}

const backBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--t360-blue)", padding: 0 };
const ghostBtn: React.CSSProperties = { background: "transparent", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--text-muted)", padding: "11px 16px" };
const secondaryBtn: React.CSSProperties = { background: "#fff", border: "1.5px solid var(--t360-blue)", color: "var(--t360-blue)", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "11px 22px", borderRadius: "var(--radius-pill)" };
const primaryBtn: React.CSSProperties = { background: "var(--t360-blue)", border: "none", color: "#fff", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "12px 26px", borderRadius: "var(--radius-pill)" };

/* ── Footer nav buttons with hover + motion ── */
function PrimaryBtn({ children, onClick, disabled, bg, glow, icon, iconAfter }: {
  children: React.ReactNode; onClick: () => void; disabled?: boolean; bg?: string; glow?: string; icon?: string; iconAfter?: boolean;
}) {
  const [h, setH] = React.useState(false);
  const on = h && !disabled;
  const shadow = glow || "rgba(37,84,165,.34)";
  return (
    <button
      onClick={onClick} disabled={disabled}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{
        ...primaryBtn, background: bg || "var(--t360-blue)", opacity: disabled ? 0.6 : 1,
        display: "inline-flex", alignItems: "center", gap: 9, cursor: disabled ? "not-allowed" : "pointer",
        transform: on ? "translateY(-2px)" : "none",
        filter: on ? "brightness(1.07)" : "none",
        boxShadow: on ? `0 10px 22px ${shadow}` : "0 2px 6px rgba(15,23,42,.10)",
        transition: "transform var(--dur-fast), box-shadow var(--dur-fast), filter var(--dur-fast)",
      }}
    >
      {icon && !iconAfter && <i className={icon} style={{ fontSize: 12 }} />}
      {children}
      {icon && iconAfter && <i className={icon} style={{ fontSize: 12, transform: on ? "translateX(3px)" : "none", transition: "transform var(--dur-fast)" }} />}
    </button>
  );
}

function SecondaryBtn({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  const [h, setH] = React.useState(false);
  const on = h && !disabled;
  return (
    <button
      onClick={onClick} disabled={disabled}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{
        ...secondaryBtn, opacity: disabled ? 0.6 : 1, cursor: disabled ? "not-allowed" : "pointer",
        background: on ? "var(--blue-50)" : "#fff",
        transform: on ? "translateY(-2px)" : "none",
        boxShadow: on ? "0 8px 18px rgba(37,84,165,.16)" : "none",
        transition: "transform var(--dur-fast), box-shadow var(--dur-fast), background var(--dur-fast)",
      }}
    >
      {children}
    </button>
  );
}

function GhostBtn({ children, onClick, disabled, icon }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; icon?: string }) {
  const [h, setH] = React.useState(false);
  const on = h && !disabled;
  return (
    <button
      onClick={onClick} disabled={disabled}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{
        ...ghostBtn, opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex", alignItems: "center", gap: 8, borderRadius: "var(--radius-pill)",
        background: on ? "var(--gray-100)" : "transparent",
        color: on ? "var(--gray-900)" : "var(--text-muted)",
        transition: "background var(--dur-fast), color var(--dur-fast)",
      }}
    >
      {icon && <i className={icon} style={{ fontSize: 11, transform: on ? "translateX(-3px)" : "none", transition: "transform var(--dur-fast)" }} />}
      {children}
    </button>
  );
}
