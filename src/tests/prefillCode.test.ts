import { describe, expect, test } from "vitest";
import { defaultCodePrefix, prefillCodeForAncestor } from "../apis/type/commonType";

describe("prefillCodeForAncestor", () => {
  test("prefills an empty code with the ancestor", () => {
    expect(prefillCodeForAncestor("", "", "LASER")).toBe("LASER.");
  });

  test("replaces the previous ancestor and keeps what was typed after it", () => {
    expect(prefillCodeForAncestor("LASER.FIBER", "LASER", "LENS")).toBe("LENS.FIBER");
  });

  test("recognises the previous ancestor whatever the case typed", () => {
    expect(prefillCodeForAncestor("laser.fiber", "LASER", "LENS")).toBe("LENS.fiber");
  });

  test("removes the prefix when the ancestor is cleared", () => {
    expect(prefillCodeForAncestor("LASER.FIBER", "LASER", "")).toBe("FIBER");
  });

  test("leaves a code the user wrote without the prefix alone", () => {
    expect(prefillCodeForAncestor("FIBER", "LASER", "LENS")).toBe("FIBER");
    expect(prefillCodeForAncestor("FIBER", "", "LASER")).toBe("FIBER");
  });

  test("selecting the same ancestor again changes nothing", () => {
    expect(prefillCodeForAncestor("LASER.FIBER", "LASER", "LASER")).toBe("LASER.FIBER");
  });
});

describe("defaultCodePrefix", () => {
  test("uses the first 4 characters of a code without dots", () => {
    expect(defaultCodePrefix("LASER")).toBe("LASE");
  });

  test("uses the part after the last dot", () => {
    expect(defaultCodePrefix("LASER.FIBER")).toBe("FIBE");
    expect(defaultCodePrefix("INSTRUMENT.LASER.FIBER")).toBe("FIBE");
  });

  test("uses the last non-empty part when the code ends with a dot", () => {
    expect(defaultCodePrefix("LASER.")).toBe("LASE");
  });
});
