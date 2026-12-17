import { describe, expect, test } from "vitest";
import { typeCreatorReducer } from "../components/type/TypeActions";
import { EMPTY_TYPE_DEFINITION } from "../apis/shared/common";
import { PropertyType } from "../apis/propertyType/commonPropertyType";
import openbis from "@openbis/openbis.esm";
import {
  PropertyTypesSchema,
  convertPropertyAssignmentsToPropertyTypesSchema,
  groupName,
  isSameGroup,
  mergeGroupsByName,
  switchAncestorProperties,
} from "../apis/type/commonType";

// A property of a schema, with only the fields the reducer looks at
const prop = (code: string) => ({ code, type: "local", dataType: "VARCHAR" }) as unknown as PropertyType;

const rename = (propertyTypes: PropertyTypesSchema, oldGroup: string, newGroup: string) =>
  typeCreatorReducer(
    { schema: { ...EMPTY_TYPE_DEFINITION, propertyTypes } },
    { type: "RENAME_GROUP", payload: { oldGroup, newGroup } }
  ).schema.propertyTypes as PropertyTypesSchema;

describe("renaming a property group", () => {
  test("renames the group in place", () => {
    const renamed = rename({ General: [prop("NAME")], GROUP1: [prop("POWER")] }, "GROUP1", "Optics");
    expect(renamed).toEqual({ General: [prop("NAME")], Optics: [prop("POWER")] });
  });

  test("a group renamed to the name of another keeps its own tab until saving", () => {
    const renamed = rename({ General: [prop("NAME")], GROUP1: [], Optics: [prop("POWER")] }, "GROUP1", "General");
    const keys = Object.keys(renamed);
    expect(keys).toHaveLength(3);
    expect(keys.map(groupName)).toEqual(["General", "General", "Optics"]);
    expect(renamed[keys[1]]).toEqual([]);
  });

  test("renaming it again gives it the new name", () => {
    const duplicate = rename({ General: [prop("NAME")], GROUP1: [] }, "GROUP1", "General");
    const duplicateKey = Object.keys(duplicate)[1];
    expect(Object.keys(rename(duplicate, duplicateKey, "Optics"))).toEqual(["General", "Optics"]);
  });
});

describe("mergeGroupsByName", () => {
  test("merges the groups of the same name when saving, in the place of the first", () => {
    const duplicate = rename(
      { General: [prop("NAME")], Optics: [prop("POWER")], GROUP1: [prop("LOCATION")] },
      "GROUP1",
      "General"
    );
    expect(mergeGroupsByName(duplicate)).toEqual({
      General: [prop("NAME"), prop("LOCATION")],
      Optics: [prop("POWER")],
    });
  });
});

describe("groups whose names differ only in case or spacing", () => {
  test("are the same group", () => {
    expect(isSameGroup("General Info", "general  info ")).toBe(true);
    expect(isSameGroup("General Info", "Specs")).toBe(false);
  });

  test("renaming to such a name keeps a tab of its own until saving, then merges", () => {
    const renamed = rename({ "General Info": [prop("NAME")], GROUP1: [prop("POWER")] }, "GROUP1", "general info");
    expect(Object.keys(renamed)).toHaveLength(2);
    expect(mergeGroupsByName(renamed)).toEqual({ "General Info": [prop("NAME"), prop("POWER")] });
  });

  test("an ancestor's group goes into the type's group of that name", () => {
    expect(
      switchAncestorProperties({ "general info": [prop("POWER")] }, new Set(["POWER"]), undefined, { "General Info": [prop("NAME")] })
    ).toEqual({ "general info": [prop("POWER"), prop("NAME")] });
  });

  test("are loaded from openBIS as one group, named as the first", () => {
    const assignment = (code: string, section: string, ordinal: number) =>
      ({
        getSection: () => section,
        getOrdinal: () => ordinal,
        getPropertyType: () => ({
          getCode: () => code,
          getLabel: () => code,
          getDescription: () => "",
          getDataType: () => "VARCHAR",
          isMultiValue: () => false,
          getMetaData: () => ({}),
        }),
      }) as unknown as openbis.PropertyAssignment;
    const schema = convertPropertyAssignmentsToPropertyTypesSchema([
      assignment("POWER", "general info", 2),
      assignment("NAME", "General Info", 1),
      assignment("FLOW", "Specs", 3),
      assignment("LOCATION", "GENERAL INFO", 4),
    ]);
    expect(Object.keys(schema)).toEqual(["General Info", "Specs"]);
    expect(schema["General Info"].map((property) => property.code)).toEqual(["NAME", "POWER", "LOCATION"]);
  });
});
