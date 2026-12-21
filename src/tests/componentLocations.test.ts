import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import { updateComponentLocations } from "../apis/object/objectAPI";

const INSTRUMENT = "20260101000000000-1";

// A fake openBIS facade holding objects by permId, each with a category and a LOCATION value
const fakeApi = (objects: Record<string, { category: string; location?: string }>) => ({
  getSamples: vi.fn(async (ids: openbis.SamplePermId[]) =>
    Object.fromEntries(
      ids
        .map((id) => id.getPermId())
        .filter((permId) => objects[permId])
        .map((permId) => [
          permId,
          {
            getType: () => ({ getMetaData: () => ({ category: objects[permId].category }) }),
            getProperty: (code: string) => (code === "LOCATION" ? objects[permId].location : undefined),
          },
        ])
    )
  ),
  updateSamples: vi.fn(async () => []),
});

const asApi = (api: ReturnType<typeof fakeApi>) => api as unknown as openbis.OpenBISJavaScriptFacade;

// The LOCATION written per object by the updateSamples call
const writtenLocations = (api: ReturnType<typeof fakeApi>) => {
  if (api.updateSamples.mock.calls.length === 0) return {};
  const [[updates]] = api.updateSamples.mock.calls as unknown as openbis.SampleUpdate[][][];
  return Object.fromEntries(
    updates.map((u) => [(u.getObjectId() as openbis.SamplePermId).getPermId(), u.getProperties()["LOCATION"]])
  );
};

describe("updateComponentLocations", () => {
  test("attaches only components, not other selected objects", async () => {
    const api = fakeApi({ C1: { category: "COMPONENT" }, P1: { category: "" } });
    await updateComponentLocations(asApi(api), INSTRUMENT, { attach: ["C1", "P1"] });
    expect(writtenLocations(api)).toEqual({ C1: INSTRUMENT });
  });

  test("detaches a component that is attached to this instrument", async () => {
    const api = fakeApi({ C1: { category: "COMPONENT", location: INSTRUMENT } });
    await updateComponentLocations(asApi(api), INSTRUMENT, { detach: ["C1"] });
    expect(writtenLocations(api)).toEqual({ C1: null });
  });

  test("leaves a component that has been moved elsewhere", async () => {
    const api = fakeApi({ C1: { category: "COMPONENT", location: "20260101000000000-9" } });
    await updateComponentLocations(asApi(api), INSTRUMENT, { detach: ["C1"] });
    expect(api.updateSamples).not.toHaveBeenCalled();
  });

  test("does nothing for components already attached or without changes", async () => {
    const api = fakeApi({ C1: { category: "COMPONENT", location: INSTRUMENT } });
    await updateComponentLocations(asApi(api), INSTRUMENT, { attach: ["C1"] });
    await updateComponentLocations(asApi(api), INSTRUMENT, {});
    expect(api.updateSamples).not.toHaveBeenCalled();
  });
});
