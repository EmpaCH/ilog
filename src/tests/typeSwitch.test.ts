import { describe, expect, test } from "vitest";
import { keepPropertyValues } from "../apis/shared/common";
import { objectCreatorReducer } from "../components/object/ObjectActions";
import { logbookEntryReducer } from "../components/logbook/LogbookEntryActions";
import { createEmptyObjectDefinition } from "../apis/object/helpersObjectAPI";
import { createEmptyLogbookEntryDefinition } from "../apis/logbook/helpersLogbookEntryAPI";
import { componentCategory, instrumentCategory } from "../apis/shared/category";

describe("keepPropertyValues", () => {
  test("keeps the values of the type's properties and drops the others", () => {
    expect(
      keepPropertyValues({ NAME: "Laser", RESPONSIBLE: "jdoe" }, ["NAME", "LOCATION"]),
    ).toEqual({ NAME: "Laser", LOCATION: undefined });
  });
});

describe("switching type in the object creator", () => {
  // An instrument being created, with a value for a property only instrument types have
  const instrumentState = () => ({
    ...createEmptyObjectDefinition(),
    category: instrumentCategory,
    type: "LASER",
    propertiesSchema: { General: [] },
    propertyValues: { NAME: "Laser", RESPONSIBLE: "jdoe" },
  });

  test("switching category clears the type and its schema", () => {
    const state = objectCreatorReducer(instrumentState(), { type: "SET_CATEGORY", payload: componentCategory });
    expect(state.category).toBe(componentCategory);
    expect(state.type).toBe("");
    expect(state.propertiesSchema).toEqual({});
  });

  test("selecting the same category again keeps the type", () => {
    const state = objectCreatorReducer(instrumentState(), { type: "SET_CATEGORY", payload: instrumentCategory });
    expect(state.type).toBe("LASER");
  });

  test("the new type's properties keep their values, the others are dropped", () => {
    let state = objectCreatorReducer(instrumentState(), { type: "SET_CATEGORY", payload: componentCategory });
    state = objectCreatorReducer(state, { type: "SET_TYPE", payload: "LENS" });
    state = objectCreatorReducer(state, { type: "KEEP_PROPERTY_VALUES", payload: ["NAME", "FOCAL_LENGTH"] });
    expect(state.propertyValues).toEqual({ NAME: "Laser", FOCAL_LENGTH: undefined });
  });
});

describe("switching type in the logbook entry creator", () => {
  test("the new type's properties keep their values, the others are dropped", () => {
    const state = logbookEntryReducer(
      { ...createEmptyLogbookEntryDefinition(), type: "BAKEOUT", propertyValues: { NOTES: "ok", TEMPERATURE: 150 } },
      { type: "KEEP_PROPERTY_VALUES", payload: ["NOTES"] },
    );
    expect(state.propertyValues).toEqual({ NOTES: "ok" });
  });
});
