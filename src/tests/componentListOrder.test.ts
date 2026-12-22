import { describe, expect, test } from "vitest";
import openbis from "@openbis/openbis.esm";
import { orderComponentRows } from "../components/object/componentListOrder";

const component = (permId: string, name: string, typeCode = "LENS") =>
  ({
    getPermId: () => ({ getPermId: () => permId }),
    getCode: () => permId.toUpperCase(),
    getProperty: (code: string) => (code === "NAME" ? name : undefined),
    getType: () => ({ getCode: () => typeCode }),
  }) as unknown as openbis.Sample;

const names = (rows: openbis.Sample[]) => rows.map((row) => row.getProperty("NAME"));
const byName = { column: "name", direction: "ascending" } as const;

// c is attached to this instrument (selected), a and d are available, b and e are attached elsewhere
const rows = [
  component("e", "Echo"),
  component("d", "Delta"),
  component("c", "Charlie"),
  component("b", "Bravo"),
  component("a", "Alpha"),
];

describe("orderComponentRows", () => {
  test("when editing: attached to this instrument, then available, then attached elsewhere", () => {
    const ordered = orderComponentRows(rows, byName, new Set(["c"]), new Set(["b", "e"]));
    expect(names(ordered)).toEqual(["Charlie", "Alpha", "Delta", "Bravo", "Echo"]);
  });

  test("when creating: available first, a newly selected one moves to the top", () => {
    expect(names(orderComponentRows(rows, byName, new Set(), new Set(["b", "e"]))))
      .toEqual(["Alpha", "Charlie", "Delta", "Bravo", "Echo"]);
    expect(names(orderComponentRows(rows, byName, new Set(["d"]), new Set(["b", "e"]))))
      .toEqual(["Delta", "Alpha", "Charlie", "Bravo", "Echo"]);
  });

  test("keeps the column order within each group, also descending", () => {
    const ordered = orderComponentRows(
      rows, { column: "name", direction: "descending" }, new Set(["a", "c"]), new Set(["b", "e"]),
    );
    expect(names(ordered)).toEqual(["Charlie", "Alpha", "Delta", "Echo", "Bravo"]);
  });

  test("sorts by type when the type column is chosen", () => {
    const typed = [component("x", "X", "ZOOM"), component("y", "Y", "APERTURE")];
    expect(names(orderComponentRows(typed, { column: "type", direction: "ascending" }, new Set(), new Set())))
      .toEqual(["Y", "X"]);
  });
});
