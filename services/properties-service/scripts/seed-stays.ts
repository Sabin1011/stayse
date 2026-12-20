import { randomUUID } from "node:crypto";
import { mkdir, readdir } from "node:fs/promises";
import mongoose from "mongoose";
import { Property } from "../src/domain/entities/property.entity.js";
import { PropertyStatus } from "../src/domain/enums/property-status.enum.js";
import { PropertyModel } from "../src/infrastructure/database/mongodb/models/property.model.js";
import { PropertyMapper } from "../src/infrastructure/mappers/property.mapper.js";
import { createPropertySchema } from "../src/presentation/validators/property.validator.js";
import { photoFiles, syncPhotos } from "./demo-photos.js";
import { demoStays } from "./demo-stays.js";

// Local Compose only. Never use a connection string from the service environment.
const uri = "mongodb://127.0.0.1:27017/stayse_properties";
const fallbackHostId = "d36c8a24-0a50-41fb-b781-8a065ff5608d";
const reviewer = "stayse-local-demo";
const photos = new URL("../../../demo-stay-photos/", import.meta.url);

async function prepare() {
  await mkdir(photos, { recursive: true });
  const names = (await readdir(photos, { withFileTypes: true }))
    .filter(file => file.isFile()).map(file => file.name);
  const now = new Date();
  const listings = [];
  for (const { key, details } of demoStays) {
    const id = new mongoose.Types.ObjectId("de7057a900000000000000" + key);
    const data = createPropertySchema.parse(details);
    const property = new Property({
      ...data, id: id.toString(), hostId: fallbackHostId, images: [], status: PropertyStatus.DRAFT,
      createdAt: now, updatedAt: now,
    });
    const files = photoFiles(names, key);
    property.addImage({
      id: randomUUID(), publicId: "demo/" + key + "/0", imageUrl: "/demo-stay.svg", uploadedAt: now,
    });
    property.submitForReview();
    property.reviewByAdmin(reviewer, "APPROVE", "Fictional local demo listing");
    const doc = new PropertyModel({ _id: id, ...PropertyMapper.toPersistence(property) });
    await doc.validate();
    listings.push({ doc, files });
    console.log(key, data.basicDetails.title, data.location.city, data.basicDetails.propertyType,
      data.pricing.pricePerNight, files.length ? files.join(", ") : "no staged photos");
  }
  return listings;
}

async function seed() {
  const listings = await prepare();
  if (process.argv.includes("--preview")) return;
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 5000 });
  const hostIds = await mongoose.connection.collection("host_accounts").distinct("userId");
  hostIds.sort();
  let added = 0;
  let photosUpdated = 0;
  for (const [index, { doc, files }] of listings.entries()) {
    const current = await PropertyModel.findById(doc._id).lean();
    if (current && current.review?.reviewedByUserId !== reviewer) {
      throw new Error("Refusing to change an unrelated listing: " + doc._id);
    }
    let images = doc.images;
    if (files.length) {
      const { CloudinaryImageStorage } = await import("../src/infrastructure/storage/cloudinary-image-storage.js");
      images = await syncPhotos(new CloudinaryImageStorage(), photos, files, doc.id, current?.images ?? []);
    }
    if (!current) {
      if (hostIds.length) doc.hostId = hostIds[index % hostIds.length];
      doc.images = images;
      await doc.save();
      added++;
      continue;
    }
    if (!files.length || (current.images.length === images.length &&
        current.images.every((image, i) => image.publicId === images[i]?.publicId))) continue;
    const result = await PropertyModel.updateOne(
      { _id: doc._id, hostId: current.hostId, updatedAt: current.updatedAt },
      { $set: { images } }, { runValidators: true },
    );
    if (!result.matchedCount) throw new Error("Listing changed during upload. Rerun the import.");
    photosUpdated += result.modifiedCount;
  }
  console.log({ added, photosUpdated, unchanged: listings.length - added - photosUpdated });
}

try {
  await seed();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Cloudinary upload failed. Check configuration and retry.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
