import type { HostelZone, MenuItem, PoolOrderItem } from "@/types";

export const VALID_HOSTEL_ZONES: readonly HostelZone[] = [
  "GATE_A",
  "GATE_B",
  "GATE_C",
];

/**
 * Type guard verifying a zone string matches one of the supported campus drop gates.
 */
export function isValidHostelZone(value: string): value is HostelZone {
  return (VALID_HOSTEL_ZONES as readonly string[]).includes(value);
}

/**
 * Validates and normalizes incoming cart items for pool creation/join requests.
 */
export function sanitizePoolOrderItems(rawItems: unknown): PoolOrderItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return null;
  }

  const parsed: PoolOrderItem[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== "object") return null;
    const candidate = item as Record<string, unknown>;
    const menuItemId =
      typeof candidate.menuItemId === "string"
        ? candidate.menuItemId.trim()
        : "";
    const name =
      typeof candidate.name === "string" ? candidate.name.trim() : "";
    const qty = Number(candidate.qty);
    const unitPrice = Number(candidate.unitPrice);

    if (
      !menuItemId ||
      !name ||
      !Number.isInteger(qty) ||
      qty <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      return null;
    }

    parsed.push({
      menuItemId,
      name,
      qty,
      unitPrice: Math.round(unitPrice),
    });
  }

  return parsed;
}

/**
 * Reconciles client-submitted order items against authoritative restaurant menu prices.
 */
export function reconcilePoolOrderItems(
  items: PoolOrderItem[],
  menuItems: MenuItem[]
): PoolOrderItem[] {
  return items.map((item) => {
    const catalogItem = menuItems.find((m) => m.id === item.menuItemId);
    return catalogItem
      ? {
          menuItemId: catalogItem.id,
          name: catalogItem.name,
          qty: item.qty,
          unitPrice: catalogItem.price,
        }
      : item;
  });
}
