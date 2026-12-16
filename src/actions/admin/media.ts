"use server";

/**
 * Signing a photo or film upload to Cloudinary (Stage 8.3,
 * prompts/admin-catalogue-redesign.md).
 *
 * ## How an upload works
 *
 * The browser sends the file **straight to Cloudinary**, so a 40 MB film never
 * passes through this server. What it needs from here is a signature: the
 * upload parameters, sorted, joined and hashed with `CLOUDINARY_API_SECRET`
 * (Cloudinary's signed-upload scheme). The secret never leaves the server;
 * the browser receives only the signature, the public API key, the cloud name
 * and a timestamp Cloudinary rejects after one hour.
 *
 * ## What the signature pins
 *
 *  - `folder` — only under `khem/`, so a signature cannot be used to write
 *    anywhere else in the account;
 *  - `allowed_formats` — Cloudinary itself refuses any other file type;
 *  - `timestamp` — valid for an hour.
 *
 * `requireAdmin()` first, as every action here: a signature is a permission.
 * Nothing is logged but the folder and the actor.
 */

import { createHash } from "node:crypto";

import { z } from "zod";

import { requireAdmin } from "@/src/lib/admin/auth";

const FORMATS = {
  image: "jpg,jpeg,png,webp,avif",
  video: "mp4,webm,mov",
} as const;

const signSchema = z.object({
  kind: z.enum(["image", "video"]),
  folder: z
    .string()
    .trim()
    .regex(/^khem\/[a-z0-9][a-z0-9/_-]{0,80}$/, "That folder is not allowed."),
});

export type SignedUpload =
  | {
      ok: true;
      uploadUrl: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
      allowedFormats: string;
    }
  | { ok: false; message: string };

export async function signMediaUpload(input: unknown): Promise<SignedUpload> {
  const actor = await requireAdmin();

  const parsed = signSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That upload could not be prepared." };

  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud || !apiKey || !secret) {
    return {
      ok: false,
      message: "Uploading is not connected on this server yet. Paste the photo's address instead.",
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = FORMATS[parsed.data.kind];
  const params: Record<string, string | number> = {
    allowed_formats: allowedFormats,
    folder: parsed.data.folder,
    timestamp,
  };
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const signature = createHash("sha1").update(toSign + secret).digest("hex");

  console.info(`[admin] ${actor.email} signed a ${parsed.data.kind} upload to ${parsed.data.folder}`);

  return {
    ok: true,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloud}/${parsed.data.kind}/upload`,
    apiKey,
    timestamp,
    signature,
    folder: parsed.data.folder,
    allowedFormats,
  };
}
