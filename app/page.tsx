"use client";
import { useState } from "react";
const MAX = 1024;
async function shrink(file: File): Promise<Blob> {   // resize in the browser: faster upload, always < Vercel's 4.5 MB body limit
  const bmp = await createImageBitmap(file); const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(b => r(b!), "image/jpeg", 0.9));
}
export default function Page() {
  const [photo, setPhoto] = useState<File | null>(null), [preview, setPreview] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); if (!photo) return setErr("Please add your photograph."); setBusy(true);
    try {
      const f = new FormData(e.currentTarget); f.delete("photo"); f.append("photo", new File([await shrink(photo)], "photo.jpg", { type: "image/jpeg" }));
      const r = await fetch("/api/register", { method: "POST", body: f }); const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Submission failed"); setDone(d.reference || "OK");
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (done) return <main className="grid min-h-screen place-items-center p-4"><div className="max-w-md rounded-xl bg-white p-8 text-center shadow"><div className="text-5xl">✅</div><h1 className="mt-3 text-2xl font-semibold text-navy">Registration received</h1><p className="mt-2 text-slate-600">Thank you. Your details and photograph have been submitted. Please keep this reference: <b>{done}</b></p><p className="mt-2 text-sm text-slate-500">If your photo is unclear, the organisers may ask you for a new one.</p></div></main>;
  return (<main className="mx-auto max-w-lg p-4 sm:p-8">
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h1 className="text-2xl font-semibold text-navy">Participant Registration</h1>
      <p className="text-sm text-slate-600">Fill in your details and add a clear, front-facing photograph. It is used for face-recognition attendance at the event.</p>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="block text-sm font-medium">Full name<input name="name" className="input mt-1" required maxLength={100} autoComplete="name" /></label>
      <label className="block text-sm font-medium">Center Code<input name="centerCode" className="input mt-1 uppercase" required maxLength={30} placeholder="e.g. 14210000" /></label>
      <label className="block text-sm font-medium">Designation<input name="designation" className="input mt-1" required maxLength={100} placeholder="e.g. ALC Coordinator" /></label>
      <div><span className="block text-sm font-medium">Photograph</span>
        <p className="mb-2 text-xs text-slate-500">Face the camera, good light, no sunglasses or mask, only you in the photo.</p>
        <input type="file" name="photo" accept="image/*" capture="user" required onChange={e => { const f = e.target.files?.[0] || null; setPhoto(f); setPreview(f ? URL.createObjectURL(f) : ""); }} className="block w-full cursor-pointer rounded-md border border-slate-300 bg-white text-sm text-slate-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-600 file:px-5 file:py-3 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-700" />
        {preview && <img src={preview} alt="Your photo preview" className="mt-3 h-40 w-40 rounded-lg object-cover" />}</div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" value="yes" required className="mt-1" /><span>I consent to my name, center, designation and photograph being collected and a face template being created <b>only</b> to mark my attendance at this event. I understand I can ask the organisers for manual check-in instead, and request deletion of my data after the event.</span></label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="w-full rounded-md bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Submitting..." : "Submit registration"}</button>
    </form></main>);
}
