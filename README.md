# IconBuddy Figma Plugin

An open-source plugin that lets you **search [IconBuddy](https://iconbuddy.com/) icons inside Figma** and add them as **24×24 components** under a shared **`Icons`** parent (sorted A→Z, kebab-case names from icon titles).

---

## Requirements

- Node.js **20.19+** or **22.12+**
- Figma **Desktop** (Design or FigJam)

---

## Installation & Build

1. Install dependencies:

        npm install

2. _(Optional)_ Refresh the library list from iconbuddy.com:

        npm run sync:collections

3. Build the project:

        npm run build

4. Open a **Design** or **FigJam** file in Figma.

5. From the top menu, go to:

        Plugins → Development → Import plugin from manifest...

6. Navigate to the project folder and select:

        dist/manifest.json

7. Run the plugin from **Plugins → Development → IconBuddy**.

---

## How to Use

1. Open the plugin and search globally across libraries, or open a library and search within it.
2. Click an icon to insert it into the document. The plugin maintains an **`Icons`** **component set** (variant property **`icon`**) so you can pick icons from the properties panel like any Figma variant.
3. Each icon is a **24×24** variant named `icon=<slug>` (e.g. `icon=user-settings-fill`).
4. If a child with the same name already exists, its SVG is updated. Children stay sorted alphabetically.

### Libraries & browsing

- Browse **200+** icon collections from the home screen.
- Star libraries with the **heart** control, or filter with **My favorites**.
- Use **Hide** (eye / eye-off) to remove a library from the main list; turn on **Show hidden** to see them again.

### Offline download

1. Open a library (browse view, no search query).
2. Click **Download** to save the full library to **IndexedDB** in the plugin UI (SVG + metadata).
3. Downloaded libraries show an **Offline** badge in the list.
4. If Algolia or the CDN is unavailable, browse and search fall back to downloaded data for that library—or to all downloaded libraries when searching globally.

---

## Development

```bash
npm run lint
npm run build
```

**Network access** (see [`manifest.json`](manifest.json)): Algolia search API, `iconbuddy.com` collection listing pages (full library catalog), and `files.svgcdn.io` for icon SVGs.

UI icons are local SVGs imported with [vite-plugin-svgr](https://github.com/vitejs/vite-plugin-svgr) (`*.svg?react`).