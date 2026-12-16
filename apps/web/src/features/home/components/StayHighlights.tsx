import { Accessibility, BriefcaseBusiness, Compass, House, Sparkles, Users } from "lucide-react";
import type { PropertyDetails } from "../../host/types/property.types";

function describeFeatures(values?: string[]) {
  return values?.map((value) =>
    value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ")
  ).join(" · ");
}

export default function StayHighlights({ stay }: { stay: PropertyDetails }) {
  const { basicDetails, features, connectivity, accessibility } = stay;
  const rows = [
    { icon: House, label: "Property style", detail: describeFeatures(features?.propertyStyles) },
    { icon: Users, label: "Ideal for", detail: describeFeatures(features?.suitableFor) },
    { icon: Compass, label: "Surroundings", detail: describeFeatures(features?.surroundings) },
    {
      icon: BriefcaseBusiness,
      label: "Work and connectivity",
      detail: [
        connectivity?.wifiAvailable && "Wi-Fi",
        connectivity?.workspaceAvailable && "Workspace",
      ].filter(Boolean).join(" · "),
    },
    {
      icon: Accessibility,
      label: "Accessibility",
      detail: [
        accessibility?.wheelchairAccessible && "Wheelchair accessible",
        accessibility?.stepFreeAccess && "Step-free access",
        accessibility?.liftAvailable && "Lift",
      ].filter(Boolean).join(" · "),
    },
  ].filter(({ detail }) => detail);
  const highlights = basicDetails.highlights?.filter((item) => item.trim()) ?? [];
  if (!highlights.length && !rows.length) return null;

  return (
    <section className="border-t border-border pt-8" aria-labelledby="stay-highlights">
      <h2 id="stay-highlights" className="text-xl font-extrabold">Stay highlights</h2>
      {highlights.length > 0 && (
        <ul className="mt-4 space-y-3 rounded-2xl bg-primary/5 p-5">
          {highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-3 text-sm font-medium leading-6">
              <Sparkles size={17} aria-hidden className="mt-1 shrink-0 text-primary" />
              {highlight}
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <dl className="mt-5 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
          {rows.map(({ icon: Icon, label, detail }) => (
            <div key={label}>
              <dt className="flex items-center gap-3 text-sm font-bold">
                <Icon size={20} aria-hidden className="text-primary" />
                {label}
              </dt>
              <dd className="mt-1 pl-8 text-sm leading-6 text-text-secondary">{detail}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
