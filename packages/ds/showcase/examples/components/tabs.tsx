import {
  BookIcon,
  ListChecksIcon,
  StarIcon,
} from "../../../src/icons/index.js";
import { Tab, TabList, TabPanel, Tabs } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Course page",
    render: () => (
      <Tabs defaultSelectedKey="syllabus">
        <TabList aria-label="Course sections">
          <Tab id="overview" icon={<BookIcon />}>
            Overview
          </Tab>
          <Tab id="syllabus" icon={<ListChecksIcon />}>
            Syllabus
          </Tab>
          <Tab id="reviews" icon={<StarIcon />} data-ds-state="hovered">
            Reviews
          </Tab>
          <Tab id="faq" isDisabled>
            FAQ
          </Tab>
        </TabList>
        <TabPanel id="overview">
          Learn to clean, analyse and visualise data with Python.
        </TabPanel>
        <TabPanel id="syllabus">
          Six modules, about 4 hours each, from data types to dashboards.
        </TabPanel>
        <TabPanel id="reviews">4.8 stars from 12,400 learners.</TabPanel>
        <TabPanel id="faq">
          Questions about deadlines and certificates.
        </TabPanel>
      </Tabs>
    ),
  },
  {
    name: "States",
    render: () => (
      <Tabs defaultSelectedKey="month">
        <TabList aria-label="Time range">
          <Tab id="week">This week</Tab>
          <Tab id="month">This month</Tab>
          <Tab id="year" data-ds-state="hovered">
            This year
          </Tab>
          <Tab id="all" data-ds-state="focusVisible">
            All time
          </Tab>
        </TabList>
        <TabPanel id="week">3 hours learned</TabPanel>
        <TabPanel id="month">14 hours learned</TabPanel>
        <TabPanel id="year">96 hours learned</TabPanel>
        <TabPanel id="all">212 hours learned</TabPanel>
      </Tabs>
    ),
  },
] satisfies Example[];
