import { describe, expect, test } from "vitest";
import openbis from "@openbis/openbis.esm";
import {
  ObjectTypeDefinition,
  PropertyTypesSchema,
  findDescendants,
  hasExistingAncestor,
  switchAncestorProperties,
} from "../apis/type/commonType";
import { convertObjectTypeDefinitionToUpdateOperations } from "../apis/type/helpersTypeAPI";
import { PropertyType } from "../apis/propertyType/commonPropertyType";

// A property of a schema, with only the fields the functions look at
const prop = (code: string) => ({ code, type: "local", dataType: "VARCHAR" }) as unknown as PropertyType;

// Minimal stand-in for an openBIS object type with an optional ancestor
const fakeType = (code: string, baseType?: string) =>
  ({
    getCode: () => code,
    getPermId: () => new openbis.EntityTypePermId(code, "SAMPLE"),
    getMetaData: () => (baseType ? { baseType } : {}),
  }) as unknown as openbis.SampleType;

const definition = (code: string, baseType?: string) =>
  ({ code, baseType, generatedCodePrefix: "", description: "", category: "", propertyTypes: {} }) as ObjectTypeDefinition;

describe("findDescendants", () => {
  const types = [
    { code: "INSTRUMENT" },
    { code: "LASER", baseType: "INSTRUMENT" },
    { code: "LASER.FIBER", baseType: "LASER" },
    { code: "LENS" },
  ];

  test("finds children and grandchildren", () => {
    expect(findDescendants("INSTRUMENT", types)).toEqual(new Set(["LASER", "LASER.FIBER"]));
  });

  test("a type without children has none", () => {
    expect(findDescendants("LENS", types).size).toBe(0);
  });

  test("stops at a cycle", () => {
    const cycle = [{ code: "A", baseType: "B" }, { code: "B", baseType: "A" }];
    expect(findDescendants("A", cycle)).toEqual(new Set(["A", "B"]));
  });
});

describe("hasExistingAncestor", () => {
  test("an ancestor that exists counts", () => {
    expect(hasExistingAncestor("INSTRUMENT", ["INSTRUMENT", "LASER"])).toBe(true);
  });

  test("no ancestor, or one that doesn't exist (like ILOG), doesn't count", () => {
    expect(hasExistingAncestor(undefined, ["INSTRUMENT"])).toBe(false);
    expect(hasExistingAncestor("", ["INSTRUMENT"])).toBe(false);
    expect(hasExistingAncestor("ILOG", ["INSTRUMENT"])).toBe(false);
  });
});

describe("switchAncestorProperties", () => {
  const own: PropertyTypesSchema = { General: [prop("NAME"), prop("POWER")] };
  const instrument: PropertyTypesSchema = { General: [prop("NAME"), prop("LOCATION")], Extra: [prop("SERIAL")] };
  const lens: PropertyTypesSchema = { General: [prop("FOCAL_LENGTH")] };

  test("keeps the type's own properties and adds the ancestor's it lacks", () => {
    expect(switchAncestorProperties(own, new Set(["NAME", "POWER"]), undefined, instrument)).toEqual({
      General: [prop("NAME"), prop("POWER"), prop("LOCATION")],
      Extra: [prop("SERIAL")],
    });
  });

  test("choosing another ancestor takes the previous one's added properties away", () => {
    const withInstrument = switchAncestorProperties(own, new Set(["NAME", "POWER"]), undefined, instrument);
    expect(switchAncestorProperties(withInstrument, new Set(["NAME", "POWER"]), instrument, lens)).toEqual({
      General: [prop("NAME"), prop("POWER"), prop("FOCAL_LENGTH")],
    });
  });

  test("clearing the choice gives back the type's own properties", () => {
    const withInstrument = switchAncestorProperties(own, new Set(["NAME", "POWER"]), undefined, instrument);
    expect(switchAncestorProperties(withInstrument, new Set(["NAME", "POWER"]), instrument, undefined)).toEqual(own);
  });

  test("keeps properties the saved type already had, even if the previous ancestor has them too", () => {
    const saved = { General: [prop("NAME"), prop("LOCATION")] };
    expect(switchAncestorProperties(saved, new Set(["NAME", "LOCATION"]), instrument, undefined)).toEqual(saved);
  });
});


describe("saving the ancestor of an existing type", () => {
  const types = [
    fakeType("INSTRUMENT"),
    fakeType("LASER"),
    fakeType("LENS", "INSTRUMENT"),
    fakeType("OLD", "ILOG"),
  ];

  // The metadata changes of the update sent to openBIS
  const metadataActions = (type: ObjectTypeDefinition) => {
    const [update] = convertObjectTypeDefinitionToUpdateOperations(type, types);
    return JSON.stringify(update.getMetaData().getActions());
  };

  test("sets an ancestor on a type that has none", () => {
    expect(metadataActions(definition("LASER", "INSTRUMENT"))).toContain('"baseType":"INSTRUMENT"');
  });

  test("never changes or removes a saved ancestor", () => {
    expect(metadataActions(definition("LENS", "LASER"))).not.toContain("baseType");
    expect(metadataActions(definition("LENS", ""))).not.toContain("baseType");
  });

  test("replaces an ancestor that doesn't exist", () => {
    expect(metadataActions(definition("OLD", "INSTRUMENT"))).toContain('"baseType":"INSTRUMENT"');
  });
});
