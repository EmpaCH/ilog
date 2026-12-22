import { describe, expect, test, vi } from "vitest";
import openbis from "@openbis/openbis.esm";
import {
  ensureLocationAssigned,
  getLocationPropertyProblem,
  getLocationTypeCodes,
  isLocationObject,
  updateLocationTypeCodes,
} from "../apis/type/locationTypes";
import { OBJECT_SUBTYPES_KEY } from "../apis/propertyType/commonPropertyType";

// A fake openBIS facade with a LOCATION property type holding the given location type codes,
// or without a LOCATION property type if locationTypes is null
const fakeApi = (locationTypes: string | null) => ({
  getPropertyTypes: vi.fn(async () =>
    locationTypes === null
      ? {}
      : { LOCATION: { getMetaData: () => (locationTypes ? { [OBJECT_SUBTYPES_KEY]: locationTypes } : {}) } }
  ),
  createPropertyTypes: vi.fn(async () => []),
  updatePropertyTypes: vi.fn(async () => undefined),
  updateSampleTypes: vi.fn(async () => undefined),
});

const asApi = (api: ReturnType<typeof fakeApi>) => api as unknown as openbis.OpenBISJavaScriptFacade;

// The metadata actions of the last property type update, as [action, value] pairs
const metadataActions = (api: ReturnType<typeof fakeApi>) => {
  const [[update]] = api.updatePropertyTypes.mock.calls[0] as unknown as openbis.PropertyTypeUpdate[][];
  return update.getMetaData().getActions().map((a: any) => [a.getClass?.() ?? a["@type"], a.getItems()]);
};

describe("getLocationTypeCodes", () => {
  test("reads the codes from the LOCATION property type", async () => {
    expect(await getLocationTypeCodes(asApi(fakeApi("ROOM, BUILDING")))).toEqual(["ROOM", "BUILDING"]);
  });

  test("returns no codes without a LOCATION property type", async () => {
    expect(await getLocationTypeCodes(asApi(fakeApi(null)))).toEqual([]);
  });
});

describe("updateLocationTypeCodes", () => {
  test("adds codes to the list", async () => {
    const api = fakeApi("ROOM");
    await updateLocationTypeCodes(asApi(api), { add: ["BUILDING"] });
    expect(api.createPropertyTypes).not.toHaveBeenCalled();
    expect(JSON.stringify(metadataActions(api))).toContain("BUILDING,ROOM");
  });

  test("creates the LOCATION property type the first time", async () => {
    const api = fakeApi(null);
    await updateLocationTypeCodes(asApi(api), { add: ["ROOM"] });
    const [[creation]] = api.createPropertyTypes.mock.calls[0] as unknown as openbis.PropertyTypeCreation[][];
    expect(creation.getCode()).toBe("LOCATION");
    expect(api.updatePropertyTypes).toHaveBeenCalledTimes(1);
  });

  test("removes the metadata key when the last code is removed", async () => {
    const api = fakeApi("ROOM");
    await updateLocationTypeCodes(asApi(api), { remove: ["ROOM"] });
    expect(JSON.stringify(metadataActions(api))).not.toContain("ROOM");
  });

  test("changes nothing when the list stays the same", async () => {
    const api = fakeApi("ROOM");
    await updateLocationTypeCodes(asApi(api), { add: ["ROOM"], remove: ["BUILDING"] });
    expect(api.updatePropertyTypes).not.toHaveBeenCalled();
    expect(api.createPropertyTypes).not.toHaveBeenCalled();
  });
});

describe("ensureLocationAssigned", () => {
  const fakeType = (propertyCodes: string[]) =>
    ({
      getPermId: () => new openbis.EntityTypePermId("PUMP"),
      getPropertyAssignments: () =>
        propertyCodes.map((code, i) => ({
          getPropertyType: () => ({ getCode: () => code }),
          getOrdinal: () => i + 1,
        })),
    }) as unknown as openbis.SampleType;

  test("assigns LOCATION after the existing properties", async () => {
    const api = fakeApi("");
    await ensureLocationAssigned(asApi(api), fakeType(["NAME", "DESCRIPTION"]));
    const [[update]] = api.updateSampleTypes.mock.calls[0] as unknown as openbis.SampleTypeUpdate[][];
    const [action] = update.getPropertyAssignments().getActions();
    const [creation] = action.getItems() as openbis.PropertyAssignmentCreation[];
    expect((creation.getPropertyTypeId() as openbis.PropertyTypePermId).getPermId()).toBe("LOCATION");
    expect(creation.getOrdinal()).toBe(3);
    expect(creation.getSection()).toBe("General Info");
  });

  test("does nothing when the type already has LOCATION", async () => {
    const api = fakeApi("");
    await ensureLocationAssigned(asApi(api), fakeType(["NAME", "LOCATION"]));
    expect(api.updateSampleTypes).not.toHaveBeenCalled();
  });
});

describe("getLocationPropertyProblem", () => {
  // A fake LOCATION property type of the given data type, limited to an object type or not
  const fakeLocation = (dataType: string, objectType?: string) =>
    ({
      getDataType: () => dataType,
      getSampleType: () => (objectType ? { getCode: () => objectType } : null),
    }) as unknown as openbis.PropertyType;

  test("no problem when LOCATION doesn't exist yet", () => {
    expect(getLocationPropertyProblem(undefined)).toBeNull();
  });

  test("no problem for an Object property accepting any object type", () => {
    expect(getLocationPropertyProblem(fakeLocation("SAMPLE"))).toBeNull();
  });

  test("reports another data type", () => {
    expect(getLocationPropertyProblem(fakeLocation("VARCHAR"))).toContain("VARCHAR");
  });

  test("reports an Object property limited to one object type", () => {
    expect(getLocationPropertyProblem(fakeLocation("SAMPLE", "ROOM"))).toContain("ROOM");
  });
});

describe("isLocationObject", () => {
  const object = (typeCode: string, metadata: Record<string, string> = {}) =>
    ({ getType: () => ({ getCode: () => typeCode, getMetaData: () => metadata }) }) as unknown as openbis.Sample;
  const locationTypes = new Set(["ROOM", "LASER"]);

  test("accepts an object whose type is in the Location types", () => {
    expect(isLocationObject(object("ROOM"), locationTypes)).toBe(true);
  });

  test("rejects an instrument or component even if its type is in the list, as on Lab 205", () => {
    expect(isLocationObject(object("LASER", { category: "INSTRUMENT" }), locationTypes)).toBe(false);
    expect(isLocationObject(object("LASER", { category: "COMPONENT" }), locationTypes)).toBe(false);
  });

  test("rejects other types, and everything while the list is loading", () => {
    expect(isLocationObject(object("SAMPLE"), locationTypes)).toBe(false);
    expect(isLocationObject(object("ROOM"), undefined)).toBe(false);
  });
});
