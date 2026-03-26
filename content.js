(function () {
  const BANNER_ID = "fragrantica-note-warning-banner";
  const STORAGE_KEY = "keywordsText";
  const DEFAULT_KEYWORDS = "vanilla";

  function isPerfumePath() {
    const p = window.location.pathname;
    return /\/perfume\//i.test(p);
  }

  function parseKeywords(text) {
    if (!text || typeof text !== "string") return [DEFAULT_KEYWORDS];
    const parts = text
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [DEFAULT_KEYWORDS];
  }

  function slugToReadable(slug) {
    try {
      const base = slug.replace(/\.html?$/i, "").replace(/-\d+$/i, "");
      return decodeURIComponent(base.replace(/-/g, " "));
    } catch {
      return slug.replace(/\.html?$/i, "").replace(/-/g, " ");
    }
  }

  /** @returns {Set<string>} */
  function collectNoteStrings() {
    const out = new Set();
    document.querySelectorAll('a[href*="/notes/"]').forEach((a) => {
      const href = a.getAttribute("href") || "";
      const path = href.replace(/^https?:\/\/[^/]+/i, "");
      if (!/\/notes\/.+/i.test(path)) return;

      const label = (a.textContent || "").trim();
      if (label) out.add(label);

      const m = path.match(/\/notes\/([^/?#]+)/i);
      if (m) out.add(slugToReadable(m[1]));
    });
    return out;
  }

  function findMatches(noteStrings, keywords) {
    const hits = [];
    const pairs = keywords.map((k) => [k, k.toLowerCase()]);

    for (const note of noteStrings) {
      const ln = note.toLowerCase();
      for (const [orig, kw] of pairs) {
        if (!kw) continue;
        if (ln.includes(kw)) {
          hits.push({ note, keyword: orig });
          break;
        }
      }
    }
    return hits;
  }

  function removeBanner() {
    document.getElementById(BANNER_ID)?.remove();
  }

  function showBanner(matches) {
    removeBanner();
    const el = document.createElement("div");
    el.id = BANNER_ID;
    el.setAttribute("role", "alert");

    const uniq = [];
    const seen = new Set();
    for (const m of matches) {
      const key = `${m.note}|${m.keyword}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniq.push(m);
    }

    const list = uniq
      .map((m) => `<li><strong>${escapeHtml(m.note)}</strong> (matches “${escapeHtml(m.keyword)}”)</li>`)
      .join("");

    el.innerHTML = `
      <div class="fnw-inner">
        <div class="fnw-title">Note warning</div>
        <p class="fnw-msg">This perfume lists one or more notes you asked to be warned about:</p>
        <ul class="fnw-list">${list}</ul>
        <p class="fnw-hint">Change keywords in the extension options (right-click the extension icon → Options).</p>
        <button type="button" class="fnw-dismiss" aria-label="Dismiss warning for this page">Dismiss</button>
      </div>
    `;

    el.querySelector(".fnw-dismiss")?.addEventListener("click", () => {
      sessionStorage.setItem("fnw-dismissed", "1");
      removeBanner();
    });

    if (document.body) document.body.prepend(el);
    else document.documentElement.appendChild(el);
  }

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function runCheck() {
    if (!isPerfumePath() || !document.body) return;
    if (sessionStorage.getItem("fnw-dismissed") === "1") return;

    chrome.storage.sync.get([STORAGE_KEY], (sync) => {
      const keywords = parseKeywords(sync[STORAGE_KEY]);
      const notes = collectNoteStrings();
      const matches = findMatches(notes, keywords);
      if (matches.length) showBanner(matches);
      else removeBanner();
    });
  }

  let scheduled = null;
  function scheduleRun() {
    if (scheduled) cancelAnimationFrame(scheduled);
    scheduled = requestAnimationFrame(() => {
      scheduled = null;
      runCheck();
    });
  }

  const obs = new MutationObserver(() => scheduleRun());
  obs.observe(document.documentElement, { childList: true, subtree: true });

  runCheck();
})();
