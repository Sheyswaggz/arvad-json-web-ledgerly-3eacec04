import { expect, test } from "vitest";
import { nextNumber } from "./numbering";

test("follows the highest number with the prefix, keeping its width", () => {
  expect(nextNumber("INV", ["INV-1042", "INV-0999", "EST-5000"])).toBe("INV-1043");
  expect(nextNumber("EST", ["EST-0031"])).toBe("EST-0032");
});

test("starts at the start number when none is in use, and ignores numbers typed another way", () => {
  expect(nextNumber("INV", [])).toBe("INV-1001");
  expect(nextNumber("CN", ["CN-abc", "INV-2000"], 1)).toBe("CN-1");
});

test("grows past its width rather than wrapping", () => {
  expect(nextNumber("INV", ["INV-9999"])).toBe("INV-10000");
});
