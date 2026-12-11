import { describe, expect, test } from "vitest";
import { agingOf, balanceOf, dueDateFor, statusOf } from "./status";

const now = new Date("2026-11-30T12:00:00.000Z");
const base = { sent: true, total: 10_000, paid: 0, credited: 0, dueAt: "2026-12-10T23:59:59.000Z" };

describe("statusOf", () => {
  test("a draft owes nothing", () => {
    expect(statusOf({ ...base, sent: false }, now)).toBe("draft");
    expect(balanceOf({ ...base, sent: false })).toBe(0);
  });
  test("sent, then partly paid, then paid", () => {
    expect(statusOf(base, now)).toBe("sent");
    expect(statusOf({ ...base, paid: 4_000 }, now)).toBe("partial");
    expect(statusOf({ ...base, paid: 6_000, credited: 4_000 }, now)).toBe("paid");
  });
  test("past its due day it is overdue, even partly paid; the due day itself is not late", () => {
    expect(statusOf({ ...base, dueAt: "2026-11-29T23:59:59.000Z", paid: 1 }, now)).toBe("overdue");
    expect(statusOf({ ...base, dueAt: "2026-11-30T00:00:00.000Z" }, now)).toBe("sent");
  });
  test("overpaid never owes a negative amount", () => {
    expect(balanceOf({ ...base, paid: 12_000 })).toBe(0);
  });
});

test("ages the balance by days late", () => {
  expect(agingOf({ ...base, dueAt: "2026-10-15T23:59:59.000Z" }, now)).toBe("d31to60");
  expect(agingOf({ ...base, paid: 10_000, dueAt: "2026-01-01T00:00:00.000Z" }, now)).toBe("notDue");
});

test("falls due at the end of the day the terms end", () => {
  expect(dueDateFor("2026-11-30T09:15:00.000Z", 14)).toBe("2026-12-14T23:59:59.000Z");
  expect(dueDateFor("2026-11-30T09:15:00.000Z", 0)).toBe("2026-11-30T23:59:59.000Z");
});
