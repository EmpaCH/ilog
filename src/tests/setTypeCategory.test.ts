import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import { setObjectTypeCategory } from "../apis/type/typeAPI";

// A fake openBIS facade with one object type without LOCATION, where the LOCATION property type
// exists. Assigning LOCATION to the type fails when assignFails is set.
const fakeApi = (assignFails: boolean) => ({
  searchSampleTypes: vi.fn(async () => ({
    getObjects: () => [
      {
        getCode: () => "PUMP",
        getPermId: () => new openbis.EntityTypePermId("PUMP"),
        getMetaData: () => ({}),
        getPropertyAssignments: () => [],
      },
    ],
  })),
  executeOperations: vi.fn(async () => undefined),
  getPropertyTypes: vi.fn(async () => ({ LOCATION: { getMetaData: () => ({}) } })),
  updateSampleTypes: vi.fn(async () => {
    if (assignFails) throw new Error("not allowed");
  }),
});

const asApi = (api: ReturnType<typeof fakeApi>) => api as unknown as openbis.OpenBISJavaScriptFacade;

describe("setObjectTypeCategory", () => {
  test("sets the category and adds LOCATION", async () => {
    const api = fakeApi(false);
    await setObjectTypeCategory(asApi(api), "PUMP", "COMPONENT");
    expect(api.executeOperations).toHaveBeenCalledTimes(1);
    expect(api.updateSampleTypes).toHaveBeenCalledTimes(1);
  });

  test("says that the category was set when LOCATION can't be added", async () => {
    const api = fakeApi(true);
    await expect(setObjectTypeCategory(asApi(api), "PUMP", "INSTRUMENT")).rejects.toThrow(
      "The type PUMP was set as Instrument, but the LOCATION property could not be added to it: not allowed."
    );
    // The category was written before
    expect(api.executeOperations).toHaveBeenCalledTimes(1);
  });
});
