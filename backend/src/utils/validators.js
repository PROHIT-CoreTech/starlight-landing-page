// Shared server-side input validation helpers

export function isSafeImageUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return true;

  // Allow safe relative local asset paths without directory traversal
  if (value.startsWith("assets/")) {
    return !value.includes("..") && !value.includes("\\");
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_err) {
    return false;
  }
}

export function parseSortOrder(rawValue) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return { value: 0, error: "" };
  }
  const str = String(rawValue).trim();
  if (!/^\d+$/.test(str)) {
    return { value: 0, error: "Sort order must be a whole number (0 or greater)." };
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num > 9999) {
    return { value: 0, error: "Sort order must be between 0 and 9999." };
  }
  return { value: num, error: "" };
}

export function parseRating(rawValue) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return { value: null, error: "" };
  }
  const str = String(rawValue).trim();
  if (!/^[1-5]$/.test(str)) {
    return { value: null, error: "Rating must be a whole number between 1 and 5." };
  }
  return { value: Number(str), error: "" };
}

export function parseText(rawValue, { label, min = 0, max = 200, required = false }) {
  const value = String(rawValue || "").trim();
  if (required && !value) {
    return { value: "", error: `${label} is required.` };
  }
  if (value && value.length < min) {
    return { value: "", error: `${label} must be at least ${min} characters.` };
  }
  if (value.length > max) {
    return { value: "", error: `${label} must be ${max} characters or fewer.` };
  }
  return { value, error: "" };
}
