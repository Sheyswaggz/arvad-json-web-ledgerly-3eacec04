import { config } from "../../../src/compositions/config.js";
import { DownloadIcon, PlusIcon, PrinterIcon, ShareIcon } from "../../../src/icons/index.js";
import {
  Container,
  Heading,
  Button,
  SiteHeader,
  Surface,
  Text,
  siteHeaderOptions,
  type HeaderActions,
  type SiteHeaderProps,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const current = `/${config.navigation.destinations[0].id}`;
const locales = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
];
const user = { name: "Amara Okafor" };
const destinations = config.navigation.destinations.map((d) => d.id);
const columns = config.footer.site.columns as readonly {
  title: string;
  links: readonly string[];
}[];
const megaGroups =
  columns.length >= 2
    ? columns.slice(0, 5)
    : [
        { title: "Explore", links: Object.keys(config.links).slice(0, 4) },
        { title: "More", links: Object.keys(config.links).slice(4, 8) },
      ];

// Slots for variants the definition did not pick, so the showcase documents every variant.
const EXTRA: Partial<
  Record<(typeof siteHeaderOptions.variant)[number], SiteHeaderProps>
> = {
  stacked: {
    slots: {
      meta: [
        { kind: "text", text: "For individuals" },
        { kind: "localeSwitcher" },
        { kind: "appearanceSwitcher" },
      ],
    },
  },
  mega: {
    slots: {
      primary: [
        { kind: "navLinks", destinations: destinations.slice(0, 2) },
        { kind: "megaMenu", groups: megaGroups },
      ],
    },
  },
  "search-first": {
    slots: {
      primary: [
        {
          kind: "search",
          placeholder: "Search courses and skills",
          mode: "dialog",
        },
      ],
    },
  },
  "app-bar": { title: "Course settings" },
  contextual: {
    selection: {
      count: 3,
      actions: (
        <>
          <Button emphasis="text">Archive</Button>
          <Button>Download</Button>
        </>
      ),
    },
  },
};

// A module's top-bar actions: one primary, the rest secondary.
const pageActions: HeaderActions = {
  primary: { id: "new-job", label: "New job", icon: <PlusIcon />, onAction: () => {} },
  secondary: [
    { id: "export", label: "Export jobs", icon: <DownloadIcon />, onAction: () => {} },
    { id: "share", label: "Share schedule", icon: <ShareIcon />, href: "#share" },
    { id: "print", label: "Print route sheet", icon: <PrinterIcon />, isDisabled: true },
  ],
};

const label = (text: string) => (
  <Text as="p" role="overline" tone="secondary">
    {text}
  </Text>
);

const examples: Example[] = [
  {
    name: "Configured",
    pageLevel: true,
    render: () => (
      <SiteHeader
        currentPath={current}
        locales={locales}
        counts={{ cart: 2, notifications: 4 }}
      />
    ),
  },
  {
    name: "Signed in",
    pageLevel: true,
    render: () => (
      <SiteHeader navigation="header"
        frame="inline"
        currentPath={current}
        user={user}
        locales={locales}
        counts={{ cart: 2, notifications: 4 }}
      />
    ),
  },
  {
    name: "Page actions",
    pageLevel: true,
    render: () => (
      <div>
        {label("standard")}
        <SiteHeader navigation="header" frame="inline" variant="standard" currentPath={current} user={user} actions={pageActions} />
        {label("app-bar, with a page title")}
        <SiteHeader frame="inline" variant="app-bar" title="Jobs" user={user} actions={pageActions} />
        {label("primary only")}
        <SiteHeader frame="inline" variant="app-bar" user={user} actions={{ primary: pageActions.primary }} />
      </div>
    ),
  },
  {
    name: "Variants",
    pageLevel: true,
    render: () => (
      <div>
        {siteHeaderOptions.variant.map((variant) =>
          variant === "immersive" ? (
            <div key={variant}>
              {label(variant)}
              <Surface surface="brand" padding="none">
                <SiteHeader navigation="header"
                  frame="inline"
                  variant={variant}
                  currentPath={current}
                  locales={locales}
                />
                <Surface surface="brand" padding="section">
                  <Text as="p" role="headline.md">
                    Learn without limits
                  </Text>
                </Surface>
              </Surface>
            </div>
          ) : (
            <div key={variant}>
              {label(variant)}
              <SiteHeader navigation="header"
                frame="inline"
                variant={variant}
                currentPath={current}
                locales={locales}
                {...EXTRA[variant]}
              />
            </div>
          ),
        )}
      </div>
    ),
  },
  {
    name: "Surfaces",
    pageLevel: true,
    render: () => (
      <div>
        {siteHeaderOptions.surface.map((surface) => (
          <div key={surface}>
            {label(surface)}
            <SiteHeader navigation="header"
              frame="inline"
              variant="standard"
              surface={surface}
              currentPath={current}
              user={user}
            />
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Scrolled",
    pageLevel: true,
    render: () => (
      <div>
        {(["elevate-on-scroll", "condense"] as const).map((scroll) => (
          <div key={scroll}>
            {label(`${scroll}, scrolled`)}
            <SiteHeader navigation="header"
              frame="inline"
              variant="standard"
              scroll={scroll}
              phase="scrolled"
              currentPath={current}
              user={user}
            />
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Rows under the bar",
    pageLevel: true,
    render: () => (
      <div>
        <SiteHeader navigation="header"
          frame="inline"
          variant="standard"
          currentPath={current}
          slots={{
            below: [
              {
                kind: "announcement",
                text: "New: certificates now show on your profile.",
                dismissible: true,
              },
            ],
          }}
        />
        <SiteHeader navigation="header"
          frame="inline"
          variant="minimal"
          slots={{ below: [{ kind: "progress", steps: 4 }] }}
          step={2}
        />
        <SiteHeader navigation="header"
          frame="inline"
          variant="standard"
          currentPath={current}
          slots={{
            below: [
              {
                kind: "segmented",
                options: [
                  { label: "Courses", value: "courses" },
                  { label: "Programs", value: "programs" },
                  { label: "Degrees", value: "degrees" },
                ],
              },
            ],
          }}
        />
      </div>
    ),
  },
];

// Each page-level example renders alone in its own document, so it carries the page's one h1.
const pageHeading = (name: string) => (
  <main>
    <Container width="app" spacing="section">
      <Heading level={1} role="headline.sm">
        {`Site header: ${name}`}
      </Heading>
    </Container>
  </main>
);

export default examples.map((ex) =>
  ex.pageLevel
    ? {
        ...ex,
        render: () => (
          <>
            {ex.render()}
            {pageHeading(ex.name)}
          </>
        ),
      }
    : ex,
) satisfies Example[];
