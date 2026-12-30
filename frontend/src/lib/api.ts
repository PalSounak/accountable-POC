export type ConflictRecord = {
  id: number;
  name?: string;
  description?: string;
};

export type ConflictMap = Record<string, ConflictRecord[]>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isConflictRecord(value: unknown): value is ConflictRecord {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    (value.name === undefined || typeof value.name === "string") &&
    (value.description === undefined || typeof value.description === "string")
  );
}

export function getConflictMap(error: unknown): ConflictMap | undefined {
  if (!isRecord(error) || !isRecord(error.detail)) return undefined;

  const entries = Object.entries(error.detail).filter(
    ([key]) => key !== "message",
  );
  if (
    entries.length === 0 ||
    entries.some(
      ([, records]) =>
        !Array.isArray(records) || !records.every(isConflictRecord),
    )
  ) {
    return undefined;
  }

  return Object.fromEntries(entries) as ConflictMap;
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const authorization = (await import("./auth")).getAuthAuthorization();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(authorization ? { Authorization: authorization } : {}),
      ...options?.headers,
    },
  });
  if (response.status === 401) {
    window.dispatchEvent(new Event("accountable-unauthorized"));
  }
  if (!response.ok) {
    let detail: unknown = "Request failed";
    try {
      const body = await response.json();
      detail = body.detail ?? body;
    } catch {
      detail = "Request failed";
    }
    throw { status: response.status, detail };
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
