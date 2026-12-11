# Ledgerly in Figma

Nothing here writes to Figma by itself. Two ways to bring the system in:

## Variables only: native import

In a Figma Design file: open the Variables panel, choose Import, and import each folder under `variables/` as one collection, selecting every file in the folder (one file becomes one mode):

| Folder | Collection | Modes |
| --- | --- | --- |
| `variables/primitives` | Primitives | 1 |
| `variables/scale` | Scale | 1 |
| `variables/color-default` | Color · default | 4 (mode × contrast) |
| `variables/color-inverse` | Color · inverse | 4 (mode × contrast) |
| `variables/color-brand` | Color · brand | 4 (mode × contrast) |
| `variables/color-sunken` | Color · sunken | 4 (mode × contrast) |

Native import needs a paid Figma plan (Professional or above). Colours are sRGB, dimensions px, durations seconds.

## Variables, text styles, effects and components: local plugin

Plugins → Development → Import plugin from manifest → choose `plugin/manifest.json`, then run it in an empty file. It creates (or updates by name) the same variable collections and modes, one text style per type role, one effect style per elevation level and mode, and component sets for avatar, badge, button, link, nav-link, toggle-button whose fills, strokes, padding, corner radius and height are bound to the variables. Fonts must be installed or available in Figma; a missing face falls back to Inter and is reported.
