(() => {
  const menuId = "vaultedos-app-launcher";
  const shelfId = "vaultedos-shelf";
  const wallpaperId = "vaultedos-wallpaper";
  const pinnedNames = ["games", "apps", "solar ai", "extensions", "changelog", "members", "leaderboard", "shop", "settings", "profile"];
  const shortcutNames = ["YouTube", "Discord", "ChatGPT", "Spotify", "TikTok"];
  let nav = null;
  let drawer = null;
  let shelf = null;
  let search = null;
  let wallpaper = null;
  let refreshFrame = 0;
  let appRoot = null;

  const getAppRoot = () => appRoot || window.__vaultedosAppRoot || document.getElementById("_jig29al")?.shadowRoot || document;
  const normalize = (value) => (value || "").toLowerCase().replace(/\s+/g, " ").trim();
  const labelFor = (button) => button?.getAttribute("aria-label") || button?.title || button?.innerText?.trim() || "Open";
  const originals = () => [...(nav?.querySelectorAll(".vaulted-nav-item > button") || [])];
  const originalForLabel = (name) => originals().find((button) => { const label = normalize(labelFor(button)); const wanted = normalize(name); return label === wanted || label.replace(/[^a-z0-9]/g, "") === wanted.replace(/[^a-z0-9]/g, ""); });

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
      original.click();
      closeDrawer();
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
    }

    shelf = getAppRoot().getElementById(shelfId);
    if (!shelf) {
      shelf = document.createElement("nav");
      shelf.id = shelfId;
      shelf.setAttribute("aria-label", "VaultedOS taskbar");
      shelf.innerHTML = `
        <div class="vaultedos-shelf-start">
          <button type="button" data-launcher aria-label="Open app launcher" aria-expanded="false" title="Launcher">
            <img src="./assets/vaultedos-icon.svg" alt="" /><span>Launcher</span>
          </button>
        </div>
        <div class="vaultedos-shelf-center" aria-label="Shelf apps">
          <div class="vaultedos-pinned" aria-label="Pinned features"></div>
          <div class="vaultedos-running" aria-label="Open tabs"></div>
        </div>
        <div class="vaultedos-tray" aria-label="System status">
          <span class="vaultedos-tray-icons" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M2.5 8.8a14 14 0 0 1 19 0M5.7 12a9.3 9.3 0 0 1 12.6 0M9 15.3a4.8 4.8 0 0 1 6 0M12 19h.01"/></svg>
            <svg viewBox="0 0 24 24"><rect x="3" y="7" width="17" height="10" rx="2"/><path d="M22 10v4M6 10h10v4H6z"/></svg>
          </span>
          <time><span class="vaultedos-date"></span><span class="vaultedos-time"></span></time>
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
      proxy.addEventListener("click", () => { original.click(); closeDrawer(); });
      quickGrid.append(proxy);
    }
    const quickSection = drawer.querySelector("[data-quick-section]");
    quickSection.hidden = quickGrid.childElementCount === 0;

    buildRunningTabs();
    updateClock();
    updateActiveStates();
    const host = document.getElementById("_jig29al");
    host?.classList.toggle("vaultedos-home-mode", shell.dataset.home === "true");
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
      proxy.addEventListener("click", () => original.click());
      running.append(proxy);
    }
    old.forEach((item) => item.remove());
    running.querySelectorAll(".vaultedos-running-tab").forEach((proxy) => {
      const source = tabs.find((tab) => tab.innerText.replace(/\s+/g, " ").trim() === proxy.dataset.tabKey);
      proxy.dataset.active = String(Boolean(source?.classList.contains("is-active")));
    });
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
    const time = shelf.querySelector(".vaultedos-tray time");
    const now = new Date();
    time.dateTime = now.toISOString();
    time.querySelector(".vaultedos-date").textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(now);
    time.querySelector(".vaultedos-time").textContent = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(now);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDrawer();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && drawer) {
      event.preventDefault();
      if (drawer.hidden) toggleDrawer(); else search?.focus();
    }
  });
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
      styleLink.href = new URL("./assets/vaultedos-desktop.css?v=4", location.href).href;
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
