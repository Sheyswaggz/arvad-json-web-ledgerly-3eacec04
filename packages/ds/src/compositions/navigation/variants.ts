// Generated from the recipe and the definition's choices; do not edit.
export const navigationOptions = {
  "container": ["bottom-nav","rail","sidebar","drawer","switcher"],
  "style": ["bar","floating"],
  "labels": ["always","selected"],
  "frame": ["fixed","inline"],
} as const;

export type NavigationContainer = "bottom-nav" | "rail" | "sidebar" | "drawer" | "switcher";
export type NavigationStyle = "bar" | "floating";
export type NavigationLabels = "always" | "selected";
export type NavigationFrame = "fixed" | "inline";

export interface NavigationVariantProps {
  /** bottom-nav: an app-style bar of three to five destinations at the bottom of a phone screen; rail: a narrow column of icons with labels at tablet width; sidebar: a permanent side column with the brand block on wide screens; drawer: the destinations listed inside the header's menu drawer; switcher: the workspace switcher's frame: fills a sidebar's width, shrinks in a header and cuts the name short. Default: bottom-nav. */
  container?: NavigationContainer;
  /** bar: a full-width bar; floating: a floating pill above the page. Default: bar. */
  style?: NavigationStyle;
  /** always: a label under every icon; selected: a label under the current destination only. Default: always. */
  labels?: NavigationLabels;
  /** fixed: pinned to the viewport (the app shell); inline: in the page flow (documentation). Default: fixed. */
  frame?: NavigationFrame;
}

export const navigationDefaults = {"container":"bottom-nav","style":"bar","labels":"always","frame":"fixed"} as const;

/** The root's class and data attributes for these variant props. */
export function navigationAttributes(props: NavigationVariantProps): Record<string, string> {
  return {
    className: "ds-navigation",
    "data-container": props.container ?? navigationDefaults.container,
    "data-style": props.style ?? navigationDefaults.style,
    "data-labels": props.labels ?? navigationDefaults.labels,
    "data-frame": props.frame ?? navigationDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const navigationCopy = {"label":"Main","more":"More","moreTitle":"More destinations","home":"Home","menu":"Menu","appearance":"Appearance","language":"Language","workspace":"Workspace","newWorkspace":"New workspace","loading":"Loading navigation"} as const;

/** Slot class names. */
export const navigationSlots = {"root":"ds-navigation","list":"ds-navigation-list","entry":"ds-navigation-entry","item":"ds-navigation-item","itemIcon":"ds-navigation-item-icon","itemLabel":"ds-navigation-item-label","center":"ds-navigation-center","centerIcon":"ds-navigation-center-icon","inner":"ds-navigation-inner","brand":"ds-navigation-brand","logo":"ds-navigation-logo","logoMark":"ds-navigation-logo-mark","logoShape":"ds-navigation-logo-shape","logoDetail":"ds-navigation-logo-detail","logoName":"ds-navigation-logo-name","links":"ds-navigation-links","link":"ds-navigation-link","group":"ds-navigation-group","groupLabel":"ds-navigation-group-label","separator":"ds-navigation-separator","count":"ds-navigation-count","workspace":"ds-navigation-workspace","workspaceName":"ds-navigation-workspace-name","spacer":"ds-navigation-spacer","placeIcon":"ds-navigation-place-icon","placeLabel":"ds-navigation-place-label","workspacePlace":"ds-navigation-workspace-place","parent":"ds-navigation-parent","toggle":"ds-navigation-toggle","chevron":"ds-navigation-chevron","children":"ds-navigation-children","childList":"ds-navigation-child-list","childEntry":"ds-navigation-child-entry","railChildren":"ds-navigation-rail-children","railChild":"ds-navigation-rail-child"} as const;
