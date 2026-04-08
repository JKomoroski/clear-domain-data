# Clear Domain Data

A Firefox extension that clears cookies and site data for a configurable list of domains with a single keypress.

## Features

- **Keyboard shortcut** — Press **F9** (customizable) to clear all configured domains at once
- **Per-domain clearing** — Clear cookies for a single domain from the settings page
- **Comprehensive cleanup** — Removes cookies, localStorage, indexedDB, service workers, and cache
- **Subdomain matching** — Adding `example.com` also clears `*.example.com`
- **Export/Import** — Back up and restore your domain list as JSON
- **Dark mode** — Automatically follows your system theme
- **Toolbar button** — Click the extension icon to open settings

## Installation

### From Firefox Add-ons (AMO)

*(Coming soon)*

### From Source

1. Clone this repository
2. Open `about:debugging#/runtime/this-firefox` in Firefox
3. Click **Load Temporary Add-on**
4. Select `manifest.json` from this directory

## Usage

1. Click the extension icon (or go to extension settings) to open the configuration page
2. Add domains you want to clear (e.g., `example.com`)
3. Press **F9** to clear cookies and site data for all listed domains
4. Or use the **Clear** button next to individual domains

### Changing the Keyboard Shortcut

Go to `about:addons` → ⚙ (gear icon) → **Manage Extension Shortcuts** to change F9 to any key you prefer.

## Permissions

| Permission | Why it's needed |
|---|---|
| `cookies` | Read and remove cookies for configured domains |
| `browsingData` | Clear localStorage, indexedDB, service workers, and cache |
| `storage` | Save your domain list across browser sessions |
| `notifications` | Show confirmation when data is cleared |
| `<all_urls>` | Access cookies for any domain the user configures (domains are chosen at runtime, not known at install time) |

**This extension does not transmit any data externally.** All operations are local cookie and storage deletion.

## Building

```bash
# Package for AMO submission
zip -r clear-domain-data.zip manifest.json background.js options.html options.js icons/ LICENSE README.md

# Lint with Mozilla's web-ext tool
npx web-ext lint
```

## License

[MIT](LICENSE)
