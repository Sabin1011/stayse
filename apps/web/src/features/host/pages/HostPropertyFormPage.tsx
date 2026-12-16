import { useToast } from "../../../components/feedback/useToast";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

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

import { useAppSelector } from "../../../app/store/hooks";
import { buildPolicies, readPolicies, type PolicyFormState } from "../propertyPolicies";
import PropertyPolicyFields from "../components/PropertyPolicyFields";
import PropertyImageManager from "../components/PropertyImageManager";
import PropertyAddressSearch from "../components/PropertyAddressSearch";

import type {
  PropertyAddress,
  PropertyImage,
  PropertyLocationResult,
  PropertyPoint,
  PropertyRecord,
  PropertyRequest,
} from "../types/property.types";

import type { FormEvent } from "react";

import { propertyFormSchema } from "../validation/property.schema";

const PropertyLocationPicker = lazy(
  () => import("../components/PropertyLocationPicker"),
);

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

function readAddress(address: PropertyAddress): PropertyAddress {
  return {
    addressLine: address.addressLine.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    postalCode: address.postalCode.trim(),
    countryCode: address.countryCode.trim().toUpperCase(),
  };
}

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

const steps = [
  { id: "basics", label: "Basic details", fields: ["title", "description", "propertyType", "guestCapacity", "bedrooms", "beds", "bathrooms", "rentalModel", "highlights"] },
  { id: "location", label: "Location", fields: ["addressLine", "city", "state", "postalCode", "countryCode"] },
  { id: "amenities", label: "Amenities", fields: ["amenities", "propertyStyles", "suitableFor", "surroundings", "wifiAvailable", "workspaceAvailable", "wheelchairAccessible", "liftAvailable", "stepFreeAccess"] },
  { id: "pricing", label: "Pricing", fields: ["pricePerNight", "cleaningFee", "currency", "baseGuestCount", "extraGuestFee"] },
  { id: "policies", label: "Rules & policies", fields: [] },
  { id: "finish", label: "Finish", fields: [] },
] as const satisfies readonly { id: string; label: string; fields: readonly (keyof PropertyFormState)[] }[];

type PropertyStep = (typeof steps)[number]["id"];

interface Progress {
  form: PropertyFormState;
  policies: PolicyFormState;
  locationPoint?: PropertyPoint;
  confirmedAddress?: string;
  updatedAt?: string;
  step: PropertyStep;
}

function readProgress(key: string): Progress | undefined {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as Progress : undefined;
  } catch {
    return undefined;
  }
}

function clearProgress(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // The property is already saved on the server.
  }
}

function formVersion(form: PropertyFormState, policies: PolicyFormState, locationPoint?: PropertyPoint) {
  return JSON.stringify([form, policies, locationPoint]);
}

export default function HostPropertyFormPage() {
  const { propertyId } = useParams();
  const hostId = useAppSelector((state) => state.auth.user?.id);
  const progressKey = `stayse:property-form:v1:${hostId}:${propertyId ?? "new"}`;
  return <PropertyForm key={progressKey} propertyId={propertyId} progressKey={progressKey} />;
}

function PropertyForm({ propertyId, progressKey }: { propertyId?: string; progressKey: string }) {
  const notify = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isEditing = Boolean(propertyId);
  const [initialProgress] = useState(() => readProgress(progressKey));
  const [restoredStep, setRestoredStep] = useState<PropertyStep>(() =>
    isEditing ? "basics" : initialProgress?.step ?? "basics");
  const step = steps.find(({ id }) => id === (searchParams.get("step") ?? restoredStep)) ?? steps[0];
  const stepIndex = steps.indexOf(step);
  const finalStep = step.id === "finish";

  const [form, setForm] = useState<PropertyFormState>(() =>
    !isEditing && initialProgress ? initialProgress.form : initialForm);
  const [policies, setPolicies] = useState(() => !isEditing && initialProgress ? initialProgress.policies : readPolicies());
  const [savedVersion, setSavedVersion] = useState<string>();
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [property, setProperty] = useState<PropertyRecord | null>(null);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showReviewConfirmation, setShowReviewConfirmation] = useState(false);

  type PropertyField = keyof PropertyFormState;

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<PropertyField, string>>
  >({});
  const [locationPoint, setLocationPoint] = useState<PropertyPoint | undefined>(() => !isEditing ? initialProgress?.locationPoint : undefined);
  const [confirmedAddress, setConfirmedAddress] = useState<string | undefined>(() => !isEditing ? initialProgress?.confirmedAddress : undefined);
  const address = readAddress(form);
  const addressKey = JSON.stringify(address);
  const pinNeedsConfirmation = Boolean(locationPoint && addressKey !== confirmedAddress);

  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<PropertyField, boolean>>
  >({});

  const isPublished = property?.props.status === "PUBLISHED";
  const revision = property?.props.revision;
  const revisionPending = revision?.status === "PENDING_REVIEW";
  const canEdit =
    (isPublished && !revisionPending) ||
    !property ||
    property.props.status === "DRAFT" ||
    property.props.status === "CHANGES_REQUESTED";

  const [saved, setSaved] = useState(false);
  const [progressSaved, setProgressSaved] = useState(false);
  const hasUnsavedDetails = formVersion(form, policies, locationPoint) !== savedVersion || pinNeedsConfirmation;
  const busy = saving || submitting;

  function goToStep(nextStep: PropertyStep) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.set("step", nextStep);
      return params;
    });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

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
        const data = current.props.revision?.details ?? current.props;
        const editableLocation = data.location;

        setProperty(current);
        setImages(current.props.images);
        const storedAddress = JSON.stringify(readAddress(editableLocation));
        const legacyCoordinates = editableLocation.coordinates;
        const storedPoint = editableLocation.geo ??
            (legacyCoordinates &&
            Number.isFinite(legacyCoordinates.longitude) &&
            Number.isFinite(legacyCoordinates.latitude) &&
            Math.abs(legacyCoordinates.longitude) <= 180 &&
            Math.abs(legacyCoordinates.latitude) <= 90
              ? {
                  type: "Point",
                  coordinates: [
                    legacyCoordinates.longitude,
                    legacyCoordinates.latitude,
                  ],
                }
              : undefined);
        setFieldErrors({});
        setTouchedFields({});

        const storedForm: PropertyFormState = {
          title: data.basicDetails.title,
          description: data.basicDetails.description,
          propertyType: data.basicDetails.propertyType,
          guestCapacity: String(data.basicDetails.guestCapacity),
          bedrooms: String(data.basicDetails.bedrooms),
          beds: String(data.basicDetails.beds),
          bathrooms: String(data.basicDetails.bathrooms),
          addressLine: editableLocation.addressLine,
          city: editableLocation.city,
          state: editableLocation.state,
          postalCode: editableLocation.postalCode,
          countryCode: editableLocation.countryCode,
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
        };
        const storedPolicies = readPolicies(data.houseRules, data.complaintPolicies);
        setSavedVersion(formVersion(storedForm, storedPolicies, storedPoint));
        const editable = current.props.status === "DRAFT"
          || current.props.status === "CHANGES_REQUESTED"
          || (current.props.status === "PUBLISHED" && current.props.revision?.status !== "PENDING_REVIEW");
        const checkpoint = editable && initialProgress?.updatedAt === current.props.updatedAt
          ? initialProgress
          : undefined;

        setForm(checkpoint?.form ?? storedForm);
        setPolicies(checkpoint?.policies ?? storedPolicies);
        setLocationPoint(checkpoint ? checkpoint.locationPoint : storedPoint);
        setConfirmedAddress(checkpoint ? checkpoint.confirmedAddress : storedAddress);
        if (checkpoint) setRestoredStep(checkpoint.step);
        else if (initialProgress) {
          clearProgress(progressKey);
          setError("The server has a newer listing version. The latest saved details are shown.");
        }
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
  }, [propertyId, initialProgress, progressKey]);

  const validateField = (
    field: PropertyField,
    value: PropertyFormState[PropertyField],
    currentForm: PropertyFormState = form,
  ) => {
    const result = propertyFormSchema.safeParse({
      ...currentForm,
      [field]: value,
    });

    const issue = result.success
      ? undefined
      : result.error.issues.find((item) => item.path[0] === field);

    setFieldErrors((current) => {
      const updated = { ...current };

      if (issue) {
        updated[field] = issue.message;
      } else {
        delete updated[field];
      }

      return updated;
    });
  };

  const updateField = (field: PropertyField, value: string) => {
    const updated = { ...form, [field]: value };

    setForm(updated);

    if (touchedFields[field]) {
      validateField(field, value, updated);
    }

    setError("");
  };

  const handleFieldBlur = (field: PropertyField) => () => {
    setTouchedFields((current) => ({
      ...current,
      [field]: true,
    }));

    validateField(field, form[field]);
  };

  const getFieldA11y = (field: PropertyField) => ({
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  const splitList = (value: string) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  const selectLocation = (result: PropertyLocationResult) => {
    const selectedAddress = readAddress({
      addressLine: result.address.addressLine ?? "",
      city: result.address.city ?? "",
      state: result.address.state ?? "",
      postalCode: result.address.postalCode ?? "",
      countryCode: result.address.countryCode ?? "",
    });
    setForm((current) => ({ ...current, ...selectedAddress }));
    setLocationPoint(result.point);
    setConfirmedAddress(JSON.stringify(selectedAddress));
    setFieldErrors((current) => {
      const remaining = { ...current };
      for (const field of Object.keys(selectedAddress) as (keyof PropertyAddress)[]) {
        delete remaining[field];
      }
      return remaining;
    });
    setError("");
  };

  const buildRequest = (listingPolicies: ReturnType<typeof buildPolicies>): PropertyRequest => ({
    ...listingPolicies,
    basicDetails: {
      title: form.title.trim(),
      description: form.description.trim(),
      propertyType:
        form.propertyType as PropertyRequest["basicDetails"]["propertyType"],
      rentalModel:
        form.rentalModel as PropertyRequest["basicDetails"]["rentalModel"],
      guestCapacity: Number(form.guestCapacity),
      bedrooms: Number(form.bedrooms),
      beds: Number(form.beds),
      bathrooms: Number(form.bathrooms),
      highlights: splitList(form.highlights),
    },

    location: {
      ...address,
      ...(locationPoint ? { geo: locationPoint } : {}),
    },

    features: {
      propertyStyles:
        form.propertyStyles as PropertyRequest["features"]["propertyStyles"],
      suitableFor:
        form.suitableFor as PropertyRequest["features"]["suitableFor"],
      surroundings:
        form.surroundings as PropertyRequest["features"]["surroundings"],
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canEdit || busy) return;
    setError("");
    setSaved(false);
    setProgressSaved(false);
    const validation = propertyFormSchema.safeParse(form);
    const errors: Partial<Record<PropertyField, string>> = {};
    const stepFields: readonly PropertyField[] = step.fields;
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const field = issue.path[0] as PropertyField;
        if ((finalStep || stepFields.includes(field)) && !errors[field]) {
          errors[field] = issue.message;
        }
      }
    }

    const firstInvalidField = Object.keys(errors)[0] as PropertyField | undefined;
    if (firstInvalidField) {
      setFieldErrors(errors);
      setTouchedFields(Object.fromEntries(Object.keys(errors).map((field) => [field, true])));
      setError("Please correct the highlighted fields before saving.");
      const invalidStep = steps.find(({ fields }) => (fields as readonly PropertyField[]).includes(firstInvalidField));
      if (finalStep && invalidStep) goToStep(invalidStep.id);
      return;
    }

    if ((finalStep || step.id === "location") && pinNeedsConfirmation) {
      setError("Confirm the map pin for the updated address before saving.");
      if (finalStep) goToStep("location");
      return;
    }

    let listingPolicies: ReturnType<typeof buildPolicies> | undefined;
    if (finalStep || step.id === "policies") {
      try {
        listingPolicies = buildPolicies(policies);
      } catch (validationError) {
        setError(validationError instanceof Error ? validationError.message : "Check the rules and refund limits.");
        if (finalStep) goToStep("policies");
        return;
      }
    }

    setFieldErrors({});
    setTouchedFields({});
    if (!finalStep) {
      const nextStep = steps[stepIndex + 1]?.id ?? "finish";
      try {
        localStorage.setItem(progressKey, JSON.stringify({
          form, policies, locationPoint, confirmedAddress, updatedAt: property?.props.updatedAt, step: nextStep,
        } satisfies Progress));
      } catch {
        setError("This browser could not save your progress. Your entries remain on this page.");
        return;
      }
      setProgressSaved(true);
      goToStep(nextStep);
      return;
    }

    if (!listingPolicies) return;
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const request = buildRequest(listingPolicies);

      if (propertyId) {
        const response = await updateProperty(
          propertyId,
          request,
          isPublished ? property?.props.updatedAt : undefined,
        );
        setProperty(response.property);
        setImages(response.property.props.images);
        setSavedVersion(formVersion(form, policies, locationPoint));
        clearProgress(progressKey);
        setSaved(true);
        notify("success", isPublished ? "Changes submitted for review." : "Property changes saved.");
      } else {
        const response = await createProperty(request);
        const newId = response.property.props.id;

        if (!newId) {
          throw new Error("Created property ID was not returned.");
        }

        clearProgress(progressKey);
        notify("success", "Property draft created. You can now add photos.");
        navigate(`/host/properties/${newId}/edit?step=finish`, {
          replace: true,
        });

        return;
      }

    } catch (submitError) {
      notify("error", getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!propertyId || !canEdit || isPublished || busy || hasUnsavedDetails || !images.length) return;

    try {
      setSubmitting(true);
      setError("");

      await submitPropertyForReview(propertyId);

      setShowReviewConfirmation(false);

      notify("success", "Property submitted for review.");
      navigate("/host/properties", { replace: true });
    } catch (submitError) {
      notify("error", getErrorMessage(submitError));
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
            ? isPublished ? "Update your published listing." : "Update your property details and manage its photos."
            : "Complete each step, then create your draft to add photos and submit it for review."
        }
      />

      {isPublished && (
        <div className="mb-5 space-y-2 rounded-xl border border-border bg-surface p-4 text-sm">
          <p>{revisionPending
            ? "Your changes are pending admin review. Guests still see the approved listing."
            : "Submit your changes for admin review. Guests will see them after approval."}</p>
          {property?.props.revisionReview?.reviewNote && (
            <p>Admin feedback: {property.props.revisionReview.reviewNote}</p>
          )}
        </div>
      )}

      {!canEdit && !isPublished && (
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

      <nav aria-label="Property form steps" className="mb-6">
        <ol className="flex flex-wrap gap-2">
          {steps.map(({ id, label }) => (
            <li key={id}>
              <button
                type="button"
                aria-current={step.id === id ? "step" : undefined}
                disabled={busy}
                onClick={() => { setError(""); setProgressSaved(false); goToStep(id); }}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${step.id === id
                  ? "border-primary bg-primary text-on-primary"
                  : "border-border bg-surface text-text-secondary hover:text-primary"}`}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
        {canEdit && !saved && (
          <p role="status" className="mt-3 text-sm text-text-secondary">
            {progressSaved ? "Progress saved on this browser." : "Save and continue keeps your progress on this browser until you finish."}
          </p>
        )}
      </nav>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="space-y-6">
          {step.id === "basics" && <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Building2 size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">Basic information</h2>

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
                    hasError={Boolean(fieldErrors.title)}
                    {...getFieldA11y("title")}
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
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    onBlur={handleFieldBlur("description")}
                    placeholder="Describe your property, its atmosphere and what makes it special..."
                    rows={5}
                    maxLength={5000}
                    disabled={!canEdit}
                    className={`w-full resize-y rounded-xl border bg-surface px-4 py-3.5 text-sm text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-50 ${
                      fieldErrors.description
                        ? "border-error"
                        : "border-border"
                    }`}
                    {...getFieldA11y("description")}
                  />
                </FormField>
              </div>

              <FormField
                label="Property type"
                name="propertyType"
                required
                error={fieldErrors.propertyType}
              >
                <select
                  id="propertyType"
                  value={form.propertyType}
                  onChange={(event) =>
                    updateField("propertyType", event.target.value)
                  }
                  disabled={!canEdit}
                  className={`w-full rounded-xl border bg-surface px-4 py-3.5 text-sm text-text outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-50 ${
                    fieldErrors.propertyType
                      ? "border-error"
                      : "border-border"
                  }`}
                  onBlur={handleFieldBlur("propertyType")}
                  {...getFieldA11y("propertyType")}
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
                error={fieldErrors.guestCapacity}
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
                  onBlur={handleFieldBlur("guestCapacity")}
                  hasError={Boolean(fieldErrors.guestCapacity)}
                  {...getFieldA11y("guestCapacity")}
                />
              </FormField>

              <FormField
                label="Bedrooms"
                name="bedrooms"
                required
                error={fieldErrors.bedrooms}
              >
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
                  onBlur={handleFieldBlur("bedrooms")}
                  hasError={Boolean(fieldErrors.bedrooms)}
                  {...getFieldA11y("bedrooms")}
                />
              </FormField>

              <FormField
                label="Beds"
                name="beds"
                required
                error={fieldErrors.beds}
              >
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
                  onBlur={handleFieldBlur("beds")}
                  hasError={Boolean(fieldErrors.beds)}
                  {...getFieldA11y("beds")}
                />
              </FormField>

              <FormField
                label="Bathrooms"
                name="bathrooms"
                required
                error={fieldErrors.bathrooms}
              >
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
                  onBlur={handleFieldBlur("bathrooms")}
                  hasError={Boolean(fieldErrors.bathrooms)}
                  {...getFieldA11y("bathrooms")}
                />
              </FormField>
            </div>
          </Card>}

          {step.id === "basics" && <Card>
            <h2 className="mb-5 font-bold text-text">Rental arrangement</h2>

            <FormField
              label="Rental model"
              name="rentalModel"
              error={fieldErrors.rentalModel}
            >
              <select
                id="rentalModel"
                value={form.rentalModel}
                onChange={(event) =>
                  updateField("rentalModel", event.target.value)
                }
                disabled={!canEdit}
                className={`w-full rounded-xl border bg-surface px-4 py-3.5 text-sm disabled:opacity-50 ${
                  fieldErrors.rentalModel
                    ? "border-error"
                    : "border-border"
                }`}
                onBlur={handleFieldBlur("rentalModel")}
                {...getFieldA11y("rentalModel")}
              >
                {RENTAL_MODELS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="mt-5">
              <FormField label="Highlights" name="highlights">
                <Input
                  value={form.highlights}
                  onChange={(event) =>
                    updateField("highlights", event.target.value)
                  }
                  placeholder="Mountain views, Private garden, Fireplace"
                  disabled={!canEdit}
                />
              </FormField>

              <p className="mt-2 text-xs text-text-secondary">
                Add a few features that make your property special, separated
                by commas.
              </p>
            </div>
          </Card>}

          {step.id === "location" && <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <MapPin size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">Property location</h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Enter the address where guests will stay.
                </p>
              </div>
            </div>

            {canEdit && (
              <PropertyAddressSearch onSelect={selectLocation} disabled={saving || submitting} />
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  label="Address"
                  name="addressLine"
                  required
                  error={fieldErrors.addressLine}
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
                    onBlur={handleFieldBlur("addressLine")}
                    hasError={Boolean(fieldErrors.addressLine)}
                    {...getFieldA11y("addressLine")}
                  />
                </FormField>
              </div>

              <FormField
                label="City"
                name="city"
                required
                error={fieldErrors.city}
              >
                <Input
                  id="city"
                  value={form.city}
                  onChange={(event) =>
                    updateField("city", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                  onBlur={handleFieldBlur("city")}
                  hasError={Boolean(fieldErrors.city)}
                  {...getFieldA11y("city")}
                />
              </FormField>

              <FormField
                label="State"
                name="state"
                required
                error={fieldErrors.state}
              >
                <Input
                  id="state"
                  value={form.state}
                  onChange={(event) =>
                    updateField("state", event.target.value)
                  }
                  required
                  disabled={!canEdit}
                  onBlur={handleFieldBlur("state")}
                  hasError={Boolean(fieldErrors.state)}
                  {...getFieldA11y("state")}
                />
              </FormField>

              <FormField
                label="Postal code"
                name="postalCode"
                required
                error={fieldErrors.postalCode}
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
                  onBlur={handleFieldBlur("postalCode")}
                  hasError={Boolean(fieldErrors.postalCode)}
                  {...getFieldA11y("postalCode")}
                />
              </FormField>

              <FormField
                label="Country code"
                name="countryCode"
                required
                error={fieldErrors.countryCode}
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
                  onBlur={handleFieldBlur("countryCode")}
                  hasError={Boolean(fieldErrors.countryCode)}
                  {...getFieldA11y("countryCode")}
                />
              </FormField>
            </div>
            <Suspense fallback={<p className="mt-6">Loading map…</p>}>
              <PropertyLocationPicker
                point={locationPoint}
                onChange={(point) => {
                  setLocationPoint(point);
                  setConfirmedAddress(addressKey);
                  setError("");
                }}
                disabled={!canEdit || saving || submitting}
              />
            </Suspense>
            {canEdit && pinNeedsConfirmation && (
              <div className="mt-3 space-y-2">
                <p role="status" className="text-sm text-text-secondary">
                  The address changed. Move the pin or confirm the current pin before saving.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setConfirmedAddress(addressKey);
                    setError("");
                  }}
                >
                  Confirm current pin
                </Button>
              </div>
            )}
          </Card>}

          {step.id === "amenities" && <Card>
            <h2 className="mb-5 font-bold text-text">Amenities</h2>
              <div className="sm:col-span-2">
                <FormField label="Amenities" name="amenities">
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
          </Card>}

          {step.id === "amenities" && <Card>
            <h2 className="mb-5 font-bold text-text">
              Property characteristics
            </h2>

            <div className="space-y-6">
              <CheckboxGroup
                title="Property style"
                options={PROPERTY_STYLES}
                selected={form.propertyStyles}
                onChange={(values) =>
                  setForm((current) => ({
                    ...current,
                    propertyStyles: values,
                  }))
                }
                disabled={!canEdit}
              />

              <CheckboxGroup
                title="Suitable for"
                options={SUITABLE_FOR}
                selected={form.suitableFor}
                onChange={(values) =>
                  setForm((current) => ({
                    ...current,
                    suitableFor: values,
                  }))
                }
                disabled={!canEdit}
              />

              <CheckboxGroup
                title="Surroundings"
                options={SURROUNDINGS}
                selected={form.surroundings}
                onChange={(values) =>
                  setForm((current) => ({
                    ...current,
                    surroundings: values,
                  }))
                }
                disabled={!canEdit}
              />
            </div>
          </Card>}

          {step.id === "amenities" && <Card>
            <h2 className="mb-5 font-bold text-text">
              Connectivity and accessibility
            </h2>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-text">
                  Connectivity
                </h3>

                {(
                  [
                    ["wifiAvailable", "Wi-Fi available"],
                    ["workspaceAvailable", "Dedicated workspace"],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="mb-3 flex items-center gap-2 text-sm text-text-secondary"
                  >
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
                <h3 className="mb-3 text-sm font-semibold text-text">
                  Accessibility
                </h3>

                {(
                  [
                    ["wheelchairAccessible", "Wheelchair accessible"],
                    ["liftAvailable", "Lift available"],
                    ["stepFreeAccess", "Step-free access"],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="mb-3 flex items-center gap-2 text-sm text-text-secondary"
                  >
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
          </Card>}

          {step.id === "pricing" && <Card>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <IndianRupee size={21} />
              </div>

              <div>
                <h2 className="font-bold text-text">
                  Pricing
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Set the nightly price and any additional fees.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Price per night"
                name="pricePerNight"
                required
                error={fieldErrors.pricePerNight}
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
                  onBlur={handleFieldBlur("pricePerNight")}
                  hasError={Boolean(fieldErrors.pricePerNight)}
                  {...getFieldA11y("pricePerNight")}
                />
              </FormField>

              <FormField
                label="Cleaning fee"
                name="cleaningFee"
                error={fieldErrors.cleaningFee}
              >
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
                  onBlur={handleFieldBlur("cleaningFee")}
                  hasError={Boolean(fieldErrors.cleaningFee)}
                  {...getFieldA11y("cleaningFee")}
                />
              </FormField>

              <FormField
                label="Currency"
                name="currency"
                required
                error={fieldErrors.currency}
              >
                <Input
                  id="currency"
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                  maxLength={3}
                  required
                  disabled={!canEdit}
                  onBlur={handleFieldBlur("currency")}
                  hasError={Boolean(fieldErrors.currency)}
                  {...getFieldA11y("currency")}
                />
              </FormField>

              <FormField
                label="Base guest count"
                name="baseGuestCount"
                error={fieldErrors.baseGuestCount}
              >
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
                  onBlur={handleFieldBlur("baseGuestCount")}
                  hasError={Boolean(fieldErrors.baseGuestCount)}
                  {...getFieldA11y("baseGuestCount")}
                />
              </FormField>

              <FormField
                label="Extra guest fee"
                name="extraGuestFee"
                error={fieldErrors.extraGuestFee}
              >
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
                  onBlur={handleFieldBlur("extraGuestFee")}
                  hasError={Boolean(fieldErrors.extraGuestFee)}
                  {...getFieldA11y("extraGuestFee")}
                />
              </FormField>

            </div>
          </Card>}

          {step.id === "policies" && (
            <PropertyPolicyFields
              value={policies}
              onChange={(value) => { setPolicies(value); setError(""); }}
              currency={form.currency}
              disabled={!canEdit || busy}
            />
          )}

          {finalStep && (
            <Card>
              <h2 className="font-bold text-text">Review your listing</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-text-secondary">Property</dt><dd>{form.title || "Add basic details"}</dd></div>
                <div><dt className="text-text-secondary">Location</dt><dd>{[form.city, form.state].filter(Boolean).join(", ") || "Add a location"}</dd></div>
                <div><dt className="text-text-secondary">Nightly price</dt><dd>{form.pricePerNight ? `${form.currency} ${form.pricePerNight}` : "Add pricing"}</dd></div>
                <div><dt className="text-text-secondary">Amenities</dt><dd>{splitList(form.amenities).length}</dd></div>
              </dl>
              {!isEditing && <p className="mt-4 text-sm text-text-secondary">Create the draft to unlock photo uploads and admin review.</p>}
              {isEditing && canEdit && !isPublished && hasUnsavedDetails && (
                <p className="mt-4 text-sm text-text-secondary">Save your changes before submitting the listing for review.</p>
              )}
            </Card>
          )}

          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Link to="/host/properties">
              <Button type="button" variant="outline" fullWidth>
                Cancel
              </Button>
            </Link>

            {stepIndex > 0 && (
              <Button type="button" variant="outline" disabled={busy} onClick={() => {
                setError("");
                goToStep(steps[stepIndex - 1].id);
              }}>
                Back
              </Button>
            )}

            {canEdit && (
              <Button
                type="submit"
                isLoading={saving}
                disabled={busy}
              >
                <Save size={17} />
                {!finalStep ? "Save and continue" : isPublished
                  ? revision?.status === "CHANGES_REQUESTED" ? "Resubmit changes" : "Submit changes for review"
                  : isEditing ? "Save changes" : "Create draft"}
              </Button>
            )}

            {finalStep && isEditing && canEdit && !isPublished && (
              <Button
                type="button"
                variant="primary"
                isLoading={submitting}
                disabled={busy || hasUnsavedDetails || !images.length}
                onClick={() => setShowReviewConfirmation(true)}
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

      {showReviewConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setShowReviewConfirmation(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-confirmation-title"
            aria-describedby="review-confirmation-description"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Send size={22} />
            </div>

            <h2
              id="review-confirmation-title"
              className="text-lg font-bold text-text"
            >
              {property?.props.status === "CHANGES_REQUESTED"
                ? "Resubmit property for review?"
                : "Submit property for review?"}
            </h2>

            <p
              id="review-confirmation-description"
              className="mt-2 text-sm leading-6 text-text-secondary"
            >
              {property?.props.status === "CHANGES_REQUESTED"
                ? "Are you sure you want to resubmit this property? The admin team will review your updated details."
                : "Are you sure you want to submit this property for admin review? You will not be able to edit the property while it is under review."}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setShowReviewConfirmation(false)}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="primary"
                isLoading={submitting}
                disabled={submitting}
                onClick={() => void handleSubmitForReview()}
              >
                <Send size={16} />
                {property?.props.status === "CHANGES_REQUESTED"
                  ? "Confirm resubmission"
                  : "Yes, submit for review"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {finalStep && propertyId && property && (
        <div className="mt-7">
          <PropertyImageManager
            propertyId={propertyId}
            images={images}
            disabled={!canEdit || isPublished || busy}
            onImagesChange={setImages}
          />
        </div>
      )}
    </div>
  );
}
