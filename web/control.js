const statusEl = document.querySelector("#controlStatus");
const versionEl = document.querySelector("#controlVersion");
const titleEl = document.querySelector("#controlTitle");
const artistEl = document.querySelector("#controlArtist");
const scanEl = document.querySelector("#controlScan");
const nextEl = document.querySelector("#controlNext");
const lastEl = document.querySelector("#controlLast");
const levelEl = document.querySelector("#controlLevel");
const lyricsEl = document.querySelector("#controlLyrics");
const lyricOffsetEl = document.querySelector("#controlLyricOffset");
const defaultOffsetEl = document.querySelector("#controlDefaultOffset");
const lyricScrollEl = document.querySelector("#controlLyricScroll");
const lyricButtons = document.querySelectorAll("[data-lyric-offset], [data-lyric-scroll], [data-lyric-reset]");
const defaultButtons = document.querySelectorAll("[data-default-offset]");
const saveCurrentDefaultEl = document.querySelector("#saveCurrentDefault");
const scanIntervalEl = document.querySelector("#scanInterval");
const primarySampleEl = document.querySelector("#primarySample");
const fallbackSampleEl = document.querySelector("#fallbackSample");
const saveScanSettingsEl = document.querySelector("#saveScanSettings");
const meterModeButtons = document.querySelectorAll("[data-meter-mode]");
const manualArtistEl = document.querySelector("#manualArtist");
const manualAlbumEl = document.querySelector("#manualAlbum");
const manualReleasedEl = document.querySelector("#manualReleased");
const manualTracksEl = document.querySelector("#manualTracks");
const manualSelectEl = document.querySelector("#manualSelect");
const manualLookupEl = document.querySelector("#manualLookup");
const manualLookupStatusEl = document.querySelector("#manualLookupStatus");
const manualLoadEl = document.querySelector("#manualLoad");
const manualUseEl = document.querySelector("#manualUse");
const manualPrevEl = document.querySelector("#manualPrev");
const manualNextEl = document.querySelector("#manualNext");
const manualClearEl = document.querySelector("#manualClear");
let latestState = null;
let manualSelectInteracting = false;
let manualFormDirty = false;

function timeAgo(value) {
  if (!value) return "-";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.round(seconds / 60)}m ago`;
}

function timeUntil(value) {
  if (!value) return "-";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  if (seconds <= 0) return "soon";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)}m`;
}

function parseManualTracks() {
  return manualTracksEl.value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((title) => ({
      title,
      artist: manualArtistEl.value.trim(),
      album: manualAlbumEl.value.trim(),
      released: manualReleasedEl.value.trim(),
    }));
}

function syncManualSelectFromTextarea() {
  const selected = manualSelectEl.value;
  manualSelectEl.replaceChildren();
  parseManualTracks().forEach((track, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${index + 1}. ${track.title}`;
    manualSelectEl.append(option);
  });
  if (selected) manualSelectEl.value = selected;
}

function clearManualFields() {
  manualArtistEl.value = "";
  manualAlbumEl.value = "";
  manualReleasedEl.value = "";
  manualTracksEl.value = "";
  manualSelectEl.replaceChildren();
}

function syncManualControls(state) {
  if (manualSelectInteracting) return;
  const queue = state.manualQueue || [];
  if (!queue.length) {
    if (!state.manualMode && !manualFormDirty) {
      clearManualFields();
    } else {
      syncManualSelectFromTextarea();
    }
    return;
  }
  if (!manualTracksEl.value.trim()) {
    manualTracksEl.value = queue.map((track) => track.title).join("\n");
  }
  if (!manualArtistEl.value.trim()) manualArtistEl.value = queue[0]?.artist || "";
  if (!manualAlbumEl.value.trim()) manualAlbumEl.value = queue[0]?.album || "";
  if (!manualReleasedEl.value.trim()) manualReleasedEl.value = queue[0]?.released || "";
  manualSelectEl.replaceChildren();
  queue.forEach((track, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${index + 1}. ${track.title}`;
    manualSelectEl.append(option);
  });
  manualSelectEl.value = String(Math.max(0, state.manualIndex || 0));
}

async function manualControl(payload) {
  const response = await fetch("/api/manual", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  await refreshControl();
  return result;
}

async function refreshControl() {
  const response = await fetch("/api/state", { cache: "no-store" });
  const state = await response.json();
  latestState = state;
  const track = state.current;
  statusEl.textContent = state.message || state.status || "Listening";
  if (versionEl) versionEl.textContent = `v${state.config?.appVersion || "-"}`;
  titleEl.textContent = track?.title || "Listening...";
  artistEl.textContent = track?.artist || "Waiting for recognition.";
  nextEl.textContent = timeUntil(state.nextScanAt);
  lastEl.textContent = state.lastScan ? timeAgo(state.lastScan.finishedAt) : "-";
  levelEl.textContent = state.level?.peakDb ? `${state.level.peakDb.toFixed(1)} dBFS` : "-";
  lyricsEl.textContent = track?.lyrics?.plain ? "Found" : (track?.lyricsPending ? "Looking" : (track?.lyricsUnavailable || "No match"));
  lyricOffsetEl.textContent = `${Number(state.lyricOffsetSeconds || 0).toFixed(1)}s`;
  defaultOffsetEl.textContent = `${Number(state.config?.defaultLyricOffsetSeconds || 0).toFixed(1)}s`;
  lyricScrollEl.textContent = `${state.lyricScroll || 0}`;
  if (scanIntervalEl) scanIntervalEl.value = state.config?.intervalSeconds || "";
  if (primarySampleEl) primarySampleEl.value = state.config?.primarySampleSeconds || "";
  if (fallbackSampleEl) fallbackSampleEl.value = state.config?.fallbackSampleSeconds || "";
  meterModeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.meterMode === (state.config?.meterDisplayMode || "vu"));
  });
  syncManualControls(state);
  return state;
}

async function adjustLyrics(payload) {
  await fetch("/api/lyrics/adjust", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  refreshControl();
}

async function saveSettings(payload) {
  await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  refreshControl();
}

scanEl.addEventListener("click", async () => {
  scanEl.disabled = true;
  statusEl.textContent = "Scan requested";
  await fetch("/api/scan", { method: "POST" });
  setTimeout(() => {
    scanEl.disabled = false;
    refreshControl();
  }, 1200);
});

lyricButtons.forEach((button) => {
  button.addEventListener("click", () => {
    adjustLyrics({
      offsetDelta: Number(button.dataset.lyricOffset || 0),
      scrollDelta: Number(button.dataset.lyricScroll || 0),
      resetScroll: button.dataset.lyricReset === "true",
      resetOffset: button.dataset.lyricReset === "true",
    });
  });
});

defaultButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const currentDefault = Number(latestState?.config?.defaultLyricOffsetSeconds || 0);
    saveSettings({
      defaultLyricOffsetSeconds: currentDefault + Number(button.dataset.defaultOffset || 0),
    });
  });
});

saveCurrentDefaultEl.addEventListener("click", () => {
  saveSettings({
    defaultLyricOffsetSeconds: Number(latestState?.lyricOffsetSeconds || 0),
  });
});

saveScanSettingsEl?.addEventListener("click", () => {
  saveSettings({
    intervalSeconds: Number(scanIntervalEl.value || 60),
    primarySampleSeconds: Number(primarySampleEl.value || 15),
    fallbackSampleSeconds: Number(fallbackSampleEl.value || 30),
  });
});

meterModeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    saveSettings({ meterDisplayMode: button.dataset.meterMode });
  });
});

[manualArtistEl, manualAlbumEl, manualReleasedEl, manualTracksEl].forEach((field) => {
  field.addEventListener("input", () => {
    manualFormDirty = true;
  });
});

manualTracksEl.addEventListener("input", syncManualSelectFromTextarea);

manualSelectEl.addEventListener("focus", () => {
  manualSelectInteracting = true;
});

manualSelectEl.addEventListener("blur", () => {
  setTimeout(() => {
    if (!manualSelectEl.disabled) {
      manualSelectInteracting = false;
      syncManualControls(latestState || {});
    }
  }, 250);
});

manualSelectEl.addEventListener("change", () => {
  const index = Number(manualSelectEl.value || 0);
  if (latestState?.manualQueue?.length) {
    manualSelectInteracting = true;
    manualSelectEl.disabled = true;
    statusEl.textContent = "Changing track";
    manualControl({ action: "select", index }).finally(() => {
      manualSelectEl.disabled = false;
      manualSelectInteracting = false;
      syncManualControls(latestState || {});
    });
  }
});

manualLookupEl?.addEventListener("click", () => {
  const originalText = manualLookupEl.textContent;
  manualLookupEl.disabled = true;
  manualLookupEl.textContent = "Looking...";
  statusEl.textContent = "Looking up album";
  if (manualLookupStatusEl) {
    manualLookupStatusEl.textContent = `Searching MusicBrainz for ${manualArtistEl.value.trim() || "artist"} / ${manualAlbumEl.value.trim() || "album"}...`;
    manualLookupStatusEl.classList.add("loading");
    manualLookupStatusEl.classList.remove("error");
  }
  manualFormDirty = false;
  manualControl({
    action: "lookup",
    artist: manualArtistEl.value,
    album: manualAlbumEl.value,
    index: Number(manualSelectEl.value || 0),
  })
    .then((result) => {
      const queueLength = result.manualQueue?.length || 0;
      if (manualLookupStatusEl) {
        manualLookupStatusEl.classList.remove("loading");
        manualLookupStatusEl.classList.toggle("error", Boolean(result.error));
        manualLookupStatusEl.textContent = result.error
          ? `Album lookup failed: ${result.error}`
          : `Loaded ${queueLength} track${queueLength === 1 ? "" : "s"}.`;
      }
    })
    .catch((error) => {
      if (manualLookupStatusEl) {
        manualLookupStatusEl.classList.remove("loading");
        manualLookupStatusEl.classList.add("error");
        manualLookupStatusEl.textContent = `Album lookup failed: ${error.message || error}`;
      }
    })
    .finally(() => {
      manualLookupEl.disabled = false;
      manualLookupEl.textContent = originalText;
    });
});

manualLoadEl.addEventListener("click", () => {
  manualFormDirty = false;
  manualControl({
    action: "set",
    artist: manualArtistEl.value,
    album: manualAlbumEl.value,
    released: manualReleasedEl.value,
    tracks: parseManualTracks(),
    index: Number(manualSelectEl.value || 0),
  });
});

manualUseEl.addEventListener("click", () => {
  const tracks = parseManualTracks();
  if (tracks.length && !(latestState?.manualQueue || []).length) {
    manualControl({
      action: "set",
      artist: manualArtistEl.value,
      album: manualAlbumEl.value,
      released: manualReleasedEl.value,
      tracks,
      index: Number(manualSelectEl.value || 0),
    });
    return;
  }
  manualControl({ action: "select", index: Number(manualSelectEl.value || 0) });
});

manualPrevEl.addEventListener("click", () => manualControl({ action: "previous" }));
manualNextEl.addEventListener("click", () => manualControl({ action: "next" }));
manualClearEl.addEventListener("click", () => {
  manualClearEl.disabled = true;
  statusEl.textContent = "Clearing override";
  manualSelectInteracting = false;
  manualControl({ action: "clear" })
    .then(() => {
      manualFormDirty = false;
      clearManualFields();
      if (manualLookupStatusEl) {
        manualLookupStatusEl.textContent = "Manual override cleared.";
        manualLookupStatusEl.classList.remove("loading", "error");
      }
    })
    .finally(() => {
      manualClearEl.disabled = false;
    });
});

syncManualSelectFromTextarea();
refreshControl();
setInterval(refreshControl, 2000);
