import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Building2,
  MapPin,
  IndianRupee,
  Save,
  Send,
} from "lucide-react";

import PageHeader from "../../../components/ui/PageHeader";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import FormField from "../../../components/ui/FormField";
import Input from "../../../components/ui/Input";

import {
  createProperty,
  getMyPropertyById,
  updateProperty,
  submitPropertyForReview,
} from "../../../services/api/propertyApi";

import PropertyImageManager from "../components/PropertyImageManager";

import type {
  PropertyImage,
  PropertyRecord,
  PropertyRequest,
} from "../types/property.types";

import type { FormEvent } from "react";

import {
  propertyFormSchema,
} from "../validation/property.schema";

interface PropertyFormState {
  title: string;
  description: string;
  propertyType: string;
  guestCapacity: string;
  bedrooms: string;
  beds: string;
  bathrooms: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  amenities: string;
  pricePerNight: string;
  cleaningFee: string;
  currency: string;
  rentalModel: string;
  highlights: string;
  propertyStyles: string[];
  suitableFor: string[];
  surroundings: string[];
  wifiAvailable: boolean;
  workspaceAvailable: boolean;
  wheelchairAccessible: boolean;
  liftAvailable: boolean;
  stepFreeAccess: boolean;
  baseGuestCount: string;
  extraGuestFee: string;

}

const initialForm: PropertyFormState = {
  title: "",
  description: "",
  propertyType: "APARTMENT",
  guestCapacity: "2",
  bedrooms: "1",
  beds: "1",
  bathrooms: "1",
  addressLine: "",
  city: "",
  state: "",
  postalCode: "",
  countryCode: "IN",
  amenities: "",
  pricePerNight: "",
  cleaningFee: "0",
  currency: "INR",
  rentalModel: "ENTIRE_PLACE",
  highlights: "",
  propertyStyles: [],
  suitableFor: [],
  surroundings: [],
  wifiAvailable: false,
  workspaceAvailable: false,
  wheelchairAccessible: false,
  liftAvailable: false,
  stepFreeAccess: false,
  baseGuestCount: "2",
  extraGuestFee: "0",

};

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            issues?: { message?: string }[];
          };
        };
      }
    ).response;

    const issueMessage = response?.data?.issues?.[0]?.message;

    if (issueMessage) return issueMessage;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return "Something went wrong. Please try again.";
}


const PROPERTY_TYPES = [
  ["APARTMENT", "Apartment"],
  ["HOUSE", "House"],
  ["VILLA", "Villa"],
  ["HOMESTAY", "Homestay"],
  ["HOTEL", "Hotel"],
  ["RESORT", "Resort"],
  ["CABIN", "Cabin"],
  ["COTTAGE", "Cottage"],
  ["GUESTHOUSE", "Guesthouse"],
] as const;

const RENTAL_MODELS = [
  ["ENTIRE_PLACE", "Entire place"],
  ["PRIVATE_ROOM", "Private room"],
  ["SHARED_ROOM", "Shared room"],
] as const;

const PROPERTY_STYLES = [
  ["NATURE_RETREAT", "Nature retreat"],
  ["LUXURY", "Luxury"],
  ["BUDGET", "Budget"],
  ["FAMILY_FRIENDLY", "Family friendly"],
  ["TRADITIONAL", "Traditional"],
  ["MODERN", "Modern"],
  ["FARM_STAY", "Farm stay"],
] as const;

const SUITABLE_FOR = [
  ["COUPLES", "Couples"],
  ["FAMILIES", "Families"],
  ["SOLO_TRAVELERS", "Solo travelers"],
  ["GROUPS", "Groups"],
  ["REMOTE_WORK", "Remote work"],
  ["PET_OWNERS", "Pet owners"],
] as const;

const SURROUNDINGS = [
  ["MOUNTAIN_VIEW", "Mountain view"],
  ["FOREST", "Forest"],
  ["BEACH", "Beach"],
  ["LAKE", "Lake"],
  ["RIVER", "River"],
  ["CITY_CENTER", "City centre"],
  ["QUIET_AREA", "Quiet area"],
  ["GARDEN", "Garden"],
] as const;


function CheckboxGroup({
  title,
  options,
  selected,
  onChange,
  disabled,
}: {
  title: string;
  options: readonly (readonly [string, string])[];
  selected: string[];
  onChange: (values: string[]) => void;
  disabled: boolean;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-text">
        {title}
      </legend>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map(([value, label]) => (
          <label
            key={value}
            className="flex items-center gap-2 text-sm text-text-secondary"
          >
            <input
              type="checkbox"
              checked={selected.includes(value)}
              disabled={disabled}
              onChange={(event) => {
                onChange(
                  event.target.checked
                    ? [...selected, value]
                    : selected.filter((item) => item !== value),
                );
              }}
              className="h-4 w-4 accent-primary"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function HostPropertyFormPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(propertyId);

  const [form, setForm] = useState<PropertyFormState>(initialForm);
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [property, setProperty] = useState<PropertyRecord | null>(null);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  type PropertyField = keyof PropertyFormState;

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PropertyField, string>>>({});

const canEdit =
  !property ||
  property.props.status === "DRAFT" ||
  property.props.status === "CHANGES_REQUESTED";

  useEffect(() => {
    if (!propertyId) return;

    let active = true;

    const fetchProperty = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMyPropertyById(propertyId);

        if (!active) return;

        const current = response.property;
        const data = current.props;

        setProperty(current);
        setImages(data.images);

        setForm({
          title: data.basicDetails.title,
          description: data.basicDetails.description,
          propertyType: data.basicDetails.propertyType,
          guestCapacity: String(data.basicDetails.guestCapacity),
          bedrooms: String(data.basicDetails.bedrooms),
          beds: String(data.basicDetails.beds),
          bathrooms: String(data.basicDetails.bathrooms),
          addressLine: data.location.addressLine,
          city: data.location.city,
          state: data.location.state,
          postalCode: data.location.postalCode,
          countryCode: data.location.countryCode,
          amenities: data.amenities.join(", "),
          pricePerNight: String(data.pricing.pricePerNight),
          cleaningFee: String(data.pricing.cleaningFee),
          currency: data.pricing.currency,
          rentalModel: data.basicDetails.rentalModel ?? "ENTIRE_PLACE",
          highlights: (data.basicDetails.highlights ?? []).join(", "),

          propertyStyles: data.features?.propertyStyles ?? [],
          suitableFor: data.features?.suitableFor ?? [],
          surroundings: data.features?.surroundings ?? [],

          wifiAvailable: data.connectivity?.wifiAvailable ?? false,
          workspaceAvailable: data.connectivity?.workspaceAvailable ?? false,

          wheelchairAccessible:
            data.accessibility?.wheelchairAccessible ?? false,
          liftAvailable: data.accessibility?.liftAvailable ?? false,
          stepFreeAccess: data.accessibility?.stepFreeAccess ?? false,

          baseGuestCount: String(data.pricing.baseGuestCount ?? 2),
          extraGuestFee: String(data.pricing.extraGuestFee ?? 0),

        });
      } catch {
        if (active) {
          setError("Unable to load this property.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchProperty();

    return () => {
      active = false;
    };
  }, [propertyId]);

const updateField = (
  field: PropertyField,
  value: string,
) => {
  setForm((current) => ({
    ...current,
    [field]: value,
  }));

  setFieldErrors((current) => {
    const updated = { ...current };
    delete updated[field];
    return updated;
  });

  setError("");
};

  const validateField = (field: PropertyField) => {
  const result = propertyFormSchema.safeParse(form);

  const issue = result.success
    ? undefined
    : result.error.issues.find(
        (item) => item.path[0] === field,
      );

  setFieldErrors((current) => ({
    ...current,
    [field]: issue?.message,
  }));
};

const handleFieldBlur = (field: PropertyField) => () => {
  validateField(field);
};

  const splitList = (value: string) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  const buildRequest = (): PropertyRequest => ({
    basicDetails: {
      title: form.title.trim(),
      description: form.description.trim(),
      propertyType: form.propertyType as PropertyRequest["basicDetails"]["propertyType"],
      rentalModel: form.rentalModel as PropertyRequest["basicDetails"]["rentalModel"],
      guestCapacity: Number(form.guestCapacity),
      bedrooms: Number(form.bedrooms),
      beds: Number(form.beds),
      bathrooms: Number(form.bathrooms),
      highlights: splitList(form.highlights),
    },

    location: {
      addressLine: form.addressLine.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
      countryCode: form.countryCode.trim().toUpperCase(),
    },

    features: {
      propertyStyles: form.propertyStyles as PropertyRequest["features"]["propertyStyles"],
      suitableFor: form.suitableFor as PropertyRequest["features"]["suitableFor"],
      surroundings: form.surroundings as PropertyRequest["features"]["surroundings"],
    },

    connectivity: {
      wifiAvailable: form.wifiAvailable,
      workspaceAvailable: form.workspaceAvailable,
    },

    accessibility: {
      wheelchairAccessible: form.wheelchairAccessible,
      liftAvailable: form.liftAvailable,
      stepFreeAccess: form.stepFreeAccess,
    },

    amenities: splitList(form.amenities),

    pricing: {
      pricePerNight: Number(form.pricePerNight),
      cleaningFee: Number(form.cleaningFee || 0),
      currency: form.currency.trim().toUpperCase(),
      baseGuestCount: Number(form.baseGuestCount),
      extraGuestFee: Number(form.extraGuestFee || 0),
    },
  });

const handleSubmit = async (
  event: FormEvent<HTMLFormElement>,
) => {
  event.preventDefault();

  const validation = propertyFormSchema.safeParse(form);

  if (!validation.success) {
    const errors: Partial<Record<PropertyField, string>> = {};

    for (const issue of validation.error.issues) {
      const field = issue.path[0] as PropertyField;

      if (!errors[field]) {
        errors[field] = issue.message;
      }
    }

    setFieldErrors(errors);
    setError("Please correct the highlighted fields before saving.");

    return;
  }

  setFieldErrors({});
  setSaving(true);
  setError("");

  try {
    const request = buildRequest();

    if (propertyId) {
      await updateProperty(propertyId, request);
    } else {
      const response = await createProperty(request);
      const newId = response.property.props.id;

      if (!newId) {
        throw new Error("Created property ID was not returned.");
      }

      navigate(`/host/properties/${newId}/edit`, {
        replace: true,
      });

      return;
    }

    const refreshed = await getMyPropertyById(propertyId!);

    setProperty(refreshed.property);
    setImages(refreshed.property.props.images);
  } catch (submitError) {
    setError(getErrorMessage(submitError));
  } finally {
    setSaving(false);
  }
};

const handleSubmitForReview = async () => {
if (!propertyId || !canEdit) return;

  const confirmed = window.confirm(
    "Are you sure you want to submit this property for admin review? You will not be able to edit it while it is under review.",
  );

  if (!confirmed) return;

  try {
    setSubmitting(true);
    setError("");

    await submitPropertyForReview(propertyId);

    const refreshed = await getMyPropertyById(propertyId);

    setProperty(refreshed.property);
    setImages(refreshed.property.props.images);
  } catch (submitError) {
    setError(getErrorMessage(submitError));
  } finally {
    setSubmitting(false);
  }
};

  if (loading) {
    return (
      <Card>
        <p className="text-sm text-text-secondary">
          Loading property details...
        </p>
      </Card>
    );
  }

  if (error && isEditing && !property) {
    return (
      <Card>
        <p role="alert" className="text-sm text-error">
          {error}
        </p>

        <Link to="/host/properties" className="mt-4 inline-block">
          <Button variant="outline">
            <ArrowLeft size={16} />
            Back to properties
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div>
      <Link
        to="/host/properties"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary transition hover:text-primary"
      >
        <ArrowLeft size={16} />
        Back to my properties
      </Link>

      <PageHeader
        title={isEditing ? "Edit property" : "Create a property"}
        description={
          isEditing
            ? "Update your property details and manage its photos."
            : "Add the basic details of your accommodation. You can save it as a draft and manage its photos afterward."
        }
      />

    {!canEdit && (
    <div className="mb-5 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-text">
        This property is currently{" "}
        {property?.props.status.replaceAll("_", " ").toLowerCase()}.
        Editing and image changes are unavailable for this status.
    </div>
    )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-error/20 bg-error/5 p-4 text-sm text-error"
        >
          {error}
        </div>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="space-y-6">
          <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Building2 size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">
                  Basic information
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Tell guests about your accommodation.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  label="Property title"
                  name="title"
                  required
                    error={fieldErrors.title}
                >
                  <Input
                    id="title"
                    value={form.title}
                    onChange={(event) =>
                      updateField("title", event.target.value)
                    }
                    placeholder="e.g. Beautiful hillside cottage"
                    minLength={5}
                    maxLength={150}
                    onBlur={handleFieldBlur("title")}
                    required
                    disabled={!canEdit}
                  />
                </FormField>
              </div>

              <div className="sm:col-span-2">
                <FormField
                label="Description"
                name="description"
                required
                error={fieldErrors.description}
                >
                <textarea
                    id="description"
                    value={form.description}
                    onChange={(event) => updateField("description", event.target.value)}
                    onBlur={handleFieldBlur("description")}
                    placeholder="Describe your property, its atmosphere and what makes it special..."
                    rows={5}
                    maxLength={5000}
                    disabled={!canEdit}
                    className={`w-full resize-y rounded-xl border bg-surface px-4 py-3.5 text-sm text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-50 ${
                    fieldErrors.description ? "border-error" : "border-border"
                    }`}
                />
                </FormField>
              </div>

              <FormField
                label="Property type"
                name="propertyType"
                required
              >
                <select
                  id="propertyType"
                  value={form.propertyType}
                  onChange={(event) =>
                    updateField("propertyType", event.target.value)
                  }
                  disabled={!canEdit}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3.5 text-sm text-text outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-50"
                >

                {PROPERTY_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}

                </select>
              </FormField>

              <FormField
                label="Maximum guest capacity"
                name="guestCapacity"
                required
              >
                <Input
                  id="guestCapacity"
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={form.guestCapacity}
                  onChange={(event) =>
                    updateField("guestCapacity", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Bedrooms" name="bedrooms" required>
                <Input
                  id="bedrooms"
                  type="number"
                  min="0"
                  max="50"
                  step="1"
                  value={form.bedrooms}
                  onChange={(event) =>
                    updateField("bedrooms", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Beds" name="beds" required>
                <Input
                  id="beds"
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={form.beds}
                  onChange={(event) =>
                    updateField("beds", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Bathrooms" name="bathrooms" required>
                <Input
                  id="bathrooms"
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={form.bathrooms}
                  onChange={(event) =>
                    updateField("bathrooms", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>
            </div>
          </Card>

          <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <MapPin size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">
                  Property location
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Enter the address where guests will stay.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  label="Address"
                  name="addressLine"
                  required
                >
                  <Input
                    id="addressLine"
                    value={form.addressLine}
                    onChange={(event) =>
                      updateField("addressLine", event.target.value)
                    }
                    placeholder="Street, area or locality"
                    minLength={5}
                    required
                    disabled={!canEdit}
                  />
                </FormField>
              </div>

              <FormField label="City" name="city" required>
                <Input
                  id="city"
                  value={form.city}
                  onChange={(event) =>
                    updateField("city", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="State" name="state" required>
                <Input
                  id="state"
                  value={form.state}
                  onChange={(event) =>
                    updateField("state", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField
                label="Postal code"
                name="postalCode"
                required
              >
                <Input
                  id="postalCode"
                  value={form.postalCode}
                  onChange={(event) =>
                    updateField("postalCode", event.target.value)
                  }
                  minLength={4}
                  maxLength={12}
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField
                label="Country code"
                name="countryCode"
                required
              >
                <Input
                  id="countryCode"
                  value={form.countryCode}
                  onChange={(event) =>
                    updateField("countryCode", event.target.value)
                  }
                  maxLength={2}
                  required
                  disabled={!canEdit}
                />
              </FormField>
            </div>
          </Card>

          <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <IndianRupee size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">
                  Pricing and amenities
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Set the nightly price and list what your property offers.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Price per night"
                name="pricePerNight"
                required
              >
                <Input
                  id="pricePerNight"
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.pricePerNight}
                  onChange={(event) =>
                    updateField("pricePerNight", event.target.value)
                  }
                  placeholder="e.g. 2500"
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Cleaning fee" name="cleaningFee">
                <Input
                  id="cleaningFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cleaningFee}
                  onChange={(event) =>
                    updateField("cleaningFee", event.target.value)
                  }
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Currency" name="currency" required>
                <Input
                  id="currency"
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                  maxLength={3}
                  required
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Base guest count" name="baseGuestCount">
                <Input
                  id="baseGuestCount"
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={form.baseGuestCount}
                  onChange={(event) =>
                    updateField("baseGuestCount", event.target.value)
                  }
                  disabled={!canEdit}
                />
              </FormField>

              <FormField label="Extra guest fee" name="extraGuestFee">
                <Input
                  id="extraGuestFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.extraGuestFee}
                  onChange={(event) =>
                    updateField("extraGuestFee", event.target.value)
                  }
                  disabled={!canEdit}
                />
              </FormField>


              <div className="sm:col-span-2">
                <FormField
                  label="Amenities"
                  name="amenities"
                >
                  <Input
                    id="amenities"
                    value={form.amenities}
                    onChange={(event) =>
                      updateField("amenities", event.target.value)
                    }
                    placeholder="Wi-Fi, Parking, Kitchen, Air conditioning"
                    disabled={!canEdit}
                  />
                </FormField>

                <p className="mt-2 text-xs text-text-secondary">
                  Separate amenities with commas.
                </p>
              </div>
            </div>
          </Card>


          <Card>
            <h2 className="mb-5 font-bold text-text">Rental arrangement</h2>

            <FormField label="Rental model" name="rentalModel">
              <select
                value={form.rentalModel}
                onChange={(event) => updateField("rentalModel", event.target.value)}
                disabled={!canEdit}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3.5 text-sm disabled:opacity-50"
              >
                {RENTAL_MODELS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </FormField>

            <div className="mt-5">
              <FormField label="Highlights" name="highlights">
                <Input
                  value={form.highlights}
                  onChange={(event) => updateField("highlights", event.target.value)}
                  placeholder="Mountain views, Private garden, Fireplace"
                  disabled={!canEdit}
                />
              </FormField>
              <p className="mt-2 text-xs text-text-secondary">
                Add a few features that make your property special, separated by commas.
              </p>
            </div>
          </Card>

          <Card>
            <h2 className="mb-5 font-bold text-text">Property characteristics</h2>

            <div className="space-y-6">
              <CheckboxGroup
                title="Property style"
                options={PROPERTY_STYLES}
                selected={form.propertyStyles}
                onChange={(values) =>
                  setForm((current) => ({ ...current, propertyStyles: values }))
                }
                disabled={!canEdit}
              />

              <CheckboxGroup
                title="Suitable for"
                options={SUITABLE_FOR}
                selected={form.suitableFor}
                onChange={(values) =>
                  setForm((current) => ({ ...current, suitableFor: values }))
                }
                disabled={!canEdit}
              />

              <CheckboxGroup
                title="Surroundings"
                options={SURROUNDINGS}
                selected={form.surroundings}
                onChange={(values) =>
                  setForm((current) => ({ ...current, surroundings: values }))
                }
                disabled={!canEdit}
              />
            </div>
          </Card>

          <Card>
            <h2 className="mb-5 font-bold text-text">Connectivity and accessibility</h2>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-text">Connectivity</h3>

                {([
                  ["wifiAvailable", "Wi-Fi available"],
                  ["workspaceAvailable", "Dedicated workspace"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="mb-3 flex items-center gap-2 text-sm text-text-secondary">
                    <input
                      type="checkbox"
                      checked={form[field]}
                      disabled={!canEdit}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [field]: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-text">Accessibility</h3>

                {([
                  ["wheelchairAccessible", "Wheelchair accessible"],
                  ["liftAvailable", "Lift available"],
                  ["stepFreeAccess", "Step-free access"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="mb-3 flex items-center gap-2 text-sm text-text-secondary">
                    <input
                      type="checkbox"
                      checked={form[field]}
                      disabled={!canEdit}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [field]: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </Card>


          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Link to="/host/properties">
              <Button
                type="button"
                variant="outline"
                fullWidth
              >
                Cancel
              </Button>
            </Link>

            {canEdit && (
              <Button
                type="submit"
                isLoading={saving}
                disabled={saving}
              >
                <Save size={17} />
                {isEditing ? "Save changes" : "Save as draft"}
              </Button>
            )}

            {isEditing && canEdit && (
                <Button
                    type="button"
                    variant="primary"
                    isLoading={submitting}
                    disabled={saving || submitting}
                    onClick={() => void handleSubmitForReview()}
                >
                    <Send size={17} />
                        {property?.props.status === "CHANGES_REQUESTED"
                        ? "Resubmit for Review"
                        : "Submit for Review"}
                </Button>
            )}
          </div>
        </div>
      </form>

      {propertyId && property && (
        <div className="mt-7">
          <PropertyImageManager
            propertyId={propertyId}
            images={images}
            disabled={!canEdit}
            onImagesChange={setImages}
          />
        </div>
      )}
    </div>
  );
}