import { useRef, useState } from "react";

import {
  ImagePlus,
  Trash2,
  Upload,
  LoaderCircle,
} from "lucide-react";

import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";

import {
  removePropertyImage,
  uploadPropertyImage,
} from "../../../services/api/propertyApi";

import type { PropertyImage } from "../types/property.types";

import type { ChangeEvent } from "react";

interface PropertyImageManagerProps {
  propertyId: string;
  images: PropertyImage[];
  disabled?: boolean;
  onImagesChange: (images: PropertyImage[]) => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function PropertyImageManager({
  propertyId,
  images,
  disabled = false,
  onImagesChange,
}: PropertyImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleUpload = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);

    if (!files.length) return;

    setError("");
    setSuccess("");

    if (images.length + files.length > 20) {
      setError("You can upload a maximum of 20 images.");
      event.target.value = "";
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(
          `${file.name}: Only JPEG, PNG and WebP images are allowed.`,
        );
        event.target.value = "";
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: Maximum file size is 5 MB.`);
        event.target.value = "";
        return;
      }
    }

    setUploading(true);

    let uploadedCount = 0;

    try {
      let currentImages = images;

      for (const file of files) {
        const response = await uploadPropertyImage(
          propertyId,
          file,
        );

        currentImages = response.images;
        onImagesChange(currentImages);
        uploadedCount += 1;
      }

      setSuccess(
        `${uploadedCount} image${uploadedCount === 1 ? "" : "s"} uploaded successfully.`,
      );
    } catch {
      setError(
        `${uploadedCount} image(s) uploaded. The remaining upload failed. Please try again.`,
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemove = async (imageId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this image?",
    );

    if (!confirmed) return;

    setRemovingId(imageId);
    setError("");
    setSuccess("");

    try {
      await removePropertyImage(propertyId, imageId);

      onImagesChange(
        images.filter((image) => image.id !== imageId),
      );

      setSuccess("Image removed successfully.");
    } catch {
      setError("Unable to remove this image. Please try again.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <Card>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ImagePlus size={20} className="text-primary" />

            <h2 className="text-lg font-bold text-text">
              Property photos
            </h2>
          </div>

          <p className="mt-1 text-sm text-text-secondary">
            Add up to 20 photos. JPEG, PNG and WebP, maximum 5 MB each.
          </p>
        </div>

        <Button
          type="button"
          disabled={disabled || uploading || images.length >= 20}
          isLoading={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={17} />
          Upload photos
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        disabled={disabled || uploading}
        onChange={(event) => void handleUpload(event)}
      />

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-error/20 bg-error/5 p-3 text-sm text-error"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-success/20 bg-success/5 p-3 text-sm text-success"
        >
          {success}
        </div>
      )}

      {uploading && (
        <div className="mt-5 flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle size={17} className="animate-spin" />
          Uploading your photos...
        </div>
      )}

      {images.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border-2 border-dashed border-border px-5 py-12 text-center">
          <div className="rounded-2xl bg-primary/10 p-4 text-primary">
            <ImagePlus size={27} />
          </div>

          <h3 className="mt-4 font-semibold text-text">
            No photos uploaded yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
            Add clear photos of your property to help guests understand
            what your accommodation offers.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface-secondary"
            >
              <img
                src={image.imageUrl}
                alt={`Property photo ${index + 1}`}
                className="h-full w-full object-cover"
              />

              {index === 0 && (
                <span className="absolute left-2 top-2 rounded-lg bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold text-white">
                  FIRST PHOTO
                </span>
              )}

              {!disabled && (
                <button
                  type="button"
                  aria-label="Remove image"
                  disabled={removingId === image.id}
                  onClick={() => void handleRemove(image.id)}
                  className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950/70 text-white opacity-100 transition hover:bg-error sm:opacity-0 sm:group-hover:opacity-100"
                >
                  {removingId === image.id ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Trash2 size={17} />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-xs text-text-secondary">
        {images.length} of 20 photos uploaded
      </p>
    </Card>
  );
}