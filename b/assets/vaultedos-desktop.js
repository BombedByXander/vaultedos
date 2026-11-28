(() => {
  const menuId = "vaultedos-app-launcher";
  const shelfId = "vaultedos-shelf";
  const wallpaperId = "vaultedos-wallpaper";
  const windowChromeId = "vaultedos-window-chrome";
  const pinnedNames = ["games", "apps", "solar ai", "extensions", "changelog", "members", "leaderboard", "shop", "settings", "profile"];
  const shortcutNames = ["YouTube", "Discord", "ChatGPT", "Spotify", "TikTok"];
  let nav = null;
  let drawer = null;
  let shelf = null;
  let search = null;
  let wallpaper = null;
  let refreshFrame = 0;
  let appRoot = null;
  let windowChrome = null;
  let pageInset = null;
  let windowState = { open: false, minimized: false, maximized: false, name: "" };
  let resizeObserver = null;

  const getAppRoot = () => appRoot || window.__vaultedosAppRoot || document.getElementById("_jig29al")?.shadowRoot || document;
  const normalize = (value) => (value || "").toLowerCase().replace(/\s+/g, " ").trim();
  const labelFor = (button) => button?.getAttribute("aria-label") || button?.title || button?.innerText?.trim() || "Open";
  const originals = () => [...(nav?.querySelectorAll(".vaulted-nav-item > button") || [])];
  const originalForLabel = (name) => originals().find((button) => { const label = normalize(labelFor(button)); const wanted = normalize(name); return label === wanted || label.replace(/[^a-z0-9]/g, "") === wanted.replace(/[^a-z0-9]/g, ""); });

  function currentAppName() {
    const active = originals().find((button) => button.getAttribute("aria-current") === "page");
    if (active) return labelFor(active);
    const activeTab = nav?.querySelector(".vaulted-sidebar-tab.is-active .vaulted-sidebar-tab-title");
    return activeTab?.textContent?.trim() || "App";
  }

  function syncWindowChrome() {
    if (!windowChrome || !pageInset) return;
    const rect = pageInset.getBoundingClientRect();
    windowChrome.style.left = `${rect.left}px`;
    windowChrome.style.top = `${Math.max(48, rect.top - 42)}px`;
    windowChrome.style.width = `${rect.width}px`;
    const title = windowChrome.querySelector("[data-window-title]");
    const iconSlot = windowChrome.querySelector("[data-window-icon]");
    if (title) title.textContent = windowState.name || currentAppName();
    if (iconSlot) {
      const iconLabel = windowState.name || currentAppName();
      const original = originalForLabel(iconLabel);
      const icon = original?.querySelector("svg,img");
      if (icon && iconSlot.dataset.iconLabel !== iconLabel) {
        iconSlot.replaceChildren(icon.cloneNode(true));
        iconSlot.dataset.iconLabel = iconLabel;
      }
    }
  }

  function setWindowVisible() {
    const host = document.getElementById("_jig29al");
    const visible = Boolean(windowState.open && !windowState.minimized);
    host?.classList.toggle("vaultedos-app-open", visible);
    host?.classList.toggle("vaultedos-app-minimized", Boolean(windowState.minimized));
    host?.classList.toggle("vaultedos-app-maximized", Boolean(windowState.maximized));
    if (windowChrome) windowChrome.hidden = !visible;
    requestAnimationFrame(syncWindowChrome);
  }

  function goHome() {
    windowState = { open: false, minimized: false, maximized: false, name: "" };
    setWindowVisible();
    if (typeof window.__vaultedToolbarGoHome === "function") window.__vaultedToolbarGoHome();
    else originalForLabel("Home")?.click();
  }

  function openAppWindow(original) {
    if (!original) return;
    const name = labelFor(original);
    closeDrawer();
    if (normalize(name) === "home") { goHome(); return; }
    windowState = { open: true, minimized: false, maximized: false, name };
    original.click();
    setWindowVisible();
    requestAnimationFrame(() => requestAnimationFrame(() => { build(); syncWindowChrome(); }));
  }

  function createWindowChrome() {
    if (windowChrome) return;
    windowChrome = appRoot.getElementById(windowChromeId);
    if (!windowChrome) {
      windowChrome = document.createElement("header");
      windowChrome.id = windowChromeId;
      windowChrome.setAttribute("aria-label", "Application window controls");
      windowChrome.innerHTML = `
        <span class="vaultedos-window-icon" data-window-icon></span>
        <strong data-window-title></strong>
        <span class="vaultedos-window-spacer"></span>
        <button type="button" data-window-minimize aria-label="Minimize window" title="Minimize">−</button>
        <button type="button" data-window-maximize aria-label="Maximize window" title="Maximize">□</button>
        <button type="button" data-window-close aria-label="Close window" title="Close">×</button>
      `;
      appRoot.append(windowChrome);
      windowChrome.querySelector("[data-window-minimize]").addEventListener("click", () => { windowState.minimized = true; setWindowVisible(); });
      windowChrome.querySelector("[data-window-maximize]").addEventListener("click", () => { windowState.maximized = !windowState.maximized; setWindowVisible(); });
      windowChrome.querySelector("[data-window-close]").addEventListener("click", goHome);
      windowChrome.addEventListener("dblclick", event => {
        if (!event.target.closest("button")) { windowState.maximized = !windowState.maximized; setWindowVisible(); }
      });
      windowChrome.addEventListener("pointerdown", event => {
        if (event.button !== 0 || event.target.closest("button") || windowState.maximized) return;
        pageInset = appRoot.querySelector(".vaulted-page-inset");
        if (!pageInset) return;
        const rect = pageInset.getBoundingClientRect();
        const startX = event.clientX, startY = event.clientY;
        const move = moveEvent => {
          const left = Math.max(4, Math.min(innerWidth - 120, rect.left + moveEvent.clientX - startX));
          const top = Math.max(52, Math.min(innerHeight - 140, rect.top + moveEvent.clientY - startY));
          pageInset.style.left = `${left}px`;
          pageInset.style.top = `${top}px`;
          pageInset.style.transform = "none";
          syncWindowChrome();
        };
        const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up, { once: true });
      });
    }
  }

  function makeProxy(original, className = "vaultedos-app-button") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", labelFor(original));
    button.title = labelFor(original);
    const icon = original.querySelector("svg, img");
    if (icon) button.append(icon.cloneNode(true));
    const label = document.createElement("span");
    label.textContent = labelFor(original);
    button.append(label);
    button.addEventListener("click", () => {
      openAppWindow(original);
      requestAnimationFrame(updateActiveStates);
    });
    return button;
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.hidden = true;
    if (shelf) shelf.querySelector("[data-launcher]")?.setAttribute("aria-expanded", "false");
  }

  function toggleDrawer() {
    if (!drawer || !shelf) return;
    drawer.hidden = !drawer.hidden;
    shelf.querySelector("[data-launcher]")?.setAttribute("aria-expanded", String(!drawer.hidden));
    if (!drawer.hidden) search?.focus({ preventScroll: true });
  }

  function updateActiveStates() {
    if (!nav || !shelf) return;
    shelf.querySelectorAll("[data-original-label]").forEach((proxy) => {
      const original = originalForLabel(proxy.dataset.originalLabel);
      const active = original?.getAttribute("aria-current") === "page";
      proxy.dataset.active = String(Boolean(active));
      if (active) proxy.setAttribute("aria-current", "page");
      else proxy.removeAttribute("aria-current");
    });
  }

  function build() {
    nav = getAppRoot().querySelector(".vaulted-topnav");
    const shell = getAppRoot().querySelector(".vaulted-topnav-shell");
    if (!nav || !shell) return false;
    const host = document.getElementById("_jig29al");
    host?.classList.add("vaultedos-os-mode");
    const homeActive = shell.dataset.home === "true";
    if (homeActive) windowState = { open: false, minimized: false, maximized: false, name: "" };
    else if (!windowState.open && !windowState.minimized) windowState = { open: true, minimized: false, maximized: false, name: currentAppName() };

    wallpaper = getAppRoot().getElementById(wallpaperId);
    if (!wallpaper) {
      wallpaper = document.createElement("div");
      wallpaper.id = wallpaperId;
      wallpaper.setAttribute("aria-hidden", "true");
      getAppRoot().append(wallpaper);
    }

    drawer = getAppRoot().getElementById(menuId);
    if (!drawer) {
      drawer = document.createElement("section");
      drawer.id = menuId;
      drawer.setAttribute("aria-label", "VaultedOS app launcher");
      drawer.setAttribute("aria-modal", "false");
      drawer.hidden = true;
      drawer.innerHTML = `
        <div class="vaultedos-launcher-top">
          <label class="vaultedos-launcher-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
            <input type="search" placeholder="Search apps and features" autocomplete="off" aria-label="Search apps and features" />
            <span class="vaultedos-search-key">⌕</span>
          </label>
        </div>
        <div class="vaultedos-resume" data-resume>
          <strong>Continue where you left off</strong>
          <div class="vaultedos-resume-tabs"></div>
        </div>
        <section class="vaultedos-launcher-section" data-quick-section>
          <h2>Quick links</h2><div class="vaultedos-quick-grid"></div>
        </section>
        <section class="vaultedos-launcher-section">
          <h2>Vaulted features</h2><div class="vaultedos-app-grid"></div>
        </section>
      `;
      getAppRoot().append(drawer);
      search = drawer.querySelector("input");
      search.addEventListener("input", filterLauncher);
      search.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        const firstMatch = [...drawer.querySelectorAll(".vaultedos-quick-button, .vaultedos-app-button")]
          .find((item) => !item.hidden);
        if (!firstMatch) return;
        event.preventDefault();
        event.stopPropagation();
        firstMatch.click();
      });
    }

    shelf = getAppRoot().getElementById(shelfId);
    if (!shelf) {
      shelf = document.createElement("nav");
      shelf.id = shelfId;
      shelf.setAttribute("aria-label", "VaultedOS taskbar");
      shelf.innerHTML = `
        <div class="vaultedos-shelf-start">
          <button type="button" data-launcher aria-label="Open app launcher" aria-expanded="false" title="Launcher">
            <svg viewBox="0 0 20 20" aria-hidden="true"><circle class="ring" cx="10" cy="10" r="9.1"/><circle class="dot" cx="10" cy="10" r="6.2"/></svg><span>Launcher</span>
          </button>
        </div>
        <div class="vaultedos-shelf-center" aria-label="Shelf apps">
          <div class="vaultedos-pinned" aria-label="Pinned features"></div>
          <div class="vaultedos-running" aria-label="Open tabs"></div>
        </div>
        <div class="vaultedos-tray" aria-label="System status">
          <span class="vaultedos-tote" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="vaultedos-phone" aria-hidden="true">
            <svg viewBox="0 0 13 20"><rect x="1" y="1" width="11" height="18" rx="2.4"/><path d="M1 5.3h11M1 14.7h11"/></svg>
          </span>
          <div class="vaultedos-pills">
            <time class="vaultedos-date"></time>
            <div class="vaultedos-status-pill">
              <time class="vaultedos-time"></time>
              <span class="vaultedos-badge" hidden></span>
              <span class="vaultedos-tray-icons" aria-hidden="true">
                <svg class="wifi" viewBox="0 0 24 24"><path d="M12 21.5 23.6 7.1C23.2 6.8 18.7 3 12 3S.8 6.8.4 7.1z"/></svg>
                <svg class="battery" viewBox="0 0 8 15"><rect x="2.4" y="0" width="3.2" height="1.8" rx=".6"/><rect x=".8" y="2.3" width="6.4" height="12" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="0" y="9" width="8" height="6" rx="1.4"/></svg>
              </span>
            </div>
          </div>
        </div>
      `;
      getAppRoot().append(shelf);
      shelf.querySelector("[data-launcher]").addEventListener("click", toggleDrawer);
    }

    const appGrid = drawer.querySelector(".vaultedos-app-grid");
    const existingApps = new Set([...appGrid.querySelectorAll("button")].map((button) => button.dataset.originalLabel));
    for (const original of originals()) {
      const name = labelFor(original);
      if (existingApps.has(name)) continue;
      const proxy = makeProxy(original);
      proxy.dataset.originalLabel = name;
      proxy.dataset.search = normalize(name);
      appGrid.append(proxy);
    }

    const pinned = shelf.querySelector(".vaultedos-pinned");
    const existingPins = new Set([...pinned.querySelectorAll("button")].map((button) => button.dataset.originalLabel));
    for (const name of pinnedNames) {
      const original = originalForLabel(name);
      if (!original || existingPins.has(labelFor(original))) continue;
      const proxy = makeProxy(original, "vaultedos-pinned-button");
      proxy.dataset.originalLabel = labelFor(original);
      proxy.setAttribute("aria-label", labelFor(original));
      proxy.title = labelFor(original);
      proxy.querySelector("span")?.remove();
      pinned.append(proxy);
    }

    const quickGrid = drawer.querySelector(".vaultedos-quick-grid");
    const originalShortcuts = [...nav.querySelectorAll(".vaulted-side-shortcuts > button")];
    for (const name of shortcutNames) {
      const original = originalShortcuts.find((button) => normalize(labelFor(button)) === normalize(name));
      if (!original || quickGrid.querySelector(`[data-shortcut="${CSS.escape(name)}"]`)) continue;
      const proxy = document.createElement("button");
      proxy.type = "button";
      proxy.className = "vaultedos-quick-button";
      proxy.dataset.shortcut = name;
      proxy.dataset.search = normalize(name);
      const icon = original.querySelector("img, svg");
      if (icon) proxy.append(icon.cloneNode(true));
      const caption = document.createElement("span");
      caption.textContent = name;
      proxy.append(caption);
      proxy.addEventListener("click", () => openAppWindow(original));
      quickGrid.append(proxy);
    }
    const quickSection = drawer.querySelector("[data-quick-section]");
    quickSection.hidden = quickGrid.childElementCount === 0;

    const nextPageInset = getAppRoot().querySelector(".vaulted-page-inset");
    if (nextPageInset) {
      createWindowChrome();
      if (nextPageInset !== pageInset) {
        resizeObserver?.disconnect();
        pageInset = nextPageInset;
        resizeObserver = new ResizeObserver(syncWindowChrome);
        resizeObserver.observe(pageInset);
      }
      if (!homeActive) windowState.name = currentAppName() || windowState.name;
      setWindowVisible();
    }
    buildRunningTabs();
    updateClock();
    updateActiveStates();
    host?.classList.toggle("vaultedos-home-mode", homeActive);
    return true;
  }

  function buildRunningTabs() {
    if (!shelf || !nav) return;
    const running = shelf.querySelector(".vaultedos-running");
    const tabs = [...nav.querySelectorAll(".vaulted-sidebar-tab")];
    const old = new Map([...running.children].map((el) => [el.dataset.tabKey, el]));
    for (const tab of tabs) {
      const original = tab.querySelector("button:not(.vaulted-sidebar-tab-close)");
      if (!original) continue;
      const key = tab.innerText.replace(/\s+/g, " ").trim();
      if (key.replace(/[^a-z0-9]/gi, "").toLowerCase() === "home") continue;
      let proxy = old.get(key);
      if (proxy) { old.delete(key); continue; }
      proxy = document.createElement("button");
      proxy.type = "button";
      proxy.className = "vaultedos-running-tab";
      proxy.dataset.tabKey = key;
      proxy.title = key;
      proxy.setAttribute("aria-label", `Switch to ${key}`);
      const icon = original.querySelector("img,svg,.vaulted-sidebar-tab-favicon");
      if (icon) proxy.append(icon.cloneNode(true));
      const title = document.createElement("span");
      title.textContent = key.replace(/\s*×\s*$/, "");
      proxy.append(title);
      proxy.addEventListener("click", () => openAppWindow(original));
      running.append(proxy);
    }
    old.forEach((item) => item.remove());
    running.querySelectorAll(".vaultedos-running-tab").forEach((proxy) => {
      const source = tabs.find((tab) => tab.innerText.replace(/\s+/g, " ").trim() === proxy.dataset.tabKey);
      proxy.dataset.active = String(Boolean(source?.classList.contains("is-active")));
    });
    const badge = shelf.querySelector(".vaultedos-badge");
    if (badge) {
      const open = running.querySelectorAll(".vaultedos-running-tab").length;
      badge.textContent = String(open);
      badge.title = `${open} open ${open === 1 ? "tab" : "tabs"}`;
      badge.hidden = open === 0;
    }
    drawer?.querySelector(".vaultedos-resume-tabs")?.replaceChildren(...[...running.children].map((tab) => {
      const button = tab.cloneNode(true);
      button.className = "vaultedos-resume-tab";
      button.addEventListener("click", () => tab.click());
      return button;
    }));
  }

  function filterLauncher() {
    if (!drawer || !search) return;
    const query = normalize(search.value);
    drawer.querySelectorAll("[data-search]").forEach((item) => {
      item.hidden = Boolean(query) && !item.dataset.search.includes(query);
    });
    const quickButtons = [...drawer.querySelectorAll(".vaultedos-quick-button")];
    drawer.querySelector("[data-quick-section]").hidden = quickButtons.length === 0 || (Boolean(query) && !quickButtons.some((item) => !item.hidden));
    drawer.querySelector(".vaultedos-resume").hidden = Boolean(query);
  }

  function updateClock() {
    if (!shelf) return;
    const dateEl = shelf.querySelector(".vaultedos-date");
    const timeEl = shelf.querySelector(".vaultedos-time");
    if (!dateEl || !timeEl) return;
    const now = new Date();
    dateEl.dateTime = timeEl.dateTime = now.toISOString();
    dateEl.textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(now);
    // ChromeOS shows the clock without AM/PM ("3:55"); the full time stays in the tooltip.
    timeEl.textContent = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
      .formatToParts(now).filter((part) => part.type !== "dayPeriod").map((part) => part.value).join("").trim();
    timeEl.title = dateEl.title = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" }).format(now);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDrawer();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && drawer) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (drawer.hidden) toggleDrawer(); else search?.focus();
    }
  }, true);
  getAppRoot().addEventListener("pointerdown", (event) => {
    if (drawer && shelf && !drawer.hidden && !drawer.contains(event.target) && !shelf.contains(event.target)) closeDrawer();
  });

  const observer = new MutationObserver(() => {
    if (refreshFrame) return;
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      const currentNav = getAppRoot().querySelector(".vaulted-topnav");
      if (currentNav && currentNav !== nav) { nav = currentNav; }
      if (!nav) nav = currentNav;
      if (build()) buildRunningTabs();
    });
  });
  function attachToAppRoot() {
    const host = document.getElementById("_jig29al");
    appRoot = window.__vaultedosAppRoot || host?.shadowRoot || null;
    if (!appRoot) return false;
    let styleLink = appRoot.querySelector('link[data-vaultedos-desktop-style]');
    if (!styleLink) {
      styleLink = document.createElement("link");
      styleLink.rel = "stylesheet";
      styleLink.dataset.vaultedosDesktopStyle = "true";
      styleLink.href = new URL("./assets/vaultedos-desktop.css?v=6", location.href).href;
    }
    if (styleLink !== appRoot.lastElementChild) appRoot.append(styleLink);
    observer.observe(appRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-home", "aria-current", "class"] });
    build();
    return true;
  }
  if (!attachToAppRoot()) {
    const waitForRoot = setInterval(() => { if (attachToAppRoot()) clearInterval(waitForRoot); }, 100);
    setTimeout(() => clearInterval(waitForRoot), 15000);
  }
  document.addEventListener("visibilitychange", updateClock);
  setInterval(updateClock, 30_000);
  if (appRoot) build();
})();
