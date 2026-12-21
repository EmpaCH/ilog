import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import {
  applyLab205LogbookTypes,
  checkLab205LogbookTypes,
  lab205LogbookCollection,
  planLab205LogbookTypes,
} from "../apis/maintenance/lab205LogbookTypes";

// Lab 205 migration only: delete with lab205LogbookTypes.ts

// A fake type with metadata and the codes of its assigned property types
const type = (code: string, metaData: Record<string, string>, properties: string[]) =>
  ({
    getCode: () => code,
    getMetaData: () => metaData,
    getPropertyAssignments: () => properties.map((p) => ({ getPropertyType: () => ({ getCode: () => p }) })),
  }) as unknown as openbis.SampleType;

const sample = (typeCode: string) => ({ getType: () => ({ getCode: () => typeCode }) }) as unknown as openbis.Sample;

const types = [
  type("BAKEOUT", { collectionType: "LOGBOOK_COLLECTION" }, ["NAME", "ILOG_LOGBOOK"]),
  type("NOTE", { category: "LOGBOOK_ENTRY" }, ["NAME"]),
  type("REPAIR", { color: "#ff0000" }, ["NAME", "ILOG_LOGBOOK"]),
  type("ODD", { category: "INSTRUMENT" }, ["ILOG_LOGBOOK"]),
  type("LASER", { category: "INSTRUMENT" }, ["NAME"]),
];

describe("planLab205LogbookTypes", () => {
  test("sorts the types with ILOG_LOGBOOK by what the fix does with them", () => {
    const plan = planLab205LogbookTypes(types, null);
    expect(plan.alreadyLogbook).toEqual(["BAKEOUT"]);
    expect(plan.missing).toEqual(["REPAIR"]);
    expect(plan.conflicting).toEqual([{ code: "ODD", category: "INSTRUMENT" }]);
    expect(plan.collection).toBeNull();
  });

  test("shows an unknown legacy category as conflicting, not missing", () => {
    const plan = planLab205LogbookTypes([type("X", { collectionType: "OTHER" }, ["ILOG_LOGBOOK"])], null);
    expect(plan.missing).toEqual([]);
    expect(plan.conflicting).toEqual([{ code: "X", category: "collectionType = OTHER" }]);
  });

  test("counts the collection's objects that the logbook won't show, even after the fix", () => {
    const plan = planLab205LogbookTypes(types, [
      sample("BAKEOUT"), sample("NOTE"), sample("REPAIR"), sample("LASER"), sample("LASER"), sample("ODD"),
    ]);
    expect(plan.collection).toEqual({
      identifier: lab205LogbookCollection,
      total: 6,
      notListed: [{ typeCode: "LASER", count: 2 }, { typeCode: "ODD", count: 1 }],
    });
  });
});

describe("checkLab205LogbookTypes", () => {
  test("reports a missing collection", async () => {
    const api = {
      searchSampleTypes: vi.fn(async () => ({ getObjects: () => types })),
      getExperiments: vi.fn(async () => ({})),
    };
    const plan = await checkLab205LogbookTypes(api as unknown as openbis.OpenBISJavaScriptFacade);
    expect(plan.missing).toEqual(["REPAIR"]);
    expect(plan.collection).toBeNull();
  });
});

describe("applyLab205LogbookTypes", () => {
  test("adds the logbook entry category and keeps the other metadata", async () => {
    const api = { updateSampleTypes: vi.fn(async () => undefined) };
    await applyLab205LogbookTypes(api as unknown as openbis.OpenBISJavaScriptFacade, ["REPAIR"]);
    const [[updates]] = api.updateSampleTypes.mock.calls as unknown as openbis.SampleTypeUpdate[][][];
    expect(updates).toHaveLength(1);
    expect((updates[0].getTypeId() as openbis.EntityTypePermId).getPermId()).toBe("REPAIR");
    // A single "add" action: the type's other metadata is not removed
    const actions = updates[0].getMetaData().getActions();
    expect(actions).toHaveLength(1);
    expect(JSON.stringify(actions[0])).toContain("ListUpdateActionAdd");
    expect(actions[0].getItems()).toEqual([{ category: "LOGBOOK_ENTRY" }]);
  });

  test("does nothing without types", async () => {
    const api = { updateSampleTypes: vi.fn(async () => undefined) };
    await applyLab205LogbookTypes(api as unknown as openbis.OpenBISJavaScriptFacade, []);
    expect(api.updateSampleTypes).not.toHaveBeenCalled();
  });
});
