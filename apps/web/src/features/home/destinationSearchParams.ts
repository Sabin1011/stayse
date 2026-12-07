import type { DestinationSuggestion } from "../../services/api/propertyApi";

export function setDestinationSearchParams(
  params: URLSearchParams,
  destination: string,
  suggestion: DestinationSuggestion | null,
) {
  params.delete("bounds");
  if (suggestion || params.get("destination") !== destination) {
    params.delete("placeName");
    params.delete("placeBounds");
    params.delete("countryCode");
  }

  if (destination) params.set("destination", destination);
  else params.delete("destination");
  if (suggestion) {
    params.set("placeName", suggestion.name);
    if (suggestion.bounds) params.set("placeBounds", suggestion.bounds);
    if (suggestion.countryCode) params.set("countryCode", suggestion.countryCode);
  }
}
