import { describe, expect, test } from "vitest";
import openbis from "@openbis/openbis.esm";
import { planSubtypePropertyAdditions } from "../apis/type/typeAPI";
import { ObjectTypeDefinition } from "../apis/type/commonType";

// Minimal stand-in for an openBIS object type with a base type and assigned properties
const fakeType = (code: string, baseType: string | undefined, propertyCodes: string[]) =>
  ({
    getCode: () => code,
    getPermId: () => new openbis.EntityTypePermId(code),
    getMetaData: () => (baseType ? { baseType } : {}),
    getPropertyAssignments: () =>
      propertyCodes.map((p, i) => ({ getPropertyType: () => ({ getCode: () => p }), getOrdinal: () => i + 1 })),
  }) as unknown as openbis.SampleType;

const parent: ObjectTypeDefinition = {
  code: "PUMP",
  generatedCodePrefix: "PUMP",
  description: "",
  category: "INSTRUMENT",
  propertyTypes: {
    "General Info": [{ code: "NAME", type: "reference" }, { code: "POWER", type: "reference" }],
    Specs: [{ code: "FLOW", type: "reference" }],
  },
};

// The added properties per type, as { type: [[property, section, ordinal]] }
const planned = (allTypes: openbis.SampleType[]) =>
  Object.fromEntries(
    planSubtypePropertyAdditions(parent, allTypes).map((update) => [
      (update.getTypeId() as openbis.EntityTypePermId).getPermId(),
      update.getPropertyAssignments().getActions().flatMap((a: any) =>
        (a.getItems() as openbis.PropertyAssignmentCreation[]).map((c) => [
          (c.getPropertyTypeId() as openbis.PropertyTypePermId).getPermId(),
          c.getSection(),
          c.getOrdinal(),
        ])
      ),
    ])
  );

describe("planSubtypePropertyAdditions", () => {
  test("adds the parent's new properties to a child, in the parent's sections", () => {
    expect(planned([fakeType("PUMP", undefined, []), fakeType("TURBO_PUMP", "PUMP", ["NAME", "SPEED"])])).toEqual({
      TURBO_PUMP: [["POWER", "General Info", 3], ["FLOW", "Specs", 4]],
    });
  });

  test("also updates grandchildren", () => {
    const types = [
      fakeType("TURBO_PUMP", "PUMP", ["NAME", "POWER", "FLOW"]),
      fakeType("MINI_TURBO", "TURBO_PUMP", ["NAME", "POWER"]),
    ];
    expect(planned(types)).toEqual({ MINI_TURBO: [["FLOW", "Specs", 3]] });
  });

  test("leaves unrelated types and children that have everything alone", () => {
    const types = [
      fakeType("VALVE", undefined, ["NAME"]),
      fakeType("TURBO_PUMP", "PUMP", ["NAME", "POWER", "FLOW"]),
    ];
    expect(planned(types)).toEqual({});
  });

  test("does not loop on a cycle in the base types", () => {
    const types = [fakeType("A", "B", []), fakeType("B", "A", [])];
    expect(planned(types)).toEqual({});
  });
});
