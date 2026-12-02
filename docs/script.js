(() => {
const root=document.documentElement,theme=document.querySelector(".theme-toggle"),saved=(()=>{try{return localStorage.getItem("jigar-theme")}catch{return null}})(),dark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;
function setTheme(value){root.dataset.theme=value;if(theme)theme.setAttribute("aria-label",value==="dark"?"Switch to light mode":"Switch to dark mode");const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=value==="dark"?"#000000":"#f5f5f7"}
setTheme(saved==="light"||saved==="dark"?saved:(dark?"dark":"light"));
theme?.addEventListener("click",()=>{const next=root.dataset.theme==="dark"?"light":"dark";setTheme(next);try{localStorage.setItem("jigar-theme",next)}catch{}});
const toggle=document.querySelector(".nav-toggle"),nav=document.querySelector(".nav-links");
function closeMenu(){nav?.classList.remove("is-open");toggle?.setAttribute("aria-expanded","false");toggle?.setAttribute("aria-label","Open menu")}
toggle?.addEventListener("click",()=>{const open=nav?.classList.toggle("is-open")??false;toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Close menu":"Open menu")});
nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));window.addEventListener("resize",()=>{if(innerWidth>760)closeMenu()});
const year=document.querySelector("#year");if(year)year.textContent=new Date().getFullYear();
})();


// Small, transparent cookie notice. This site does not load analytics or advertising cookies.
(() => {
  const noticeCookie = "jigar_cookie_notice";
  const hasSeenNotice = () => document.cookie.split(";").some(item => item.trim().startsWith(noticeCookie + "="));
  const saveNoticeChoice = () => {
    document.cookie = noticeCookie + "=seen; Max-Age=15552000; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  };
  const notice = document.createElement("aside");
  notice.className = "cookie-notice";
  notice.setAttribute("aria-label", "Cookie notice");
  notice.setAttribute("aria-live", "polite");
  notice.hidden = hasSeenNotice();
  notice.innerHTML = '<div class="cookie-notice-copy"><strong>Cookies, minus the creepy stuff.</strong><p>This site uses essential browser storage to remember your theme and this notice. No analytics or advertising cookies are used.</p></div><button type="button" class="cookie-notice-dismiss">Got it</button>';
  document.body.appendChild(notice);
  const dismiss = () => {
    saveNoticeChoice();
    notice.hidden = true;
  };
  notice.querySelector(".cookie-notice-dismiss").addEventListener("click", dismiss);
  document.querySelectorAll(".footer-bottom").forEach(footer => {
    const link = document.createElement("button");
    link.type = "button";
    link.className = "cookie-notice-link";
    link.textContent = "Cookie notice";
    link.addEventListener("click", () => {
      notice.hidden = false;
      notice.querySelector(".cookie-notice-dismiss").focus();
    });
    footer.appendChild(link);
  });
})();


// Jigar.au Help UI (Chatwoot)
(() => {
  const BASE_URL = "https://jigar.au";
  const script = document.createElement("script");
  script.src = BASE_URL + "/packs/js/sdk.js";
  script.async = true;
  script.onload = () => {
    window.chatwootSDK.run({
      websiteToken: "s7wjg4SS3Q6KoK7KWenjy6Dw",
      baseUrl: BASE_URL
    });
  };
  document.head.appendChild(script);
})();


// Jigar.au Help UI (Chatwoot)
(() => {
  const BASE_URL = "https://support.jigar.au";
  const script = document.createElement("script");
  script.src = BASE_URL + "/packs/js/sdk.js";
  script.async = true;
  script.onload = () => {
    if (window.chatwootSDK) {
      window.chatwootSDK.run({
        websiteToken: "s7wjg4SS3Q6KoK7KWenjy6Dw",
        baseUrl: BASE_URL
      });
    }
  };
  script.onerror = () => console.error("Jigar.au Help UI: Chatwoot SDK could not be loaded from " + script.src);
  document.head.appendChild(script);
})();
