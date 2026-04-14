const extensionApi = globalThis.browser ?? globalThis.chrome;
const domainInput = document.getElementById("domain-input");
const addBtn = document.getElementById("add-btn");
const domainList = document.getElementById("domain-list");
const emptyMsg = document.getElementById("empty-msg");
const validationMsg = document.getElementById("validation-msg");
const clearAllBtn = document.getElementById("clear-all-btn");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");
const statusMsg = document.getElementById("status-msg");

let domains = [];

// --- Validation ---

function validateDomain(raw) {
  const value = raw.trim().toLowerCase();
  if (!value) return { valid: false, error: "" };
  if (/\s/.test(value)) return { valid: false, error: "No spaces allowed." };
  if (/^https?:\/\//.test(value)) return { valid: false, error: "Enter domain only — no protocol (https://)." };
  if (value.includes("/")) return { valid: false, error: "Enter domain only — no paths." };
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(value)) {
    return { valid: false, error: "Invalid domain format." };
  }
  if (domains.includes(value)) return { valid: false, error: "Domain already in list." };
  return { valid: true, value };
}

// --- Persistence ---

async function saveDomains() {
  await extensionApi.storage.local.set({ domains });
}

async function loadDomains() {
  const result = await extensionApi.storage.local.get("domains");
  domains = result.domains || [];
  render();
}

function unwrapClearResponse(response) {
  if (!response) {
    throw new Error("No response from the extension background process.");
  }
  if (!response.ok) {
    throw new Error(response.error || "Failed to clear domains.");
  }
  return response.result;
}

// --- Status ---

function showStatus(text, type) {
  statusMsg.textContent = text;
  statusMsg.className = "status-msg " + type;
  setTimeout(() => { statusMsg.textContent = ""; statusMsg.className = "status-msg"; }, 4000);
}

// --- Rendering ---

function render() {
  domainList.innerHTML = "";
  emptyMsg.style.display = domains.length === 0 ? "block" : "none";
  clearAllBtn.disabled = domains.length === 0;
  exportBtn.disabled = domains.length === 0;

  for (const domain of domains) {
    const li = document.createElement("li");

    const span = document.createElement("span");
    span.textContent = domain;

    const actions = document.createElement("div");
    actions.className = "domain-actions";

    const clearBtn = document.createElement("button");
    clearBtn.className = "clear-btn";
    clearBtn.textContent = "Clear";
    clearBtn.title = "Clear cookies and site data for " + domain;
    clearBtn.addEventListener("click", () => clearSingleDomain(domain, clearBtn));

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "\u00d7";
    removeBtn.title = "Remove " + domain;
    removeBtn.addEventListener("click", () => removeDomain(domain));

    actions.appendChild(clearBtn);
    actions.appendChild(removeBtn);
    li.appendChild(span);
    li.appendChild(actions);
    domainList.appendChild(li);
  }
}

// --- Actions ---

function addDomain() {
  const result = validateDomain(domainInput.value);
  if (!result.valid) {
    validationMsg.textContent = result.error;
    domainInput.classList.toggle("invalid", result.error !== "");
    return;
  }
  validationMsg.textContent = "";
  domainInput.classList.remove("invalid");
  domains.push(result.value);
  saveDomains();
  render();
  domainInput.value = "";
  domainInput.focus();
}

function removeDomain(domain) {
  domains = domains.filter(d => d !== domain);
  saveDomains();
  render();
}

async function clearSingleDomain(domain, btn) {
  btn.classList.add("clearing");
  btn.textContent = "…";
  try {
    const result = unwrapClearResponse(await extensionApi.runtime.sendMessage({
      action: "clear-domains",
      domains: [domain]
    }));
    btn.classList.remove("clearing");
    btn.classList.add("done");
    btn.textContent = "✓";
    let msg = `Cleared ${result.cookieCount} cookie(s) + site data for ${domain}.`;
    if (result.errorCount > 0) {
      msg += ` (${result.errorCount} error(s))`;
    }
    showStatus(msg, result.errorCount > 0 ? "error" : "success");
    setTimeout(() => { btn.classList.remove("done"); btn.textContent = "Clear"; }, 2000);
  } catch (e) {
    btn.classList.remove("clearing");
    btn.textContent = "Clear";
    showStatus(e.message || ("Failed to clear " + domain), "error");
  }
}

async function clearAllDomainsAction() {
  if (domains.length === 0) return;
  clearAllBtn.disabled = true;
  clearAllBtn.textContent = "Clearing…";
  try {
    const result = unwrapClearResponse(await extensionApi.runtime.sendMessage({
      action: "clear-domains",
      domains: domains
    }));
    let msg = `Cleared ${result.cookieCount} cookie(s) + site data from ${domains.length} domain(s).`;
    if (result.errorCount > 0) {
      msg += ` (${result.errorCount} error(s))`;
    }
    showStatus(msg, result.errorCount > 0 ? "error" : "success");
  } catch (e) {
    showStatus(e.message || "Failed to clear domains.", "error");
  }
  clearAllBtn.textContent = "Clear All";
  clearAllBtn.disabled = false;
}

// --- Export / Import ---

function exportDomains() {
  if (domains.length === 0) return;
  const blob = new Blob([JSON.stringify({ domains }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "clear-domain-data-domains.json";
  a.click();
  URL.revokeObjectURL(url);
  showStatus(`Exported ${domains.length} domain(s).`, "success");
}

function importDomains(file) {
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      const imported = Array.isArray(data.domains) ? data.domains : Array.isArray(data) ? data : [];
      if (imported.length === 0) {
        showStatus("No domains found in file.", "error");
        return;
      }
      let addedCount = 0;
      for (const raw of imported) {
        const val = String(raw).trim().toLowerCase();
        if (val && !domains.includes(val)) {
          domains.push(val);
          addedCount++;
        }
      }
      await saveDomains();
      render();
      showStatus(`Imported ${addedCount} new domain(s) (${imported.length - addedCount} duplicate(s) skipped).`, "success");
    } catch (err) {
      showStatus("Invalid file format — expected JSON.", "error");
    }
  };
  reader.readAsText(file);
}

// --- Hotkey Display ---

async function updateHotkeyDisplay() {
  try {
    const commands = await extensionApi.commands.getAll();
    const clearCmd = commands.find(c => c.name === "clear-cookies");
    if (clearCmd && clearCmd.shortcut) {
      document.getElementById("hotkey-display").textContent = clearCmd.shortcut;
      document.getElementById("hotkey-display-2").textContent = clearCmd.shortcut;
    }
  } catch (e) {
    // Keep default "F9" display
  }
}

// --- Events ---

addBtn.addEventListener("click", addDomain);
clearAllBtn.addEventListener("click", clearAllDomainsAction);
exportBtn.addEventListener("click", exportDomains);
importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", (e) => {
  if (e.target.files[0]) {
    importDomains(e.target.files[0]);
    e.target.value = "";
  }
});

domainInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addDomain();
});

domainInput.addEventListener("input", () => {
  validationMsg.textContent = "";
  domainInput.classList.remove("invalid");
});

loadDomains();
updateHotkeyDisplay();
