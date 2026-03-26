const STORAGE_KEY = "keywordsText";
const DEFAULT_KEYWORDS = "vanilla";

const form = document.getElementById("form");
const keywordsEl = document.getElementById("keywords");
const statusEl = document.getElementById("status");

function showStatus(msg) {
  statusEl.textContent = msg;
  setTimeout(() => {
    statusEl.textContent = "";
  }, 3200);
}

chrome.storage.sync.get([STORAGE_KEY], (data) => {
  const v = data[STORAGE_KEY];
  keywordsEl.value = typeof v === "string" && v.trim() ? v : DEFAULT_KEYWORDS;
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = keywordsEl.value.trim() || DEFAULT_KEYWORDS;
  chrome.storage.sync.set({ [STORAGE_KEY]: text }, () => {
    showStatus("Saved. Reload any open Fragrantica perfume tabs to apply.");
  });
});
