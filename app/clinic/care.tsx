"use client";
// My Care phase 2, therapist side: exercise library, templates, a patient's
// programme (draft → preview → publish), and the review queue. Every call goes
// through clinic-api, which re-checks membership and the patient link. No AI.

import { useEffect, useState } from "react";
import { api } from "./live";
import { btnPri, btnSec, t } from "./extras";
import { liquid as apple } from "./glass";

const field = "w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[14px] text-white outline-none placeholder:text-white/40 focus:border-white/50";
const num = "w-16 rounded-xl border border-white/20 bg-white/10 px-2 py-2 text-[14px] text-white outline-none focus:border-white/50";
const h1 = "pt-10 text-[clamp(34px,4vw,54px)] font-light leading-[1.02] tracking-[-.03em] md:pt-16";
const h2 = "text-[12px] font-semibold uppercase tracking-[.16em] text-white/75";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type Item = { exercise_id?: string | null; name: string; guidance?: string | null; sets?: number | null; reps?: number | null; duration_s?: number | null; rest_s?: number | null; resistance?: string | null; note?: string | null; media_url?: string | null };
export type Session = { title: string; items: Item[] };
type Exercise = { id: string; name: string; guidance: string | null; media_url: string | null };
type Template = { id: string; name: string; sessions: Session[] };
type PatientRef = { id: string; name: string };

export function prescription(i: Item) {
  const d = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}` : `${s} s`);
  const p: string[] = [];
  if (i.sets && i.reps) p.push(`${i.sets} × ${i.reps}`);
  else if (i.sets && i.duration_s) p.push(`${i.sets} × ${d(i.duration_s)}`);
  else if (i.reps) p.push(`${i.reps} reps`);
  else if (i.duration_s) p.push(d(i.duration_s));
  if (i.rest_s) p.push(`${d(i.rest_s)} rest`);
  if (i.resistance) p.push(i.resistance);
  return p.join(" · ");
}

const blankSession = (n: number): Session => ({ title: `Session ${n}`, items: [{ name: "" }] });
const fmtDate = (s: string) => new Date(s.length === 10 ? s + "T12:00:00Z" : s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

// ── Sessions editor (shared by templates and patient drafts) ─────────

function SessionsEditor({ sessions, set, library }: { sessions: Session[]; set: (s: Session[]) => void; library: Exercise[] }) {
  const upd = (si: number, fn: (s: Session) => Session) => set(sessions.map((s, k) => (k === si ? fn(s) : s)));
  const updItem = (si: number, ii: number, patch: Partial<Item>) => upd(si, (s) => ({ ...s, items: s.items.map((x, k) => (k === ii ? { ...x, ...patch } : x)) }));
  const n = (v: string) => (v === "" ? null : Math.max(0, Math.round(Number(v))) || null);
  return (
    <div className="space-y-4">
      {sessions.map((s, si) => (
        <div key={si} className="rounded-2xl border border-white/15 bg-white/[.05] p-4">
          <div className="flex items-center gap-2">
            <input aria-label="Session title" className={field} value={s.title} onChange={(e) => upd(si, (x) => ({ ...x, title: e.target.value }))} />
            {sessions.length > 1 && <button className={btnSec} onClick={() => set(sessions.filter((_, k) => k !== si))}>Remove session</button>}
          </div>
          <div className="mt-3 space-y-3">
            {s.items.map((it, ii) => (
              <div key={ii} className="rounded-xl border border-white/10 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input list="dg-exercises" aria-label="Exercise" placeholder="Exercise" className={`${field} min-w-[200px] flex-1`} value={it.name}
                    onChange={(e) => {
                      const ex = library.find((x) => x.name === e.target.value);
                      updItem(si, ii, ex ? { name: ex.name, exercise_id: ex.id, guidance: it.guidance || ex.guidance, media_url: it.media_url || ex.media_url } : { name: e.target.value, exercise_id: null });
                    }} />
                  <label className="text-[12px] text-white/60">Sets <input type="number" min={1} className={num} value={it.sets ?? ""} onChange={(e) => updItem(si, ii, { sets: n(e.target.value) })} /></label>
                  <label className="text-[12px] text-white/60">Reps <input type="number" min={1} className={num} value={it.reps ?? ""} onChange={(e) => updItem(si, ii, { reps: n(e.target.value) })} /></label>
                  <label className="text-[12px] text-white/60">Hold s <input type="number" min={5} className={num} value={it.duration_s ?? ""} onChange={(e) => updItem(si, ii, { duration_s: n(e.target.value) })} /></label>
                  <label className="text-[12px] text-white/60">Rest s <input type="number" min={0} className={num} value={it.rest_s ?? ""} onChange={(e) => updItem(si, ii, { rest_s: n(e.target.value) })} /></label>
                  <div className="flex gap-1">
                    <button aria-label="Move up" className={btnSec} disabled={ii === 0} onClick={() => upd(si, (x) => { const a = [...x.items]; [a[ii - 1], a[ii]] = [a[ii], a[ii - 1]]; return { ...x, items: a }; })}>↑</button>
                    <button aria-label="Remove exercise" className={btnSec} disabled={s.items.length === 1} onClick={() => upd(si, (x) => ({ ...x, items: x.items.filter((_, k) => k !== ii) }))}>✕</button>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <input placeholder="Resistance (optional)" className={field} value={it.resistance ?? ""} onChange={(e) => updItem(si, ii, { resistance: e.target.value || null })} />
                  <input placeholder="Note for this client (optional)" className={field} value={it.note ?? ""} onChange={(e) => updItem(si, ii, { note: e.target.value || null })} />
                  <textarea placeholder="How to do it" rows={2} className={`${field} md:col-span-2`} value={it.guidance ?? ""} onChange={(e) => updItem(si, ii, { guidance: e.target.value || null })} />
                </div>
              </div>
            ))}
            <button className={btnSec} onClick={() => upd(si, (x) => ({ ...x, items: [...x.items, { name: "" }] }))}>+ Exercise</button>
          </div>
        </div>
      ))}
      <button className={btnSec} onClick={() => set([...sessions, blankSession(sessions.length + 1)])}>+ Session</button>
      <datalist id="dg-exercises">{library.map((e) => <option key={e.id} value={e.name} />)}</datalist>
    </div>
  );
}

/** What the client will see, before publishing. */
function ClientPreview({ sessions, title }: { sessions: Session[]; title: string }) {
  return (
    <div className="rounded-[28px] border border-white/15 bg-black/80 p-5 text-white">
      <p className="text-[11px] uppercase tracking-[.16em] text-white/45">Preview · what the client sees</p>
      <p className="mt-2 text-[22px] font-semibold">{title}</p>
      {sessions.map((s, i) => (
        <div key={i} className="mt-4 rounded-2xl bg-white/[.06] p-4">
          <p className="text-[11px] uppercase tracking-[.16em] text-white/45">Session {i + 1}</p>
          <p className="text-[16px] font-medium">{s.title}</p>
          {s.items.filter((x) => x.name.trim()).map((it, k) => (
            <div key={k} className="mt-2 flex justify-between gap-3 text-[14px]">
              <span>{it.name}</span><span className="text-[#E6E46C]">{prescription(it)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Library & templates ───────────────────────────────────────────────

export function ProgrammesView({ clinicId, patients, toast }: { clinicId: string; patients: PatientRef[]; toast: (s: string) => void }) {
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [ex, setEx] = useState({ name: "", guidance: "", media_url: "" });
  const [tpl, setTpl] = useState<{ id?: string; name: string; sessions: Session[] } | null>(null);
  const [pid, setPid] = useState<string>("");
  const load = () => {
    api<{ exercises: Exercise[] }>("exercises", { clinic_id: clinicId }).then((r) => setLibrary(r.exercises)).catch(() => {});
    api<{ templates: Template[] }>("templates", { clinic_id: clinicId }).then((r) => setTemplates(r.templates)).catch(() => {});
  };
  useEffect(load, [clinicId]);

  const saveEx = async () => {
    try { await api("exercise_save", { clinic_id: clinicId, ...ex }); setEx({ name: "", guidance: "", media_url: "" }); load(); toast("Exercise added"); }
    catch (e: any) { toast(e.message); }
  };
  const saveTpl = async () => {
    if (!tpl) return;
    try { await api("template_save", { clinic_id: clinicId, ...tpl }); setTpl(null); load(); toast("Template saved"); }
    catch (e: any) { toast(e.message); }
  };

  if (pid) return <PlanEditor clinicId={clinicId} patient={patients.find((p) => p.id === pid)!} library={library} templates={templates} back={() => setPid("")} toast={toast} />;

  return (
    <div>
      <h1 className={h1}>{t("Programmes")}</h1>
      <p className="mt-2 text-[16px] text-white/75">Build exercise plans and send them to clients&apos; My Care. Nothing changes for a client until you publish.</p>

      <section className={`${apple} mt-8 p-5`}>
        <p className={h2}>Client programmes</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {patients.length === 0 && <p className="text-white/60">No connected clients yet.</p>}
          {patients.map((p) => <button key={p.id} className={btnSec} onClick={() => setPid(p.id)}>{p.name}</button>)}
        </div>
      </section>

      <section className={`${apple} mt-6 p-5`}>
        <div className="flex items-center justify-between"><p className={h2}>Templates</p>{!tpl && <button className={btnSec} onClick={() => setTpl({ name: "", sessions: [blankSession(1)] })}>+ New template</button>}</div>
        {tpl ? (
          <div className="mt-4 space-y-4">
            <input placeholder="Template name, e.g. Knee, weeks 1–4" className={field} value={tpl.name} onChange={(e) => setTpl({ ...tpl, name: e.target.value })} />
            <SessionsEditor sessions={tpl.sessions} set={(s) => setTpl({ ...tpl, sessions: s })} library={library} />
            <div className="flex gap-2"><button className={btnPri} onClick={saveTpl}>Save template</button><button className={btnSec} onClick={() => setTpl(null)}>Cancel</button></div>
            <p className="text-[12px] text-white/50">Editing a template never changes plans already given to clients: each client gets a copy.</p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-white/10">
            {templates.length === 0 && <p className="py-2 text-white/60">No templates yet.</p>}
            {templates.map((x) => (
              <div key={x.id} className="flex items-center gap-3 py-3">
                <span className="flex-1">{x.name} <span className="text-white/50">· {x.sessions.length} session{x.sessions.length === 1 ? "" : "s"}</span></span>
                <button className={btnSec} onClick={() => setTpl({ id: x.id, name: x.name, sessions: x.sessions })}>Edit</button>
                <button className={btnSec} onClick={async () => { await api("template_archive", { clinic_id: clinicId, id: x.id }); load(); }}>Archive</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={`${apple} mt-6 p-5`}>
        <p className={h2}>Exercise library</p>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_2fr_1fr_auto]">
          <input placeholder="Name" className={field} value={ex.name} onChange={(e) => setEx({ ...ex, name: e.target.value })} />
          <input placeholder="How to do it" className={field} value={ex.guidance} onChange={(e) => setEx({ ...ex, guidance: e.target.value })} />
          <input placeholder="Video link (https, optional)" className={field} value={ex.media_url} onChange={(e) => setEx({ ...ex, media_url: e.target.value })} />
          <button className={btnPri} disabled={!ex.name.trim()} onClick={saveEx}>Add</button>
        </div>
        <div className="mt-3 divide-y divide-white/10">
          {library.map((x) => (
            <div key={x.id} className="flex items-center gap-3 py-2.5 text-[14px]">
              <span className="w-48 shrink-0 font-medium">{x.name}</span>
              <span className="flex-1 truncate text-white/60">{x.guidance}</span>
              <button className={btnSec} onClick={async () => { await api("exercise_archive", { clinic_id: clinicId, id: x.id }); load(); }}>Archive</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ── One client's programme ───────────────────────────────────────────

function PlanEditor({ clinicId, patient, library, templates, back, toast }: { clinicId: string; patient: PatientRef; library: Exercise[]; templates: Template[]; back: () => void; toast: (s: string) => void }) {
  const [plan, setPlan] = useState<any>(undefined);
  const [sessions, setSessions] = useState<Session[]>([blankSession(1)]);
  const [title, setTitle] = useState("Your programme");
  const [weekdays, setWeekdays] = useState<number[]>([1, 3, 5]);
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10));
  const [effective, setEffective] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await api<{ plan: any }>("plan_get", { clinic_id: clinicId, patient_id: patient.id }).catch((e) => { toast(e.message); return { plan: null }; });
    setPlan(r.plan);
    if (r.plan) {
      setTitle(r.plan.title); setWeekdays(r.plan.weekdays); setStart(r.plan.start_date); setEffective(r.plan.today);
      setSessions(r.plan.draft ?? r.plan.versions?.[0]?.sessions ?? [blankSession(1)]);
    }
  };
  useEffect(() => { load(); }, [patient.id]);

  const version = plan?.current_version ?? 0;
  const saveDraft = async () => {
    await api("plan_save_draft", { clinic_id: clinicId, patient_id: patient.id, title, weekdays, start_date: start, sessions });
  };
  const publish = async () => {
    setBusy(true);
    try {
      await saveDraft();
      const r = await api<{ version: number }>("plan_publish", { clinic_id: clinicId, patient_id: patient.id, expected_version: version, effective_from: version ? effective : start, change_note: note });
      toast(`Published version ${r.version}`); setPreview(false); setNote(""); await load();
    } catch (e: any) { toast(e.message); if (e.status === 409) await load(); }
    setBusy(false);
  };
  const setStatus = async (status: string) => {
    try { await api("plan_set_status", { clinic_id: clinicId, patient_id: patient.id, status }); toast(status === "paused" ? "Programme paused" : status === "ended" ? "Programme ended" : "Programme resumed"); await load(); }
    catch (e: any) { toast(e.message); }
  };
  const valid = sessions.every((s) => s.items.length && s.items.every((i) => i.name.trim()));

  if (plan === undefined) return <p className="pt-16 text-white/70">Loading…</p>;
  const pr = plan?.progress;
  return (
    <div>
      <button className={`${btnSec} mt-8`} onClick={back}>← Programmes</button>
      <h1 className={h1}>{patient.name}</h1>
      <p className="mt-2 text-[16px] text-white/75">
        {version === 0 ? "No plan published yet." : `Version ${version} · ${plan.status}`}
        {pr && pr.due > 0 && ` · ${pr.completed} of ${pr.due} sessions completed (${pr.partial} partly, ${pr.skipped} skipped, ${pr.unreported} not reported)`}
      </p>
      {version > 0 && plan.status !== "ended" && (
        <div className="mt-4 flex gap-2">
          {plan.status === "active" ? <button className={btnSec} onClick={() => setStatus("paused")}>Pause programme</button> : <button className={btnSec} onClick={() => setStatus("active")}>Resume programme</button>}
          <button className={btnSec} onClick={() => confirm("End this programme? Unstarted sessions are cancelled; history is kept.") && setStatus("ended")}>End programme</button>
        </div>
      )}

      <section className={`${apple} mt-6 grid gap-6 p-5 xl:grid-cols-[1fr_360px]`}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 text-[12px] text-white/60">Programme name<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            {templates.length > 0 && (
              <label className="text-[12px] text-white/60">Start from template
                <select className={field} defaultValue="" onChange={(e) => { const tp = templates.find((x) => x.id === e.target.value); if (tp) { setSessions(structuredClone(tp.sessions)); setTitle(tp.name); } }}>
                  <option value="" disabled>Choose…</option>{templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <div>
            <p className="text-[12px] text-white/60">Days</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => { const on = weekdays.includes(i + 1); return (
                <button key={d} aria-pressed={on} onClick={() => setWeekdays(on ? weekdays.filter((x) => x !== i + 1) : [...weekdays, i + 1].sort())}
                  className={`rounded-full px-3 py-1.5 text-[13px] ${on ? "bg-[#E6E46C] font-semibold text-[#111518]" : "bg-white/10 text-white/80"}`}>{d}</button>); })}
            </div>
            <p className="mt-1 text-[12px] text-white/50">Sessions run in order on these days and repeat.</p>
          </div>
          {version === 0 && <label className="block text-[12px] text-white/60">Start date<input type="date" className={field} value={start} onChange={(e) => setStart(e.target.value)} /></label>}
          <SessionsEditor sessions={sessions} set={setSessions} library={library} />
        </div>
        <div className="space-y-4">
          {preview && <ClientPreview sessions={sessions} title={title} />}
          {version > 0 && (
            <>
              <label className="block text-[12px] text-white/60">Changes apply from<input type="date" className={field} value={effective} min={plan.today} onChange={(e) => setEffective(e.target.value)} /></label>
              <label className="block text-[12px] text-white/60">What changed (the client sees this)<textarea rows={2} className={field} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Friday's session is shorter." /></label>
              <p className="text-[12px] text-white/50">Sessions already started or done stay as they were. Only future sessions change.</p>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <button className={btnSec} disabled={!valid} onClick={async () => { try { await saveDraft(); toast("Draft saved"); } catch (e: any) { toast(e.message); } }}>Save draft</button>
            {!preview ? <button className={btnPri} disabled={!valid || !weekdays.length} onClick={() => setPreview(true)}>Preview</button>
              : <button className={btnPri} disabled={busy || !valid || !weekdays.length} onClick={publish}>{version === 0 ? "Publish to client" : `Publish version ${version + 1}`}</button>}
          </div>
        </div>
      </section>

      {plan?.results?.length > 0 && (
        <section className={`${apple} mt-6 p-5`}>
          <p className={h2}>Reports</p>
          <div className="mt-2 divide-y divide-white/10">
            {plan.results.slice(0, 20).map((r: any) => <ResultRow key={r.id} r={r} names={(() => { const inst = plan.instances.find((x: any) => x.id === r.instance_id); const v = plan.versions.find((x: any) => x.version === inst?.version); return v?.sessions?.[inst?.session_index]?.items?.map((x: any) => x.name); })()} />)}
          </div>
        </section>
      )}
    </div>
  );
}

const OUTCOME: Record<string, string> = { completed: "Completed", partial: "Partly done", skipped: "Skipped" };
function ResultRow({ r, who, action, names }: { r: any; who?: string; action?: React.ReactNode; names?: string[] }) {
  return (
    <div className="flex flex-wrap items-start gap-3 py-3 text-[14px]">
      <div className="flex-1">
        <p>{who && <span className="font-medium">{who} · </span>}{OUTCOME[r.outcome]}{r.feeling && ` · felt ${r.feeling}`}{r.discomfort != null && ` · discomfort ${r.discomfort}/10`}</p>
        {r.comment && <p className="mt-1 text-white/75">“{r.comment}”</p>}
        {r.items?.some((i: any) => i.note) && <p className="mt-1 text-white/55">{r.items.filter((i: any) => i.note).map((i: any) => `${names?.[i.index] ?? `Exercise ${i.index + 1}`}: ${i.note}`).join(" · ")}</p>}
        <p className="mt-1 text-[12px] text-white/45">Sent {fmtDate(r.submitted_at)}{r.scheduled_date && ` · for ${fmtDate(r.scheduled_date)}`}{r.version && ` · plan v${r.version}`}{r.acknowledged_at && " · seen"}</p>
      </div>
      {action}
    </div>
  );
}

// ── Review queue ─────────────────────────────────────────────────────

export function ReviewView({ clinicId, names, open, toast }: { clinicId: string; names: Record<string, string>; open: (id: string) => void; toast: (s: string) => void }) {
  const [q, setQ] = useState<{ feedback: any[]; overdue: any[] } | null>(null);
  const load = () => api<{ feedback: any[]; overdue: any[] }>("review_queue", { clinic_id: clinicId }).then(setQ).catch(() => setQ({ feedback: [], overdue: [] }));
  useEffect(() => { load(); }, [clinicId]);
  const ack = async (id: string) => { try { await api("acknowledge", { clinic_id: clinicId, result_id: id }); load(); } catch (e: any) { toast(e.message); } };
  const who = (pid: string, label?: string | null) => names[pid] ?? label ?? "Client";
  return (
    <div>
      <h1 className={h1}>{t("Review")}</h1>
      <p className="mt-2 text-[16px] text-white/75">Session reports waiting for you, then sessions that weren&apos;t reported. Clients are told reports aren&apos;t for urgent problems.</p>
      <section className={`${apple} mt-6 px-5 py-2`}>
        <p className={`${h2} pt-3`}>New reports</p>
        {q === null && <p className="py-3 text-white/60">Loading…</p>}
        {q?.feedback.length === 0 && <p className="py-3 text-white/60">Nothing to review.</p>}
        <div className="divide-y divide-white/10">
          {q?.feedback.map((r) => <ResultRow key={r.id} r={r} names={r.item_names} who={who(r.patient_id, r.patient_label)}
            action={<div className="flex gap-2"><button className={btnSec} onClick={() => open(r.patient_id)}>Open</button><button className={btnPri} onClick={() => ack(r.id)}>Mark seen</button></div>} />)}
        </div>
      </section>
      <section className={`${apple} mt-6 px-5 py-2`}>
        <p className={`${h2} pt-3`}>Not reported</p>
        {q?.overdue.length === 0 && <p className="py-3 text-white/60">All due sessions are reported.</p>}
        <div className="divide-y divide-white/10">
          {q?.overdue.map((o) => (
            <div key={o.instance_id} className="flex items-center gap-3 py-3 text-[14px]">
              <span className="flex-1"><span className="font-medium">{who(o.patient_id, o.patient_label)}</span> · session {o.session_number} on {fmtDate(o.scheduled_date)}</span>
              <button className={btnSec} onClick={() => open(o.patient_id)}>Open</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
