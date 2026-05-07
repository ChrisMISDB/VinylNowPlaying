const versionEl = document.querySelector("#settingsVersion");
const statusEl = document.querySelector("#settingsStatus");
const scanIntervalEl = document.querySelector("#scanInterval");
const primarySampleEl = document.querySelector("#primarySample");
const fallbackSampleEl = document.querySelector("#fallbackSample");
const silenceHoldEl = document.querySelector("#silenceHold");
const saveScanSettingsEl = document.querySelector("#saveScanSettings");
const meterModeButtons = document.querySelectorAll("[data-meter-mode]");
let timingDirty = false;

async function refreshSettings() {
  const response = await fetch("/api/state", { cache: "no-store" });
  const state = await response.json();
  if (versionEl) versionEl.textContent = `v${state.config?.appVersion || "-"}`;
  if (!timingDirty) {
    scanIntervalEl.value = state.config?.intervalSeconds || "";
    primarySampleEl.value = state.config?.primarySampleSeconds || "";
    fallbackSampleEl.value = state.config?.fallbackSampleSeconds || "";
    silenceHoldEl.value = state.config?.silenceHoldSeconds || "";
  }
  meterModeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.meterMode === (state.config?.meterDisplayMode || "vu"));
  });
  return state;
}

async function saveSettings(payload, message = "Settings saved.") {
  statusEl.textContent = "Saving...";
  statusEl.classList.add("loading");
  statusEl.classList.remove("error");
  try {
    const response = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    await refreshSettings();
    statusEl.textContent = message;
  } catch (error) {
    statusEl.textContent = `Save failed: ${error.message || error}`;
    statusEl.classList.add("error");
  } finally {
    statusEl.classList.remove("loading");
  }
}

[scanIntervalEl, primarySampleEl, fallbackSampleEl, silenceHoldEl].forEach((field) => {
  field.addEventListener("input", () => {
    timingDirty = true;
  });
});

saveScanSettingsEl.addEventListener("click", () => {
  timingDirty = false;
  saveSettings({
    intervalSeconds: Number(scanIntervalEl.value || 60),
    primarySampleSeconds: Number(primarySampleEl.value || 15),
    fallbackSampleSeconds: Number(fallbackSampleEl.value || 30),
    silenceHoldSeconds: Number(silenceHoldEl.value || 8),
  }, "Timing saved.");
});

meterModeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    saveSettings({ meterDisplayMode: button.dataset.meterMode }, "Visualizer saved.");
  });
});

refreshSettings();
