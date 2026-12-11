// Generated from the app definition; regenerate instead of editing.
import { api, defineEntity } from "../../shell/server/api";
import * as schema from "../../server/db/schema";
import * as s from "../schemas/reports";
import { discard } from "../../domains/reports/server/actions";
import { duplicate } from "../../domains/reports/server/actions";
import { exportReport } from "../../domains/reports/server/actions";
import { pause } from "../../domains/reports/server/actions";
import { resume } from "../../domains/reports/server/actions";
import { run } from "../../domains/reports/server/actions";
import { sendNow } from "../../domains/reports/server/actions";

const reportEntity = defineEntity({
  name: "reports.report",
  table: schema.reportsReport,
  owner: "workspace",
  columns: {
    name: "name",
    description: "description",
    source: "source",
    measure: "measure",
    groupBy: "groupBy",
    bucket: "bucket",
    splitBy: "splitBy",
    filters: "filters",
    range: "range",
    rangeOn: "rangeOn",
    chart: "chart",
    sort: "sort",
    pinned: "pinned",
    author: "author",
    result: "result",
  },
  kinds: {
    name: "text",
    description: "text",
    source: "text",
    measure: "text",
    groupBy: "text",
    bucket: "enum",
    splitBy: "text",
    filters: "tags",
    range: "enum",
    rangeOn: "text",
    chart: "enum",
    sort: "enum",
    pinned: "boolean",
    author: "person",
    result: "text",
  },
  defaults: { bucket: "month", range: "all", chart: "bar", sort: "natural", pinned: false },
  search: ["name", "description"],
  persons: ["author"],
  refs: [],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: ["author"],
});
const scheduleEntity = defineEntity({
  name: "reports.schedule",
  table: schema.reportsSchedule,
  owner: "workspace",
  columns: {
    report: "reportId",
    frequency: "frequency",
    weekday: "weekday",
    monthDay: "monthDay",
    hour: "hour",
    recipients: "recipients",
    status: "status",
    lastSentAt: "lastSentAt",
  },
  kinds: {
    report: "ref",
    frequency: "enum",
    weekday: "integer",
    monthDay: "integer",
    hour: "integer",
    recipients: "tags",
    status: "enum",
    lastSentAt: "datetime",
  },
  defaults: { frequency: "weekly", weekday: 1, monthDay: 1, hour: 8, status: "active" },
  search: [],
  persons: [],
  refs: ["report"],
  files: {},
  richText: {},
  sortable: [],
  ranks: {},
  actors: [],
  push: "reports.schedules",
});

export const reportsRouter = {
  reports: {
    create: api.create(
      {
        id: "reports.reports.create",
        rate: "default",
        permission: "reports.write",
        input: s.reportCreate,
        output: s.reportRow,
      },
      reportEntity,
    ),
    discard: api.action(
      {
        id: "reports.reports.discard",
        rate: "default",
        permission: "reports.write",
        input: api.idInput,
        output: api.ok,
      },
      discard,
      reportEntity,
    ),
    duplicate: api.action(
      {
        id: "reports.reports.duplicate",
        rate: "default",
        permission: "reports.write",
        input: api.idInput,
        output: s.reportRow,
      },
      duplicate,
      reportEntity,
    ),
    export: api.action(
      {
        id: "reports.reports.export",
        rate: "default",
        permission: "reports.export",
        input: api.idInput,
        output: s.reportRow,
      },
      exportReport,
      reportEntity,
    ),
    get: api.get(
      {
        id: "reports.reports.get",
        rate: "default",
        permission: "reports.read",
        output: s.reportRow,
      },
      reportEntity,
    ),
    list: api.list(
      {
        id: "reports.reports.list",
        rate: "default",
        permission: "reports.read",
        output: s.reportRow,
      },
      reportEntity,
    ),
    run: api.action(
      {
        id: "reports.reports.run",
        rate: "default",
        reads: true,
        permission: "reports.read",
        input: s.reportUpdate,
        output: s.reportRow,
      },
      run,
      reportEntity,
    ),
    update: api.update(
      {
        id: "reports.reports.update",
        rate: "default",
        permission: "reports.write",
        input: s.reportUpdate,
        output: s.reportRow,
      },
      reportEntity,
    ),
  },
  schedules: {
    create: api.create(
      {
        id: "reports.schedules.create",
        rate: "default",
        permission: "reports.schedule",
        input: s.scheduleCreate,
        output: s.scheduleRow,
      },
      scheduleEntity,
    ),
    list: api.list(
      {
        id: "reports.schedules.list",
        rate: "default",
        permission: "reports.read",
        output: s.scheduleRow,
      },
      scheduleEntity,
    ),
    pause: api.action(
      {
        id: "reports.schedules.pause",
        rate: "default",
        permission: "reports.schedule",
        input: api.idInput,
        output: s.scheduleRow,
      },
      pause,
      scheduleEntity,
    ),
    remove: api.remove(
      { id: "reports.schedules.remove", rate: "default", permission: "reports.schedule" },
      scheduleEntity,
    ),
    resume: api.action(
      {
        id: "reports.schedules.resume",
        rate: "default",
        permission: "reports.schedule",
        input: api.idInput,
        output: s.scheduleRow,
      },
      resume,
      scheduleEntity,
    ),
    send: api.action(
      {
        id: "reports.schedules.send",
        rate: "default",
        permission: "reports.schedule",
        input: api.idInput,
        output: s.scheduleRow,
      },
      sendNow,
      scheduleEntity,
    ),
    update: api.update(
      {
        id: "reports.schedules.update",
        rate: "default",
        permission: "reports.schedule",
        input: s.scheduleUpdate,
        output: s.scheduleRow,
      },
      scheduleEntity,
    ),
  },
  sources: {
    reports: {
      count: api.aggregate(
        {
          id: "reports.reports.count",
          rate: "default",
          permission: "reports.read",
          op: "count",
          trend: { period: "week" },
        },
        reportEntity,
      ),
    },
    schedules: {
      active: api.aggregate(
        {
          id: "reports.schedules.active",
          rate: "default",
          permission: "reports.read",
          op: "count",
          where: { status: "active" },
        },
        scheduleEntity,
      ),
    },
  },
};
