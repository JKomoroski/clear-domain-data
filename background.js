async function getDomains() {
  const result = await browser.storage.local.get("domains");
  return result.domains || [];
}

async function clearDomains(domains) {
  if (domains.length === 0) {
    return { cookieCount: 0, errorCount: 0, domainCount: 0 };
  }

  let cookieCount = 0;
  let errorCount = 0;

  for (const domain of domains) {
    const cookies = await browser.cookies.getAll({ domain });
    for (const cookie of cookies) {
      const protocol = cookie.secure ? "https://" : "http://";
      const url = protocol + cookie.domain.replace(/^\./, "") + cookie.path;
      try {
        await browser.cookies.remove({
          url,
          name: cookie.name,
          firstPartyDomain: cookie.firstPartyDomain || undefined
        });
        cookieCount++;
      } catch (e) {
        errorCount++;
        console.error(`Failed to remove cookie ${cookie.name} from ${url}:`, e);
      }
    }
  }

  try {
    await browser.browsingData.remove(
      { hostnames: domains },
      {
        cookies: true,
        localStorage: true,
        indexedDB: true,
        serviceWorkers: true,
        cache: true
      }
    );
  } catch (e) {
    errorCount++;
    console.error("browsingData.remove failed:", e);
  }

  return { cookieCount, errorCount, domainCount: domains.length };
}

function buildNotificationMessage({ cookieCount, errorCount, domainCount }) {
  let msg = `Cleared ${cookieCount} cookie(s) + site data from ${domainCount} domain(s).`;
  if (errorCount > 0) {
    msg += ` (${errorCount} error(s) — check browser console)`;
  }
  return msg;
}

async function clearAllDomains() {
  const domains = await getDomains();

  if (domains.length === 0) {
    browser.notifications.create("clear-result", {
      type: "basic",
      title: "Clear Domain Data",
      message: "No domains configured — open extension settings to add domains."
    });
    return;
  }

  const result = await clearDomains(domains);
  browser.notifications.create("clear-result", {
    type: "basic",
    title: "Clear Domain Data",
    message: buildNotificationMessage(result)
  });
}

// Listen for the F9 keyboard command
browser.commands.onCommand.addListener((command) => {
  if (command === "clear-cookies") {
    clearAllDomains();
  }
});

// Toolbar icon click opens the options page
browser.browserAction.onClicked.addListener(() => {
  browser.runtime.openOptionsPage();
});

// Handle messages from options page (per-domain clear)
browser.runtime.onMessage.addListener((message) => {
  if (message.action === "clear-domains") {
    const domains = message.domains || [];
    return clearDomains(domains);
  }
});
