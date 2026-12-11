import { describe, expect, it } from "vitest";
import * as generated from "../../generated/rich-text";
import * as shellApi from "./server";

describe("the shell's server API", () => {
  it("hands module and domain code the sanitiser every stored rich-text value passes through", () => {
    expect(shellApi.sanitizeStoredRichText).toBe(generated.sanitizeStoredRichText);
  });
});
