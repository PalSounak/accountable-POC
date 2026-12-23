import { describe, expect, it } from "vitest";
import { getConflictMap } from "./api";

describe("getConflictMap", () => {
  it("extracts linked records from an API conflict response", () => {
    expect(
      getConflictMap({
        status: 409,
        detail: {
          message: "Contact is linked to other records",
          activities: [{ id: 4, description: "Follow-up" }],
          deals: [{ id: 7, name: "Renewal" }],
        },
      }),
    ).toEqual({
      activities: [{ id: 4, description: "Follow-up" }],
      deals: [{ id: 7, name: "Renewal" }],
    });
  });

  it("rejects malformed or unrelated errors", () => {
    expect(getConflictMap({ detail: "Not found" })).toBeUndefined();
    expect(
      getConflictMap({ detail: { activities: [{ name: "Missing ID" }] } }),
    ).toBeUndefined();
    expect(getConflictMap(new Error("Network error"))).toBeUndefined();
  });
});
