import { describe, expect, it } from "vitest";
import { listSort, tableSort } from "./list-sort";

const FIELDS = ["title", "dueAt"] as const;

describe("listSort", () => {
  it("maps a table's column and direction to the list's field and direction", () => {
    expect(listSort({ column: "dueAt", direction: "descending" }, FIELDS)).toEqual({
      field: "dueAt",
      dir: "desc",
    });
    expect(listSort({ column: "title", direction: "ascending" }, FIELDS)).toEqual({
      field: "title",
      dir: "asc",
    });
  });

  it("leaves the list's own order when the table sorts by none or by a column the list cannot order by", () => {
    expect(listSort(undefined, FIELDS)).toBeUndefined();
    expect(listSort({ column: "labels", direction: "ascending" }, FIELDS)).toBeUndefined();
  });
});

describe("tableSort", () => {
  it("is listSort's inverse", () => {
    for (const sort of [
      { field: "dueAt", dir: "desc" },
      { field: "title", dir: "asc" },
    ] as const)
      expect(listSort(tableSort(sort), FIELDS)).toEqual(sort);
    expect(tableSort(undefined)).toBeUndefined();
  });
});
