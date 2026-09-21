export function formatNullable(
  sections: Record<string, string | undefined>[],
): string {
  if (sections.length === 0) return "";
  return sections
    .map((section, index) => {
      const body = Object.entries(section)
        .filter(
          (entry): entry is [string, string] =>
            entry[1] != null && entry[1] !== "",
        )
        .map(([key, value]) => `- ${key}: ${value}`)
        .join("\n");
      return body ? `${index + 1}.\n${body}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
}
