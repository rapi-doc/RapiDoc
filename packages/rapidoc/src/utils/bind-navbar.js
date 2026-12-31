import { elementIdOfHash, syncNavItemTitle } from "./common-utils.js";
import {
  expandCollapseNavBarTag,
  expandParentNavContainers,
  markNavItem,
  navItemRow,
} from "../templates/navbar-template.js";

/**
 * Connects an external navigation bar (e.g. in Astro, Next.js, or Starlight portals)
 * to a <rapi-doc> component, reusing RapiDoc's internal accordion mechanics,
 * scroll controller, and active item tracking.
 *
 * @param {HTMLElement|string} sidebar - Sidebar element or selector
 * @param {HTMLElement|string} rapiDoc - <rapi-doc> element or selector
 * @param {object} [options]
 * @param {string} [options.activeClass='active'] - Class applied to active navigation item
 * @param {boolean} [options.updateHistory=true] - Whether to sync window history
 * @returns {() => void} Cleanup unbind function
 */
export function bindNavBar(sidebar, rapiDoc, options = {}) {
  const sidebarEl = typeof sidebar === "string" ? document.querySelector(sidebar) : sidebar;
  const rapiDocEl = typeof rapiDoc === "string" ? document.querySelector(rapiDoc) : rapiDoc;

  if (!sidebarEl || typeof window === "undefined") {
    return () => {};
  }

  const activeClass = options.activeClass || "active";
  const updateHistory = options.updateHistory !== false;

  // 1. Resolve matching navigation link in sidebar
  function findMatchingLink(targetId) {
    if (!targetId) return null;
    return (
      sidebarEl.querySelector(`#link-${CSS.escape(targetId)}`) ||
      sidebarEl.querySelector(`.nav-bar-path[data-content-id="${CSS.escape(targetId)}"]`) ||
      sidebarEl.querySelector(`.nav-bar-path[data-op-slug="${CSS.escape(targetId)}"]`) ||
      sidebarEl.querySelector(`#link-${CSS.escape(targetId.replace(/^[a-z0-9_-]+--/, ""))}`) ||
      (targetId === "overview" ? sidebarEl.querySelector("#link-overview, .nav-bar-info") : null)
    );
  }

  const pathOf = ({ pathname }) => pathname.replace(/\/+$/, "");

  // Whether the browser has to load the page of a link: the spec here has its section by name only, or
  // is not there yet to show it
  function isPageLoad(link, elementId) {
    if (!link.matches("a") || pathOf(link) === pathOf(window.location)) return false;
    const spec = rapiDocEl?.resolvedSpec;
    return !spec || spec.isSpecLoading || Boolean(rapiDocEl.isOnOtherPage?.(elementId));
  }

  // The item whose link is the page's address: with a page per tag, the path says which tag it is
  function findLinkOfAddress() {
    const addressOf = (location) => `${pathOf(location)}${location.hash}`;
    const address = addressOf(window.location);
    const anchor = elementIdOfHash();
    const links = [...sidebarEl.querySelectorAll("a[data-content-id]")];
    return (
      links.find((link) => addressOf(link) === address) ||
      // An operation in two tags has its short anchor in one of them; the path says which tag is meant
      (anchor
        ? links.find(
            (link) => link.dataset.opSlug === anchor && pathOf(link) === pathOf(window.location),
          )
        : // The start page is linked as #overview
          links.find(
            (link) =>
              link.dataset.contentId === "overview" && addressOf(link) === `${address}#overview`,
          ))
    );
  }

  // 2. Set active navigation link and auto-expand parent containers
  function setActiveNavId(targetId, shouldUpdateHistory = true) {
    // The sidebar has no item for the servers and authentication, which are with the overview, nor for
    // the components: the last tag must not stay highlighted there
    const isWithOverview = targetId === "servers" || targetId === "auth";
    const ownLink = findMatchingLink(targetId);
    const link = ownLink || (isWithOverview ? findMatchingLink("overview") : null);
    if (!link && targetId.startsWith("cmp--")) {
      sidebarEl
        .querySelectorAll("." + activeClass)
        .forEach((el) => markNavItem(el, false, activeClass));
    }
    if (!link || navItemRow(link).classList.contains(activeClass)) return;

    sidebarEl
      .querySelectorAll("." + activeClass)
      .forEach((el) => markNavItem(el, false, activeClass));
    markNavItem(link, true, activeClass);

    // Reuse RapiDoc's native hierarchy expander
    expandParentNavContainers(link);

    if (shouldUpdateHistory && updateHistory && ownLink) {
      const href = link.getAttribute("href");
      // Keep history.state: routers (Vue Router, React Router) store their own data there
      if (href) window.history.replaceState(window.history.state, "", href);
    }

    // The active item into view inside the sidebar, in one jump: a list that glides is hard to follow
    const navScroll = link.closest(".nav-scroll");
    if (navScroll) {
      const itemRect = link.getBoundingClientRect();
      const scrollRect = navScroll.getBoundingClientRect();
      if (itemRect.top < scrollRect.top + 20 || itemRect.bottom > scrollRect.bottom - 40) {
        const targetTop = itemRect.top - scrollRect.top + navScroll.scrollTop - 40;
        navScroll.scrollTo({ top: targetTop, behavior: "instant" });
      }
    }
  }

  // <rapi-doc> goes to a section whose address the browser already has (a click here, Back, a #hash)
  let isAddressSet = false;
  function scrollToAddressed(elementId) {
    isAddressSet = true;
    try {
      rapiDocEl.scrollToPath(elementId); // asks for the address before its first await
    } finally {
      isAddressSet = false;
    }
  }

  // What <rapi-doc> needs to give its own links the sidebar's addresses, and to change the address when
  // one of them goes to another page (render-style tag and focused)
  const navBinding = {
    hrefOf: (elementId) =>
      sidebarEl
        .querySelector(
          `#link-${CSS.escape(elementId)}, a[data-content-id="${CSS.escape(elementId)}"]`,
        )
        ?.getAttribute("href") || "",
    sectionOfAddress: () => findLinkOfAddress()?.dataset.contentId || "",
    openAddress: (href) => {
      if (!updateHistory || isAddressSet) return;
      if (new URL(href, window.location.href).href === window.location.href) return;
      window.history.pushState(null, "", href);
    },
    // A section whose page of the site has to be loaded (isOnOtherPage of the element)
    loadPage: (href, isRedirect) => {
      const url = new URL(href, window.location.href);
      if (pathOf(url) === pathOf(window.location)) return; // never this page again
      if (isRedirect) window.location.replace(url.href);
      else window.location.assign(url.href);
    },
  };
  if (rapiDocEl) {
    rapiDocEl._navBinding = navBinding;
    rapiDocEl.requestUpdate?.(); // links that are on the page already
  }

  // 3. Delegated Click Listener (reusing RapiDoc's accordion handlers)
  const handleClick = (e) => {
    const navEl =
      e.target.closest("[data-action]") || e.target.closest(".nav-bar-path, .nav-bar-info");
    if (!navEl) return;
    // A link opened in a new tab or window (Ctrl, Cmd, Shift, middle button) is the browser's business
    if (navEl.matches("a") && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey))
      return;

    const action = navEl.dataset?.action;
    if (action === "expand-collapse-tag") {
      expandCollapseNavBarTag(navEl, "toggle");
    } else if (
      action === "navigate" ||
      navEl.classList.contains("nav-bar-path") ||
      navEl.classList.contains("nav-bar-info")
    ) {
      const href = navEl.getAttribute("href");
      const hashIdx = href ? href.indexOf("#") : -1;
      // With a page per tag, a tag's link has no hash and an operation's leaves out the tag: the
      // section's own id is in data-content-id
      const elementId =
        navEl.getAttribute("data-content-id") ||
        (hashIdx !== -1 ? href.substring(hashIdx + 1) : "") ||
        navEl.getAttribute("data-op-slug") ||
        navEl.id?.replace(/^link-/, "");

      if (rapiDocEl && isPageLoad(navEl, elementId)) return;
      // A click on a closed tag's name opens it as well as going to its section
      if (navEl.closest(".nav-bar-tag")) expandCollapseNavBarTag(navEl, "expand");
      if (elementId && rapiDocEl && typeof rapiDocEl.scrollToPath === "function") {
        e.preventDefault();
        setActiveNavId(elementId, false);
        // Before the scroll: the browser keeps the position the reader leaves for Back to return to
        if (updateHistory && href) {
          window.history.pushState(null, "", href);
        }
        scrollToAddressed(elementId);
      }
    }
  };
  sidebarEl.addEventListener("click", handleClick);
  // A tooltip on an item only when its name is cut off or it has badges
  sidebarEl.addEventListener("pointerover", syncNavItemTitle);

  // 4. Sidebar Search Filter
  const filterInput = sidebarEl.querySelector(".portal-filter-input, .nav-bar-search-input");
  let handleFilter = null;
  if (filterInput) {
    handleFilter = (e) => {
      const query = (e.target.value || "").toLowerCase().trim();
      sidebarEl.querySelectorAll(".nav-bar-path, .portal-sidebar-op-item").forEach((item) => {
        item.style.display = item.textContent.toLowerCase().includes(query) ? "flex" : "none";
      });
      sidebarEl.querySelectorAll(".nav-bar-tag-and-paths").forEach((tag) => {
        const hasVisible = tag.querySelector(
          '.nav-bar-path:not([style*="display: none"]), .portal-sidebar-op-item:not([style*="display: none"])',
        );
        tag.style.display = hasVisible || !query ? "" : "none";
        if (query && hasVisible) expandCollapseNavBarTag(tag, "expand");
      });
      sidebarEl.querySelectorAll(".nav-bar-tag-group").forEach((group) => {
        const hasVisible = group.querySelector(
          '.nav-bar-path:not([style*="display: none"]), .portal-sidebar-op-item:not([style*="display: none"])',
        );
        group.style.display = hasVisible || !query ? "" : "none";
      });
    };
    filterInput.addEventListener("input", handleFilter);
  }

  // 5. Native rapi-doc nav-active-change event listener: the section's element id, also for a tag
  const handleNavActiveChange = (e) => {
    if (e.detail?.elementId) setActiveNavId(e.detail.elementId, true);
  };
  if (rapiDocEl) {
    rapiDocEl.addEventListener("nav-active-change", handleNavActiveChange);
  }

  // 6. Popstate / hash sync
  const goToSection = (elementId) => {
    if (!elementId) return;
    setActiveNavId(elementId, false);
    if (rapiDocEl && typeof rapiDocEl.scrollToPath === "function") {
      scrollToAddressed(elementId);
    }
  };
  const handleHashSync = () => {
    const hash = elementIdOfHash();
    if (hash) goToSection(findLinkOfAddress()?.dataset.contentId || hash);
  };
  // Back and Forward also go between addresses without a hash: a tag's page, or the start page
  const handlePopState = () => {
    if (window.location.hash) handleHashSync();
    else goToSection(findLinkOfAddress()?.dataset.contentId);
  };
  window.addEventListener("popstate", handlePopState);
  window.addEventListener("hashchange", handleHashSync);

  // Initial sync on load and spec load. In a pre-rendered page that is scrolled already (by the reader,
  // or by the page to the section of its address) the element keeps that place, and only an item is
  // marked: the address's while its section is on the screen (a short page cannot bring it to the top),
  // else that of the section at the top
  const syncAtStart = () => {
    if (rapiDocEl?._hasDsd) return;
    if (!rapiDocEl?._hasKeptPlace) return handleHashSync();
    const addressed = findLinkOfAddress()?.dataset.contentId || elementIdOfHash();
    const rect =
      addressed && rapiDocEl.shadowRoot?.getElementById(addressed)?.getBoundingClientRect();
    const isOnScreen = rect && rect.bottom > 0 && rect.top < window.innerHeight;
    return setActiveNavId(isOnScreen ? addressed : rapiDocEl._keptPlaceId || "", false);
  };
  if (rapiDocEl) {
    rapiDocEl.addEventListener("spec-loaded", () => setTimeout(syncAtStart, 80));
    if (typeof rapiDocEl.updateComplete?.then === "function") {
      rapiDocEl.updateComplete.then(() => setTimeout(syncAtStart, 50));
    }
  }
  setTimeout(syncAtStart, 150);

  return () => {
    sidebarEl.removeEventListener("click", handleClick);
    sidebarEl.removeEventListener("pointerover", syncNavItemTitle);
    if (filterInput && handleFilter) filterInput.removeEventListener("input", handleFilter);
    if (rapiDocEl) {
      rapiDocEl.removeEventListener("nav-active-change", handleNavActiveChange);
      if (rapiDocEl._navBinding === navBinding) {
        rapiDocEl._navBinding = null;
        rapiDocEl.requestUpdate?.();
      }
    }
    window.removeEventListener("popstate", handlePopState);
    window.removeEventListener("hashchange", handleHashSync);
  };
}

export default bindNavBar;
