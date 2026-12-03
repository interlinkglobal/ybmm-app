const campuses = {
  alice: "Alice",
  london: "London",
} as const;

type CampusId = keyof typeof campuses;

const configured = (import.meta.env.VITE_CAMPUS as string | undefined)
  ?.trim()
  .toLowerCase();
export const campusId: CampusId | undefined =
  configured === "alice" || configured === "london" ? configured : undefined;
export const campusName = campusId ? campuses[campusId] : undefined;

export function campusHeaders() {
  if (!campusId) throw new Error("Set VITE_CAMPUS to Alice or London.");
  return { "x-ybmm-campus": campusId };
}
