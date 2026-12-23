export type AccessMode = "guest" | "manager";

export const ACCESS_MODE_KEY = "casamare_mode";

function parseMode(value: string | null | undefined): AccessMode | null {
  if (value === "guest" || value === "manager") return value;
  return null;
}

export function getStoredAccessMode(): AccessMode | null {
  if (typeof window === "undefined") return null;

  try {
    const fromStorage = parseMode(window.localStorage.getItem(ACCESS_MODE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
  }

  const cookieEntry = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${ACCESS_MODE_KEY}=`));
  if (!cookieEntry) return null;

  return parseMode(decodeURIComponent(cookieEntry.split("=")[1] ?? ""));
}

export function setStoredAccessMode(mode: AccessMode): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(ACCESS_MODE_KEY, mode);
  } catch {
  }

  document.cookie = `${ACCESS_MODE_KEY}=${mode}; path=/; max-age=604800; SameSite=Lax`;
}
