"use client";

export const toSlug = (value: string): string => {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

export const buildProductSlug = (id: number | string, name?: string): string => {
  const idPart = typeof id === "number" ? id.toString() : id;
  const namePart = name ? `-${toSlug(name)}` : "";
  return `${idPart}${namePart}`;
};

export const findProductBySlug = <T extends { id?: number; name?: string }>(
  items: T[],
  slug: string
): T | undefined => {
  const [idFromSlug] = slug.split("-");
  const byId = items.find((item) => item.id?.toString() === idFromSlug);
  if (byId) return byId;

  const normalizedSlug = toSlug(slug);
  return items.find((item) => toSlug(item.name ?? "") === normalizedSlug);
};



































