import { config } from "../../../src/compositions/config.js";
import {
  Container,
  Heading,
  SiteFooter,
  Text,
  siteFooterOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const locales = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
];
const newsletter = {
  kind: "newsletter",
  heading: "Get new courses in your inbox",
  consent: "One email a month. Unsubscribe at any time.",
} as const;

const label = (text: string) => (
  <Text as="p" role="overline" tone="secondary">
    {text}
  </Text>
);

const examples: Example[] = [
  {
    name: "Configured",
    pageLevel: true,
    render: () => <SiteFooter locales={locales} />,
  },
  {
    name: "Variants",
    pageLevel: true,
    render: () => (
      <div>
        {siteFooterOptions.variant.map((variant) => (
          <div key={variant}>
            {label(variant)}
            <SiteFooter
              variant={variant}
              locales={locales}
              site={
                variant === "mega"
                  ? {
                      extras: [
                        newsletter,
                        { kind: "storeBadges", stores: ["app-store", "google-play"] },
                        // Social links point at this system's own profile links, so the example reuses its configured item.
                        ...config.footer.site.extras.filter((x) => x.kind === "social"),
                        { kind: "appearanceSwitcher" },
                      ],
                    }
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Surfaces",
    pageLevel: true,
    render: () => (
      <div>
        {siteFooterOptions.surface.map((surface) => (
          <div key={surface}>
            {label(surface)}
            <SiteFooter variant="columns" surface={surface} />
          </div>
        ))}
      </div>
    ),
  },
];

// Each page-level example renders alone in its own document, so it carries the page's one h1.
const pageHeading = (name: string) => (
  <main>
    <Container width="app" spacing="section">
      <Heading level={1} role="headline.sm">
        {`Site footer: ${name}`}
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
            {pageHeading(ex.name)}
            {ex.render()}
          </>
        ),
      }
    : ex,
) satisfies Example[];
