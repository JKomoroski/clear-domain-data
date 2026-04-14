const extensionApi = globalThis.browser ?? globalThis.chrome;
const usesHostnameRemoval = typeof globalThis.browser !== "undefined";
const NOTIFICATION_ICON = "icons/icon-48.png";

function normalizeDomain(domain) {
  return typeof domain === "string" ? domain.trim().toLowerCase() : "";
}

function normalizeDomains(domains) {
  return [...new Set((domains || []).map(normalizeDomain).filter(Boolean))];
}

function normalizeCookieHostname(domain) {
  return normalizeDomain(domain).replace(/^\./, "");
}

function addOriginVariants(hostname, originSet) {
  if (!hostname) {
    return;
  }
  originSet.add(`http://${hostname}`);
  originSet.add(`https://${hostname}`);
}

function buildNotificationOptions(message) {
  return {
    type: "basic",
    iconUrl: extensionApi.runtime.getURL(NOTIFICATION_ICON),
    title: "Clear Domain Data",
    message
  };
}

async function getDomains() {
  const result = await extensionApi.storage.local.get("domains");
  return result.domains || [];
}

async function collectClearTargets(domains) {
  const cookieHostnames = new Set(domains);
  const origins = new Set();
  const seenCookies = new Set();
  let cookieCount = 0;
  let errorCount = 0;

  for (const domain of domains) {
    addOriginVariants(domain, origins);
  }

  for (const domain of domains) {
    const cookies = await extensionApi.cookies.getAll({ domain });
    for (const cookie of cookies) {
      const cookieKey = [
        cookie.storeId || "",
        cookie.domain,
        cookie.path,
        cookie.name,
        cookie.firstPartyDomain || "",
        cookie.partitionKey ? JSON.stringify(cookie.partitionKey) : ""
      ].join("\u0000");

      if (seenCookies.has(cookieKey)) {
        continue;
      }
      seenCookies.add(cookieKey);

      const hostname = normalizeCookieHostname(cookie.domain);
      cookieHostnames.add(hostname);
      addOriginVariants(hostname, origins);

      const url = `${cookie.secure ? "https://" : "http://"}${hostname}${cookie.path}`;
      const removeDetails = {
        url,
        name: cookie.name
      };

      if (cookie.storeId) {
        removeDetails.storeId = cookie.storeId;
      }
      if (cookie.firstPartyDomain) {
        removeDetails.firstPartyDomain = cookie.firstPartyDomain;
      }
      if (cookie.partitionKey) {
        removeDetails.partitionKey = cookie.partitionKey;
      }

      try {
        await extensionApi.cookies.remove(removeDetails);
        cookieCount++;
      } catch (e) {
        errorCount++;
        console.error(`Failed to remove cookie ${cookie.name} from ${url}:`, e);
      }
    }
  }

  return {
    cookieCount,
    errorCount,
    cookieHostnames: [...cookieHostnames],
    origins: [...origins]
  };
}

async function clearDomains(rawDomains) {
  const domains = normalizeDomains(rawDomains);
  if (domains.length === 0) {
    return { cookieCount: 0, errorCount: 0, domainCount: 0 };
  }

  const clearTargets = await collectClearTargets(domains);
  let errorCount = clearTargets.errorCount;

  try {
    await extensionApi.browsingData.remove(
      usesHostnameRemoval
        ? { hostnames: clearTargets.cookieHostnames }
        : { origins: clearTargets.origins },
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

  return {
    cookieCount: clearTargets.cookieCount,
    errorCount,
    domainCount: domains.length
  };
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
    await extensionApi.notifications.create(
      "clear-result",
      buildNotificationOptions("No domains configured — open extension settings to add domains.")
    );
    return;
  }

  const result = await clearDomains(domains);
  await extensionApi.notifications.create("clear-result", buildNotificationOptions(buildNotificationMessage(result)));
}

// Listen for the F9 keyboard command
extensionApi.commands.onCommand.addListener((command) => {
  if (command === "clear-cookies") {
    clearAllDomains().catch((error) => {
      console.error("Failed to clear configured domains:", error);
    });
  }
});

// Toolbar icon click opens the options page
extensionApi.action.onClicked.addListener(() => {
  extensionApi.runtime.openOptionsPage();
});

// Handle messages from options page (per-domain clear)
extensionApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.action === "clear-domains") {
    clearDomains(message.domains || [])
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => {
        console.error("Failed to clear requested domains:", error);
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }
  return false;
});
