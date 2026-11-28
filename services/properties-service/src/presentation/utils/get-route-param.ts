export function getRouteParam(
  value: string | string[] | undefined,
): string {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && value.length === 1) {
    return value[0]!;
  }

  throw new Error("Invalid route parameter");
}