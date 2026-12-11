import type { Preview } from "@storybook/react-vite";
import "../styles.css";

const preview: Preview = {
  globalTypes: {
    mode: { description: "Colour mode", toolbar: { title: "Mode", items: ["light","dark"], dynamicTitle: true } },
    contrast: { description: "Contrast", toolbar: { title: "Contrast", items: ["standard", "more"], dynamicTitle: true } },
    surface: { description: "Surface", toolbar: { title: "Surface", items: ["default", "inverse", "brand", "sunken"], dynamicTitle: true } },
    motion: { description: "Motion", toolbar: { title: "Motion", items: ["full", "reduce"], dynamicTitle: true } },
    dir: { description: "Direction", toolbar: { title: "Direction", items: ["ltr", "rtl"], dynamicTitle: true } },
  },
  initialGlobals: { mode: "light", contrast: "standard", surface: "default", motion: "full", dir: "ltr" },
  parameters: { a11y: { test: "error" }, layout: "padded", options: { storySort: { order: ["Foundations", "Components", "Compositions", "Templates"] } } },
  decorators: [
    (Story, { globals }) => {
      const root = document.documentElement;
      root.dataset.mode = globals.mode;
      root.dataset.contrast = globals.contrast;
      root.dataset.motion = globals.motion;
      root.dir = globals.dir;
      return (
        <div data-surface={globals.surface} style={{ padding: 24, minHeight: "100%" }}>
          <Story />
        </div>
      );
    },
  ],
};
export default preview;
