/** Turns a product or category name into a URL-safe slug. */
export function slugify(input: string, maxLength = 70): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[|/\\]+/g, " ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
  if (slug.length <= maxLength) return slug || "item";
  return slug.slice(0, maxLength).replace(/-[^-]*$/, "") || "item";
}
