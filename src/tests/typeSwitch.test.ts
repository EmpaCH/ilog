import { describe, expect, test } from "vitest";
import { collectionAfterTypeChange, keepPropertyValues } from "../apis/shared/common";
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
    collectionIdentifier: "/LAB/EQUIPMENT/INSTRUMENTS",
  });

  test("switching category clears the type, its schema and the collection", () => {
    const state = objectCreatorReducer(instrumentState(), { type: "SET_CATEGORY", payload: componentCategory });
    expect(state.category).toBe(componentCategory);
    expect(state.type).toBe("");
    expect(state.propertiesSchema).toEqual({});
    expect(state.collectionIdentifier).toBe("");
  });

  test("selecting the same category again keeps the type and the collection", () => {
    const state = objectCreatorReducer(instrumentState(), { type: "SET_CATEGORY", payload: instrumentCategory });
    expect(state.type).toBe("LASER");
    expect(state.collectionIdentifier).toBe("/LAB/EQUIPMENT/INSTRUMENTS");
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

describe("collectionAfterTypeChange", () => {
  test("preselects the new type's default collection", () => {
    expect(collectionAfterTypeChange("", undefined, "/LAB/P/C")).toBe("/LAB/P/C");
    expect(collectionAfterTypeChange("/LAB/P/OWN", "/LAB/P/A", "/LAB/P/B")).toBe("/LAB/P/B");
  });

  test("clears a collection the previous type filled in", () => {
    expect(collectionAfterTypeChange("/LAB/P/A", "/LAB/P/A", undefined)).toBe("");
  });

  test("keeps a collection the user chose when the new type has no default", () => {
    expect(collectionAfterTypeChange("/LAB/P/OWN", "/LAB/P/A", undefined)).toBe("/LAB/P/OWN");
    expect(collectionAfterTypeChange("/LAB/P/OWN", undefined, undefined)).toBe("/LAB/P/OWN");
  });
});
