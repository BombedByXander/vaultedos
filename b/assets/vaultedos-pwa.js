(() => {
  const standalone = window.matchMedia("(display-mode: standalone)");
  const isInstalled = () => standalone.matches || window.navigator.standalone === true;
  let installPrompt = null;

  function removePrompt() {
    document.getElementById("vaultedos-install-prompt")?.remove();
  }

  function showPrompt() {
    if (isInstalled() || sessionStorage.getItem("vaultedos-install-dismissed") === "1") return;
    if (document.getElementById("vaultedos-install-prompt")) return;

    const panel = document.createElement("aside");
    panel.id = "vaultedos-install-prompt";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "Install VaultedOS");
    panel.innerHTML = `
      <img src="./assets/vaultedos-icon.svg" alt="" />
      <span><strong>VaultedOS</strong><small>Install as an app</small></span>
      <button type="button" data-install>Install</button>
      <button type="button" data-dismiss aria-label="Dismiss install prompt">×</button>
    `;

    const style = document.createElement("style");
    style.textContent = `
      #vaultedos-install-prompt{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:2147483000;display:flex;align-items:center;gap:12px;width:min(340px,calc(100vw - 28px));padding:12px;border:1px solid #ffffff26;border-radius:18px;background:rgba(20,13,16,.96);color:#f5f1f2;box-shadow:0 18px 54px #0009;font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;backdrop-filter:blur(18px)}
      #vaultedos-install-prompt img{width:42px;height:42px;flex:none;border-radius:12px}
      #vaultedos-install-prompt span{display:grid;gap:3px;min-width:0;flex:1}
      #vaultedos-install-prompt strong{font-size:14px;letter-spacing:.01em}
      #vaultedos-install-prompt small{color:#c5b9bd;font-size:12px}
      #vaultedos-install-prompt button{min-height:36px;border:1px solid #ffffff25;border-radius:11px;background:#ffffff12;color:inherit;font:inherit;font-weight:650;cursor:pointer}
      #vaultedos-install-prompt [data-install]{padding:0 12px;background:#f5f1f2;color:#170d10}
      #vaultedos-install-prompt [data-dismiss]{width:32px;padding:0;font-size:20px;line-height:1}
      #vaultedos-install-prompt button:focus-visible{outline:2px solid #f3a7b5;outline-offset:2px}
      @media(max-width:420px){#vaultedos-install-prompt{right:10px;bottom:max(10px,env(safe-area-inset-bottom));gap:9px;padding:10px}#vaultedos-install-prompt img{width:36px;height:36px}}
    `;

    panel.querySelector("[data-dismiss]").addEventListener("click", () => {
      sessionStorage.setItem("vaultedos-install-dismissed", "1");
      removePrompt();
    });
    panel.querySelector("[data-install]").addEventListener("click", async () => {
      if (!installPrompt) return;
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      installPrompt = null;
      if (choice?.outcome === "accepted") removePrompt();
    });

    document.head.appendChild(style);
    document.body.appendChild(panel);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    showPrompt();
  });
  window.addEventListener("appinstalled", removePrompt);
  standalone.addEventListener?.("change", () => {
    if (isInstalled()) removePrompt();
  });
})();
