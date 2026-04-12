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

Install from the [Firefox Add-ons page](https://addons.mozilla.org/en-US/firefox/addon/clear-domain-data/).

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

## Development

### Linting

```bash
npx web-ext lint --self-hosted
```

### Building

```bash
npx web-ext build
```

This produces a `.zip` in `web-ext-artifacts/`.

### CI/CD

- **Pull requests** are linted automatically via GitHub Actions (`web-ext lint`).
- **Releases** are created via the [Release workflow](../../actions/workflows/release.yml) (manual dispatch). It lints, builds the zip, bumps the version in `manifest.json`, tags the commit, and creates a GitHub Release with the artifact.

### Publishing to AMO

1. Download the `.zip` from the [latest GitHub Release](../../releases/latest)
2. Go to the [AMO Developer Hub](https://addons.mozilla.org/developers/)
3. Select **Clear Domain Data** → **Upload New Version**
4. Upload the `.zip`, fill in release notes, and submit for review

> To automate AMO submission, you can use `web-ext sign` with API credentials.
> See the [web-ext docs](https://extensionworkshop.com/documentation/develop/web-ext-command-reference/#web-ext-sign) for details.

## License

[MIT](LICENSE)
