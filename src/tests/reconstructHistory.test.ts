import { describe, expect, test } from "vitest";
import openbis from "@openbis/openbis.esm";
import { reconstructHistory } from "../apis/object/helpersObjectAPI";

// Minimal stand-in for an openBIS property history entry
const entry = (property: string, value: string, validFrom: number, validTo: number | null = null) =>
  ({
    getPropertyName: () => property,
    getPropertyValue: () => value,
    getValidFrom: () => validFrom,
    getValidTo: () => validTo,
  }) as unknown as openbis.PropertyHistoryEntry;

// The property values of every snapshot, as { time: { property: [values] } }
const values = (history: openbis.PropertyHistoryEntry[]) =>
  Object.fromEntries(
    Object.entries(reconstructHistory(history)).map(([time, entries]) => [
      time,
      entries.reduce((acc: Record<string, string[]>, e) => {
        (acc[e.getPropertyName()] ??= []).push(e.getPropertyValue() as string);
        return acc;
      }, {}),
    ])
  );

describe("reconstructHistory", () => {
  test("a changed value replaces the old one", () => {
    expect(values([entry("NAME", "Old", 1, 2), entry("NAME", "New", 2)])).toEqual({
      1: { NAME: ["Old"] },
      2: { NAME: ["New"] },
    });
  });

  test("a cleared property is gone from the later snapshots", () => {
    expect(values([entry("NAME", "Pump", 1), entry("LOCATION", "INSTR-1", 1, 2)])).toEqual({
      1: { NAME: ["Pump"], LOCATION: ["INSTR-1"] },
      2: { NAME: ["Pump"] },
    });
  });

  test("keeps all values of a multi-value property", () => {
    expect(values([entry("PARTS", "A", 1), entry("PARTS", "B", 1)])).toEqual({
      1: { PARTS: ["A", "B"] },
    });
  });

  test("unchanged properties stay in every snapshot", () => {
    expect(values([entry("NAME", "Pump", 1), entry("NOTE", "x", 2)])).toEqual({
      1: { NAME: ["Pump"] },
      2: { NAME: ["Pump"], NOTE: ["x"] },
    });
  });
});
