export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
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
