import { describe, expect, test } from "vitest";
import openbis from "@openbis/openbis.esm";
import { countPropertyTypeUsage } from "../apis/type/commonType";

// Minimal stand-in for an openBIS object type with the given property codes assigned
const fakeType = (propertyCodes: string[]) =>
  ({
    getPropertyAssignments: () =>
      propertyCodes.map((code) => ({ getPropertyType: () => ({ getCode: () => code }) })),
  }) as unknown as openbis.SampleType;

describe("countPropertyTypeUsage", () => {
  test("counts the types each property type is assigned to", () => {
    const usage = countPropertyTypeUsage([fakeType(["NAME", "LOCATION"]), fakeType(["NAME"])]);
    expect(usage.get("NAME")).toBe(2);
    expect(usage.get("LOCATION")).toBe(1);
    expect(usage.get("WAVELENGTH")).toBeUndefined();
  });
});
