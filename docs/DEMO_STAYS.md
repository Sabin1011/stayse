# Local demo stays

Run these commands from the repository root with the local Compose MongoDB running.

```sh
pnpm --filter properties-service seed:stays --preview
pnpm --filter properties-service seed:stays
```

The first command validates and lists the fixtures without connecting to MongoDB. The second publishes any missing demo stays in `127.0.0.1:27017/stayse_properties`. New listings rotate through local MongoDB host accounts, falling back to a fictional host ID when there are none. The importer preserves existing owners and checks the local demo review marker. These stays appear in public searches on the local stack. Addresses and map pins are fictional. Use them for local development only.

## Add photos in one batch

The preview creates the local `demo-stay-photos/` folder at the repository root. Put JPG, JPEG, WebP or PNG files there, up to 5 MiB each and 20 photos per listing. Use the two-digit stay number for the cover and a numbered suffix for extras. For example, `03.jpg`, `03-2.jpg` and `03-3.jpg` belong to Fern Hollow Cabin. Move any older photos from `apps/web/public/demo-stays/` into the new folder first.

Run `pnpm --filter properties-service seed:stays --preview` to review filenames, then `pnpm --filter properties-service seed:stays` to upload the group. The importer uses the same server-side Cloudinary credentials as profile photos in the root `.env`. Cloudinary serves photos publicly under `stayse/properties/<propertyId>/`. MongoDB stores the HTTPS URL and public ID. The staging directory is excluded from Git and Docker builds.

| Number | Stay | Destination | Type | Guests | INR per night |
|---|---|---|---|---:|---:|
| 01 | Tea Trail Cottage | Munnar | COTTAGE | 2 | 2400 |
| 02 | Pepper Grove Villa | Munnar | VILLA | 8 | 7800 |
| 03 | Fern Hollow Cabin | Munnar | CABIN | 3 | 3200 |
| 04 | Blue Gum House | Ooty | HOUSE | 6 | 4200 |
| 05 | Lakebend Guesthouse | Ooty | GUESTHOUSE | 2 | 1100 |
| 06 | Cedar Rise Resort | Ooty | RESORT | 4 | 6200 |
| 07 | Spice Lane Homestay | Kochi | HOMESTAY | 2 | 1500 |
| 08 | Harbour Desk Studio | Kochi | APARTMENT | 2 | 2700 |
| 09 | Rain Tree Hotel | Kochi | HOTEL | 3 | 3600 |
| 10 | Cubbon Corner Flat | Bengaluru | APARTMENT | 4 | 3900 |
| 11 | Jacaranda Courtyard | Bengaluru | VILLA | 10 | 11500 |
| 12 | Cliffside Palm Resort | Varkala | RESORT | 2 | 8500 |
| 13 | Salt Wind Guesthouse | Varkala | GUESTHOUSE | 1 | 850 |
| 14 | Coffee Canopy Cabin | Wayanad | CABIN | 4 | 3800 |
| 15 | Bamboo Brook Cottage | Wayanad | COTTAGE | 5 | 4600 |
| 16 | Mandovi Quay Hotel | Panaji | HOTEL | 2 | 2950 |
| 17 | Lotus Canal House | Alappuzha | HOUSE | 6 | 5400 |
| 18 | Sandalwood Veranda | Mysuru | HOMESTAY | 3 | 1800 |

Reruns preserve existing listing details and skip missing previously linked photo files. Replace an image using the same filename and rerun to link the new version. Unchanged files skip upload. Removing a staged file leaves its existing link intact. Superseded assets remain in Cloudinary until manually removed. Stays without photos use a local placeholder. Photos do not affect the AI embeddings. Fresh catalog imports need indexing for semantic ranking. The normal AI indexer removes entries missing from the live catalog, so verify the catalog is complete before using it.
