import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { photoFiles, syncPhotos } from "./demo-photos.js";

test("groups photos by stay and orders cover before numbered extras", () => {
  assert.deepEqual(photoFiles(["02.png", "01-10.jpg", "01.webp", "01-2.JPG", "01.txt"], "01"),
    ["01.webp", "01-2.JPG", "01-10.jpg"]);
  assert.throws(() => photoFiles(["01.jpg", "01-1.png"], "01"), /Duplicate/);
});

test("retries reuse image IDs and uploading a new cover preserves unstaged extras", async t => {
  const dir = await mkdtemp(join(tmpdir(), "stayse-photos-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const folder = pathToFileURL(dir + "/");
  const calls: string[] = [];
  const storage = {
    async upload(_file: Buffer, path: string, asset?: string) {
      const publicId = path + "/" + asset;
      calls.push(publicId);
      return { publicId, imageUrl: "https://example.org/" + publicId };
    },
  };
  const files = ["01.jpg", "01-2.jpg"];
  for (const name of files) await writeFile(new URL(name, folder), Buffer.from("ffd8ffffd9", "hex"));
  const first = await syncPhotos(storage, folder, files, "stay", []);
  assert.deepEqual(first.map(image => image.isPrimary), [true, false]);
  assert.match(first[0]!.publicId, /^stayse\/properties\/stay\/demo-1-/);
  assert.deepEqual(await syncPhotos(storage, folder, files, "stay", first), first);
  assert.equal(calls.length, 2);
  await writeFile(new URL("01.jpg", folder), Buffer.from("ffd8ff00ffd9", "hex"));
  const changed = await syncPhotos(storage, folder, ["01.jpg"], "stay", first);
  assert.equal(calls.length, 3);
  assert.equal(first[0]!.id, changed[0]!.id);
  assert.notEqual(first[0]!.imageUrl, changed[0]!.imageUrl);
  assert.deepEqual(first[1], changed[1]);
  await writeFile(new URL("01.jpg", folder), "not a photo");
  await assert.rejects(syncPhotos(storage, folder, files, "stay", changed), /Expected JPEG/);
  await assert.rejects(syncPhotos(storage, folder, files, "stay", [
    { ...first[0]!, publicId: "host/photo" },
  ]), /host-managed/);
  assert.equal(calls.length, 3);
});
