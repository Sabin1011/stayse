import { createHash, randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import type { PropertyImage } from "../src/domain/entities/property.entity.js";
import type { CloudinaryImageStorage } from "../src/infrastructure/storage/cloudinary-image-storage.js";

const maxBytes = 5 * 1024 * 1024;
const filename = /^(\d{2})(?:-([1-9]\d?))?\.(jpe?g|webp|png)$/i;
const slotOf = (name: string) => Number(filename.exec(name)?.[2] ?? 1);

export function photoFiles(names: string[], key: string) {
  const files = names.filter(name => filename.exec(name)?.[1] === key);
  if (new Set(files.map(slotOf)).size !== files.length) {
    throw new Error(`Duplicate photo number for stay ${key}. Use ${key}.jpg, ${key}-2.jpg, etc.`);
  }
  return files.sort((a, b) => slotOf(a) - slotOf(b));
}

async function readPhoto(directory: URL, name: string) {
  const path = new URL(name, directory);
  if ((await stat(path)).size > maxBytes) throw new Error(`${name} exceeds 5 MiB`);
  const file = await readFile(path);
  const signature = file.subarray(0, 12).toString("hex");
  const valid = signature.startsWith("ffd8ff") || signature.startsWith("89504e470d0a1a0a")
    || /^52494646.{8}57454250/.test(signature);
  if (!valid || file.length > maxBytes) throw new Error(`Expected JPEG, PNG or WebP for ${name}`);
  return file;
}

export async function syncPhotos(
  storage: Pick<CloudinaryImageStorage, "upload">, directory: URL, files: string[],
  propertyId: string, current: PropertyImage[],
) {
  const folder = `stayse/properties/${propertyId}`;
  const slots = new Map<number, PropertyImage>();
  for (const image of current) {
    if (image.imageUrl === "/demo-stay.svg") continue;
    const local = image.imageUrl.startsWith("/demo-stays/") && image.publicId.startsWith("demo/");
    const match = image.publicId.startsWith(folder + "/") && /\/demo-(\d+)-[a-f0-9]{64}$/.exec(image.publicId);
    if (!local && !match) throw new Error("Refusing to replace host-managed images.");
    const slot = match ? Number(match[1]) : slotOf(image.imageUrl.slice("/demo-stays/".length));
    slots.set(slot, image);
  }
  if (new Set([...slots.keys(), ...files.map(slotOf)]).size > 20) {
    throw new Error("Maximum 20 property images allowed");
  }

  for (const name of files) {
    const slot = slotOf(name);
    const file = await readPhoto(directory, name);
    // Stable names let retries reuse assets after interrupted imports.
    const asset = `demo-${slot}-${createHash("sha256").update(file).digest("hex")}`;
    const previous = slots.get(slot);
    if (previous?.publicId === folder + "/" + asset) continue;
    const uploaded = await storage.upload(file, folder, asset);
    slots.set(slot, { ...uploaded, id: previous?.id ?? randomUUID(), uploadedAt: new Date() });
  }
  return [...slots.entries()].sort(([a], [b]) => a - b).map(([, image], displayOrder) => ({
    ...image, displayOrder, isPrimary: displayOrder === 0,
  }));
}
