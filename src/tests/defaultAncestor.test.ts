import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import {
  componentCategory,
  defaultAncestorMetadataKey,
  getDefaultAncestor,
  instrumentCategory,
} from "../apis/shared/category";
import { setDefaultAncestor } from "../apis/type/typeAPI";

// Minimal stand-in for an openBIS object type of a category, marked as default ancestor or not
const fakeType = (code: string, category: string, isDefault = false) =>
  ({
    getCode: () => code,
    getPermId: () => new openbis.EntityTypePermId(code, "SAMPLE"),
    getMetaData: () => ({ category, ...(isDefault ? { [defaultAncestorMetadataKey]: "true" } : {}) }),
    getPropertyAssignments: () => [],
  }) as unknown as openbis.SampleType;

describe("getDefaultAncestor", () => {
  const types = [
    fakeType("INSTRUMENT", instrumentCategory, true),
    fakeType("LASER", instrumentCategory),
    fakeType("COMPONENT", componentCategory),
  ];

  test("finds the type marked as default ancestor of the category", () => {
    expect(getDefaultAncestor(types, instrumentCategory)?.getCode()).toBe("INSTRUMENT");
  });

  test("a type named like the category is not a default ancestor unless marked", () => {
    expect(getDefaultAncestor(types, componentCategory)).toBeUndefined();
  });

  test("no default ancestor without a category", () => {
    expect(getDefaultAncestor(types, "")).toBeUndefined();
  });
});

describe("setDefaultAncestor", () => {
  const fakeApi = (types: openbis.SampleType[]) => ({
    searchSampleTypes: vi.fn(async () => ({ getObjects: () => types })),
    updateSampleTypes: vi.fn(async () => undefined),
  });

  // The type codes and metadata actions of the updates sent to openBIS
  const sentUpdates = (api: ReturnType<typeof fakeApi>) => {
    const [[updates]] = api.updateSampleTypes.mock.calls as unknown as openbis.SampleTypeUpdate[][][];
    return updates.map((update) => ({
      code: (update.getTypeId() as openbis.EntityTypePermId).getPermId(),
      actions: JSON.stringify(update.getMetaData().getActions()),
    }));
  };

  test("marks the new default and clears the previous one of the same category only", async () => {
    const api = fakeApi([
      fakeType("INSTRUMENT", instrumentCategory, true),
      fakeType("LASER", instrumentCategory),
      fakeType("COMPONENT", componentCategory, true),
    ]);
    await setDefaultAncestor(api as unknown as openbis.OpenBISJavaScriptFacade, instrumentCategory, "LASER");
    const updates = sentUpdates(api);
    expect(updates.map((u) => u.code).sort()).toEqual(["INSTRUMENT", "LASER"]);
    expect(updates.find((u) => u.code === "LASER")?.actions).toContain("true");
  });

  test("clearing the default only updates the current default", async () => {
    const api = fakeApi([fakeType("INSTRUMENT", instrumentCategory, true), fakeType("LASER", instrumentCategory)]);
    await setDefaultAncestor(api as unknown as openbis.OpenBISJavaScriptFacade, instrumentCategory, "");
    expect(sentUpdates(api).map((u) => u.code)).toEqual(["INSTRUMENT"]);
  });

  test("sends nothing when the default doesn't change", async () => {
    const api = fakeApi([fakeType("INSTRUMENT", instrumentCategory, true)]);
    await setDefaultAncestor(api as unknown as openbis.OpenBISJavaScriptFacade, instrumentCategory, "INSTRUMENT");
    expect(api.updateSampleTypes).not.toHaveBeenCalled();
  });
});
