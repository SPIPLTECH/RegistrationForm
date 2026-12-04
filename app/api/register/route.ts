import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { participants } from "@/lib/db";
import { participantIdFor } from "@/lib/ids";

export const runtime = "nodejs";
const hits = new Map<string, number[]>(); // best-effort per-instance limiter
const limited = (ip: string) => { const t = Date.now(), a = (hits.get(ip) || []).filter(x => t - x < 3600_000); a.push(t); hits.set(ip, a); return a.length > 15; };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const field = z.string().trim().min(1).max(100);

export async function POST(req: NextRequest) {
  try {
    if ((process.env.REGISTRATION_OPEN ?? "true") === "false") return bad("Registration is closed.", 403);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    if (limited(ip)) return bad("Too many submissions from this network. Please try again later.", 429);
    const f = await req.formData();
    if (f.get("website")) return NextResponse.json({ ok: true }); // honeypot: bots fill hidden field
    if (f.get("consent") !== "yes") return bad("Consent is required to register.");
    const p = z.object({ name: field, centerCode: field, designation: field }).safeParse({ name: f.get("name"), centerCode: f.get("centerCode"), designation: f.get("designation") });
    if (!p.success) return bad("Name, Center Code and Designation are required.");
    const centerCode = p.data.centerCode.toUpperCase();
    const allowed = (process.env.ALLOWED_CENTER_CODES || "").split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
    if (allowed.length && !allowed.includes(centerCode)) return bad("Unknown Center Code. Please check with your ALC.");
    const photo = f.get("photo");
    if (!(photo instanceof File) || !/^image\/(jpeg|png|webp)$/.test(photo.type)) return bad("Please upload a JPG, PNG or WEBP photograph.");
    if (photo.size > 4 * 1024 * 1024) return bad("Photograph is too large (max 4 MB).");

    const pid = participantIdFor(p.data.name, centerCode);
    const col = await participants();
    if (await col.findOne({ participantId: pid }, { projection: { _id: 1 } })) return bad("This person is already registered for this Center Code.", 409);

    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
    const buf = Buffer.from(await photo.arrayBuffer());
    const up: any = await new Promise((res, rej) => cloudinary.uploader.upload_stream({ public_id: `smart-attendance/participants/${pid}`, type: "authenticated", overwrite: true, resource_type: "image" }, (e, r) => (e ? rej(e) : res(r))).end(buf));

    const now = new Date();
    try {
      await col.insertOne({ participantId: pid, name: p.data.name, centerCode, designation: p.data.designation, registrationStatus: "REGISTERED", isActive: true, source: "FORM",
        photograph: { publicId: up.public_id, secureUrl: up.secure_url, originalFilename: photo.name || "photo.jpg", uploadedAt: now },
        faceEnrollment: { status: "PENDING" }, consentAt: now, createdAt: now, updatedAt: now } as any);
    } catch (e: any) { if (e?.code === 11000) return bad("This person is already registered for this Center Code.", 409); throw e; }
    return NextResponse.json({ ok: true, reference: pid });
  } catch (e) { console.error("[register]", e); return bad("Something went wrong. Please try again.", 500); }
}
