"use client";
import { useMemo, useState } from "react";
import { CENTERS, DISTRICTS, ROLES, roleByKey } from "@/lib/roles";
const MAX = 1024;
async function shrink(file: File): Promise<Blob> {   // resize in the browser: faster upload, always < Vercel's 4.5 MB body limit
  const bmp = await createImageBitmap(file); const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(b => r(b!), "image/jpeg", 0.9));
}
export default function Page() {
  const [photo, setPhoto] = useState<File | null>(null), [preview, setPreview] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState<string | null>(null);
  const [role, setRole] = useState(""), [district, setDistrict] = useState(""), [center, setCenter] = useState<[string, string, string] | null>(null), [q, setQ] = useState(""), [open, setOpen] = useState(false);
  const needs = roleByKey(role)?.needs;
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase(); const list = CENTERS.filter(c => c[2] === district);
    return (s ? list.filter(c => c[0].includes(s) || c[1].toLowerCase().includes(s)) : list).slice(0, 50);
  }, [q, district]);
  const pick = (c: [string, string, string]) => { setCenter(c); setQ(""); setOpen(false); };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); if (!photo) return setErr("Please add your photograph.");
    if (needs === "center" && !center) return setErr("Please choose your Center.");
    setBusy(true);
    try {
      const f = new FormData(e.currentTarget); f.delete("photo"); f.append("photo", new File([await shrink(photo)], "photo.jpg", { type: "image/jpeg" }));
      f.set("centerCode", needs === "center" ? center![0] : "");
      const r = await fetch("/api/register", { method: "POST", body: f }); const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Submission failed"); setDone(d.reference || "OK");
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (done) return <main className="grid min-h-screen place-items-center p-4"><div className="max-w-md rounded-xl bg-white p-8 text-center shadow"><div className="text-5xl">✅</div><h1 className="mt-3 text-2xl font-semibold text-navy">Registration received</h1><p className="mt-2 text-slate-600">Thank you. Your details and photograph have been submitted. Please keep this reference: <b>{done}</b></p><p className="mt-2 text-sm text-slate-500">If your photo is unclear, the organisers may ask you for a new one.</p></div></main>;
  return (<main className="mx-auto max-w-lg p-4 sm:p-8">
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h1 className="text-2xl font-semibold text-navy">Regional Meeting Attendee Registration</h1>
      
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="block text-sm font-medium">Full name<input name="name" className="input mt-1" required maxLength={100} autoComplete="name" /></label>
      <label className="block text-sm font-medium">Designation
        <select name="role" className="input mt-1" required value={role} onChange={e => { setRole(e.target.value); setDistrict(""); setCenter(null); setQ(""); }}>
          <option value="">Select your designation</option>
          {ROLES.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select></label>

      {(needs === "center" || needs === "district") && <label className="block text-sm font-medium">District
        <select name="district" className="input mt-1" required value={district} onChange={e => { setDistrict(e.target.value); setCenter(null); setQ(""); }}>
          <option value="">Select district</option>
          {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select></label>}

      {needs === "center" && district && <div className="relative">
        <span className="block text-sm font-medium">Center</span>
        {center ? <div className="mt-1 flex items-center justify-between gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2.5">
          <span className="text-sm"><b>{center[1]}</b><br /><span className="text-slate-500">Code {center[0]} · {center[2]}</span></span>
          <button type="button" onClick={() => setCenter(null)} className="shrink-0 text-sm font-semibold text-blue-700 underline">Change</button></div>
        : <>
          <input className="input mt-1" placeholder="Search by center code or name" value={q} autoComplete="off" role="combobox" aria-expanded={open} aria-controls="center-list"
            onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
          {open && <ul id="center-list" role="listbox" className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-md border border-slate-300 bg-white shadow-lg">
            {matches.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">No center found in {district}. Try a different code or name.</li>}
            {matches.map(c => <li key={c[0]} role="option" aria-selected={false} onMouseDown={e => e.preventDefault()} onClick={() => pick(c)} className="cursor-pointer border-b border-slate-100 px-3 py-2 text-sm hover:bg-slate-100">
              <span className="font-medium">{c[1]}</span> <span className="text-slate-500">· {c[0]}</span></li>)}
          </ul>}
        </>}
      </div>}

      <div><span className="block text-sm font-medium">Photograph</span>
      <p className="text-sm text-slate-600">Fill in your details and add a clear, front-facing photograph. It is used for face-recognition attendance at the event.</p>
        <p className="mb-2 text-xs text-slate-500">Face the camera, good light, no sunglasses or mask, only you in the photo.</p>
        <input type="file" name="photo" accept="image/*" capture="user" required onChange={e => { const f = e.target.files?.[0] || null; setPhoto(f); setPreview(f ? URL.createObjectURL(f) : ""); }} className="block w-full cursor-pointer rounded-md border border-slate-300 bg-white text-sm text-slate-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-600 file:px-5 file:py-3 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-700" />
        {preview && <img src={preview} alt="Your photo preview" className="mt-3 h-40 w-40 rounded-lg object-cover" />}</div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" value="yes" required className="mt-1" /><span>I consent to my name, center, designation and photograph being collected and a face template being created <b>only</b> to mark my attendance at this event. I understand I can ask the organisers for manual check-in instead, and request deletion of my data after the event.</span></label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="w-full rounded-md bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Submitting..." : "Submit registration"}</button>
    </form></main>);
}
