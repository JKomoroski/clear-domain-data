# Clear Domain Data

A cross-browser WebExtension that clears cookies and site data for a configurable list of domains with a single keypress.

## Features

- **Keyboard shortcut** — Press **F9** (customizable) to clear all configured domains at once
- **Per-domain clearing** — Clear cookies and site data for a single domain from the settings page
- **Comprehensive cleanup** — Removes cookies, localStorage, indexedDB, service workers, and cache
- **Cross-browser support** — Works in Firefox, Chrome, and Edge, and the Chromium build should also work in Brave, Vivaldi, and Opera
- **Cookie-aware host matching** — Matching cookies are cleared across subdomains, and site-data cleanup covers the entered domains plus any hosts discovered from matching cookies
- **Export/Import** — Back up and restore your domain list as JSON
- **Dark mode** — Automatically follows your system theme
- **Toolbar button** — Click the extension icon to open settings

## Installation

### From Firefox Add-ons (AMO)

Install from the [Firefox Add-ons page](https://addons.mozilla.org/en-US/firefox/addon/clear-domain-data/).

### From Source

#### Firefox

1. Clone this repository
2. Open `about:debugging#/runtime/this-firefox` in Firefox
3. Click **Load Temporary Add-on**
4. Select `manifest.json` from this directory

#### Chrome / Edge / Chromium browsers

1. Clone this repository
2. Open your browser's extensions page:
   - Chrome / Brave / Vivaldi: `chrome://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select this repository directory

## Usage

1. Click the extension icon (or go to extension settings) to open the configuration page
2. Add domains you want to clear (e.g., `example.com`)
3. Press **F9** to clear cookies and site data for all listed domains
4. Or use the **Clear** button next to individual domains

Matching cookies are cleared across subdomains automatically. Non-cookie site data is cleared for the entered domains and any hosts discovered from matching cookies.

### Changing the Keyboard Shortcut

- **Firefox:** `about:addons` → ⚙ (gear icon) → **Manage Extension Shortcuts**
- **Chrome / Brave / Vivaldi:** `chrome://extensions/shortcuts`
- **Edge:** `edge://extensions/shortcuts`

## Permissions

| Permission | Why it's needed |
|---|---|
| `cookies` | Read and remove cookies for configured domains |
| `browsingData` | Clear localStorage, indexedDB, service workers, and cache |
| `storage` | Save your domain list across browser sessions |
| `notifications` | Show confirmation when data is cleared |
| `host_permissions: <all_urls>` | Access cookies for any domain the user configures (domains are chosen at runtime, not known at install time) |

**This extension does not transmit any data externally.** All operations are local cookie and storage deletion.

## Development

### Linting

```bash
npx web-ext lint --self-hosted
```

### Building

#### Firefox package

```bash
npx web-ext build
```

#### Chromium package

```bash
node scripts/build-chromium-package.js
```

Both commands produce `.zip` artifacts in `web-ext-artifacts/`.

### CI/CD

- **Pull requests** are linted automatically via GitHub Actions (`web-ext lint`) and validate Chromium packaging.
- **Releases** are created via the [Release workflow](../../actions/workflows/release.yml) (manual dispatch). It lints, bumps the version in `manifest.json`, builds Firefox and Chromium zip artifacts, tags the commit, and creates a GitHub Release with both packages.

### Publishing to Firefox Add-ons (AMO)

1. Download the `.zip` from the [latest GitHub Release](../../releases/latest)
2. Go to the [AMO Developer Hub](https://addons.mozilla.org/developers/)
3. Select **Clear Domain Data** → **Upload New Version**
4. Upload the `.zip`, fill in release notes, and submit for review

> To automate AMO submission, you can use `web-ext sign` with API credentials.
> See the [web-ext docs](https://extensionworkshop.com/documentation/develop/web-ext-command-reference/#web-ext-sign) for details.

### Publishing to Chromium stores

1. Build the Chromium package with `node scripts/build-chromium-package.js`
2. Upload the generated `.zip` to the Chrome Web Store and/or Edge Add-ons
3. Reuse the same package for compatible Chromium browsers when sideloading is acceptable

## License

[MIT](LICENSE)
