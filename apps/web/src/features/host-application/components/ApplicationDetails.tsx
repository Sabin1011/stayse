import type { MyHostApplication, HostDocumentType } from "../types/hostApplication.types";

const documentLabels: Record<HostDocumentType, string> = {
  ID_PROOF: "Identity proof",
  ADDRESS_PROOF: "Address proof",
  OWNERSHIP_PROOF: "Property ownership proof",
  LICENSE: "Business license",
  OTHER: "Supporting document",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function ApplicationDetails({ application }: { application: MyHostApplication }) {
  const { applicantDetails, businessDetails, documentReferences, review } = application;
  const address = applicantDetails.residentialAddress;
  const fields = [
    ["Application ID", application.id],
    ["Application type", application.verificationType === "BUSINESS" ? "Business" : "Individual"],
    ["Legal name", applicantDetails.legalName],
    ["Phone", applicantDetails.contactPhone],
    ["Email", applicantDetails.contactEmail],
    ["Residential address", [address.addressLine, address.city, address.state, address.postalCode, address.countryCode].filter(Boolean).join(", ")],
    ["Business name", businessDetails?.businessName],
    ["Registration number", businessDetails?.registrationNumber],
    ["Submitted", application.submittedAt && formatDate(application.submittedAt)],
    ["Last updated", formatDate(application.updatedAt)],
    ["Reviewed", review?.reviewedAt && formatDate(review.reviewedAt)],
  ];

  return (
    <section className="text-text">
      <h2 className="text-lg font-bold">Application details</h2>
      <dl className="mt-5 grid gap-5 sm:grid-cols-2">
        {fields.map(([label, value]) => value && (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {documentReferences.length > 0 && (
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="font-bold">Uploaded documents</h3>
          <ul className="mt-3 divide-y divide-border">
            {documentReferences.map(({ documentType, uploadedAt }, index) => (
              <li key={index} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                {documentLabels[documentType]}
                <span className="text-text-secondary">Uploaded {formatDate(uploadedAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
