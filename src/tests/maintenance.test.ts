import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import {
  applyComponentLocationFixes,
  applyElnRegistrations,
  planComponentLocationFixes,
  planElnRegistrations,
} from "../apis/maintenance/maintenanceAPI";
import { generalElnSettings, newTypeSettings, propertyElnSettings } from "../apis/eln/elnSettings";

// ---- Lab 205 migration only: component locations. Delete from here to the matching end marker,
// with applyComponentLocationFixes and planComponentLocationFixes in the imports above
// (see docs/lab205-migration.md).

// A fake object with a category, a code, a space and a LOCATION value
const sample = (permId: string, category: string, code: string, space: string, location?: string) =>
  ({
    getPermId: () => ({ getPermId: () => permId }),
    getCode: () => code,
    getSpace: () => ({ getCode: () => space }),
    getType: () => ({ getMetaData: () => ({ category }) }),
    getProperty: (property: string) => (property === "LOCATION" ? location : undefined),
  }) as unknown as openbis.Sample;

describe("planComponentLocationFixes", () => {
  test("replaces an instrument's code with its permId", () => {
    const plan = planComponentLocationFixes([
      sample("1-1", "INSTRUMENT", "INSTRUMENT12", "LAB"),
      sample("1-2", "COMPONENT", "COMP1", "LAB", "INSTRUMENT12"),
    ]);
    expect(plan.fixes).toEqual([
      {
        componentPermId: "1-2",
        componentCode: "COMP1",
        oldValue: "INSTRUMENT12",
        instrumentPermId: "1-1",
        instrumentCode: "INSTRUMENT12",
      },
    ]);
    expect(plan.unresolved).toEqual([]);
  });

  test("leaves permIds and empty locations alone", () => {
    const plan = planComponentLocationFixes([
      sample("1-1", "INSTRUMENT", "INSTRUMENT12", "LAB"),
      sample("1-2", "COMPONENT", "COMP1", "LAB", "1-1"),
      sample("1-3", "COMPONENT", "COMP2", "LAB", "20251028024642022-252"),
      sample("1-4", "COMPONENT", "COMP3", "LAB"),
    ]);
    expect(plan).toEqual({ fixes: [], unresolved: [] });
  });

  test("prefers the instrument in the component's space when several have the code", () => {
    const plan = planComponentLocationFixes([
      sample("1-1", "INSTRUMENT", "INSTRUMENT12", "OTHER"),
      sample("1-2", "INSTRUMENT", "INSTRUMENT12", "LAB"),
      sample("1-3", "COMPONENT", "COMP1", "LAB", "INSTRUMENT12"),
    ]);
    expect(plan.fixes.map((f) => f.instrumentPermId)).toEqual(["1-2"]);
  });

  test("lists a code it can't resolve without changing it", () => {
    const plan = planComponentLocationFixes([
      sample("1-1", "INSTRUMENT", "INSTRUMENT12", "A"),
      sample("1-2", "INSTRUMENT", "INSTRUMENT12", "B"),
      sample("1-3", "COMPONENT", "COMP1", "LAB", "INSTRUMENT12"),
      sample("1-4", "COMPONENT", "COMP2", "LAB", "ROOM_1"),
    ]);
    expect(plan.fixes).toEqual([]);
    expect(plan.unresolved.map((u) => [u.componentCode, u.reason])).toEqual([
      ["COMP1", "2 instruments have this code"],
      ["COMP2", "No instrument has this code"],
    ]);
  });

  test("only matches instruments, not components with the same code", () => {
    const plan = planComponentLocationFixes([
      sample("1-1", "COMPONENT", "PART", "LAB"),
      sample("1-2", "COMPONENT", "COMP1", "LAB", "PART"),
    ]);
    expect(plan.fixes).toEqual([]);
    expect(plan.unresolved).toHaveLength(1);
  });
});

describe("applyComponentLocationFixes", () => {
  test("writes the instrument permIds in one update", async () => {
    const api = { updateSamples: vi.fn(async () => []) };
    await applyComponentLocationFixes(api as unknown as openbis.OpenBISJavaScriptFacade, [
      { componentPermId: "1-2", componentCode: "C1", oldValue: "I", instrumentPermId: "1-1", instrumentCode: "I" },
    ]);
    const [[updates]] = api.updateSamples.mock.calls as unknown as openbis.SampleUpdate[][][];
    expect(updates).toHaveLength(1);
    expect((updates[0].getObjectId() as openbis.SamplePermId).getPermId()).toBe("1-2");
    expect(updates[0].getProperties()["LOCATION"]).toBe("1-1");
  });

  test("does nothing without fixes", async () => {
    const api = { updateSamples: vi.fn(async () => []) };
    await applyComponentLocationFixes(api as unknown as openbis.OpenBISJavaScriptFacade, []);
    expect(api.updateSamples).not.toHaveBeenCalled();
  });
});

// ---- End of Lab 205 migration only: component locations

describe("planElnRegistrations", () => {
  test("lists the types without an ELN entry", () => {
    const settings = { inventorySpaces: [], sampleTypeDefinitionsExtension: { B: { ...newTypeSettings } } };
    expect(planElnRegistrations(["C", "B", "A"], settings)).toEqual(["A", "C"]);
  });

  test("handles settings without type entries", () => {
    expect(planElnRegistrations(["A"], {} as any)).toEqual(["A"]);
  });
});

describe("applyElnRegistrations", () => {
  // A fake openBIS facade holding the ELN settings
  const fakeApi = (extension: Record<string, unknown>) => ({
    getSamples: vi.fn(async () => ({
      [generalElnSettings]: {
        getJsonProperty: () => JSON.stringify({ inventorySpaces: ["X"], sampleTypeDefinitionsExtension: extension }),
      },
    })),
    updateSamples: vi.fn(async () => []),
  });

  const written = (api: ReturnType<typeof fakeApi>) => {
    const [[updates]] = api.updateSamples.mock.calls as unknown as openbis.SampleUpdate[][][];
    return JSON.parse(updates[0].getProperties()[propertyElnSettings] as string);
  };

  test("adds the missing types and keeps existing entries and settings", async () => {
    const custom = { ...newTypeSettings, SHOW_ON_NAV: false };
    const api = fakeApi({ B: custom });
    await applyElnRegistrations(api as unknown as openbis.OpenBISJavaScriptFacade, ["A", "B"]);
    expect(api.updateSamples).toHaveBeenCalledTimes(1);
    expect(written(api)).toEqual({
      inventorySpaces: ["X"],
      sampleTypeDefinitionsExtension: { A: newTypeSettings, B: custom },
    });
  });

  test("writes nothing when all types are registered", async () => {
    const api = fakeApi({ A: newTypeSettings });
    await applyElnRegistrations(api as unknown as openbis.OpenBISJavaScriptFacade, ["A"]);
    expect(api.updateSamples).not.toHaveBeenCalled();
  });
});
