// Public project gallery: loading, search, category/status filters, sorting and deep links.
import {loadPublishedProjects, projectCard, categoryOf, searchTextOf, statusLabel, escapeHtml} from "/assets/js/project-ui.js";

const root = document.querySelector("[data-project-gallery]");

if (root) {
  const grid = root.querySelector("#project-grid");
  const count = root.querySelector("#project-count");
  const total = root.querySelector("#project-total");
  const empty = root.querySelector("#project-empty");
  const search = root.querySelector("#project-search");
  const searchClear = root.querySelector("#project-search-clear");
  const filters = root.querySelector("#project-filters");
  const sortSelect = root.querySelector("#project-sort");
  const statusSelect = root.querySelector("#project-status-filter");
  const active = root.querySelector("#project-active");
  const reset = root.querySelector("#project-reset");

  const CATEGORY_ORDER = [
    "Web & Platforms",
    "Software & Apps",
    "IT & Systems",
    "Community & Games",
    "Music",
    "Video & Streaming",
    "Discord Server"
  ];

  const state = {
    projects: [],
    cards: new Map(),
    query: "",
    category: "All",
    status: "All",
    sort: "featured"
  };

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const statuses = ["live", "in_progress", "planned", "paused", "archived"];
    state.query = params.get("q") || "";
    state.category = params.get("category") || "All";
    const status = params.get("status");
    state.status = statuses.includes(status) ? status : "All";
    const sort = params.get("sort");
    state.sort = ["featured", "newest", "az", "za"].includes(sort) ? sort : "featured";
    if (search) search.value = state.query;
    if (statusSelect) statusSelect.value = state.status;
    if (sortSelect) sortSelect.value = state.sort;
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set("q", state.query.trim());
    if (state.category !== "All") params.set("category", state.category);
    if (state.status !== "All") params.set("status", state.status);
    if (state.sort !== "featured") params.set("sort", state.sort);
    const next = params.toString();
    const url = `${location.pathname}${next ? `?${next}` : ""}${location.hash}`;
    try {
      history.replaceState(null, "", url);
    } catch {
      // Static hosts and file:// previews can reject history updates; filtering still works.
    }
  }

  function categoriesOf(projects) {
    const counts = new Map();
    for (const project of projects) {
      const category = categoryOf(project);
      counts.set(category, (counts.get(category) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => {
      const indexA = CATEGORY_ORDER.indexOf(a[0]);
      const indexB = CATEGORY_ORDER.indexOf(b[0]);
      if (indexA !== -1 || indexB !== -1) {
        if (indexA === -1) return 1;
        if (indexB === -1) return -1;
        return indexA - indexB;
      }
      return a[0].localeCompare(b[0]);
    });
  }

  function renderFilters() {
    if (!filters) return;
    const entries = categoriesOf(state.projects);
    const options = [["All", "All projects", state.projects.length], ...entries.map(([category, value]) => [category, category, value])];
    filters.replaceChildren(...options.map(([value, label, valueCount]) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "filter-chip";
      chip.dataset.filterChip = value;
      chip.setAttribute("aria-pressed", String(state.category === value));
      const labelNode = document.createElement("span");
      labelNode.textContent = label;
      const countNode = document.createElement("span");
      countNode.className = "filter-chip-count";
      countNode.textContent = String(valueCount);
      chip.append(labelNode, " ", countNode);
      return chip;
    }));
  }

  function updateFilters() {
    if (!filters) return;
    filters.querySelectorAll("[data-filter-chip]").forEach(chip => {
      chip.setAttribute("aria-pressed", String(chip.dataset.filterChip === state.category));
    });
  }

  function matchesQuery(project) {
    const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const haystack = project._haystack || (project._haystack = searchTextOf(project));
    return terms.every(term => haystack.includes(term));
  }

  function sortedCards() {
    const cards = [...state.cards.values()];
    if (state.sort === "az") return cards.sort((a, b) => a.dataset.title.localeCompare(b.dataset.title));
    if (state.sort === "za") return cards.sort((a, b) => b.dataset.title.localeCompare(a.dataset.title));
    if (state.sort === "newest") return cards.sort((a, b) => (b.dataset.created || "").localeCompare(a.dataset.created || ""));
    return cards.sort((a, b) => Number(a.dataset.order || 0) - Number(b.dataset.order || 0));
  }

  function renderActiveState() {
    if (!active) return;
    const parts = [];
    if (state.query.trim()) parts.push(`search “${state.query.trim()}”`);
    if (state.category !== "All") parts.push(state.category);
    if (state.status !== "All") parts.push(statusLabel(state.status));
    if (!parts.length) {
      active.hidden = true;
      active.replaceChildren();
      return;
    }
    active.hidden = false;
    active.innerHTML = `<span>Filtered by ${parts.map(part => `<b>${escapeHtml(part)}</b>`).join(" · ")}</span><button type="button" class="gallery-clear" data-clear-filters>Clear</button>`;
  }

  function apply() {
    let shown = 0;
    for (const project of state.projects) {
      const card = state.cards.get(project.slug);
      if (!card) continue;
      const visible = matchesQuery(project)
        && (state.category === "All" || categoryOf(project) === state.category)
        && (state.status === "All" || (project.status || "planned") === state.status);
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    const ordered = sortedCards();
    for (const card of ordered) grid.append(card);
    if (count) count.textContent = String(shown);
    if (total) total.textContent = String(state.projects.length);
    if (empty) empty.hidden = shown > 0;
    if (searchClear) searchClear.hidden = !state.query;
    updateFilters();
    renderActiveState();
    writeUrl();
  }

  function setSearch(value, {focus = false} = {}) {
    state.query = value;
    if (search && search.value !== value) search.value = value;
    apply();
    if (focus) search?.focus();
  }

  async function init() {
    if (!grid) return;
    readUrl();
    const {data, error} = await loadPublishedProjects();
    if (error) {
      console.error("Could not load portfolio projects:", error.message);
      grid.innerHTML = `<p class="gallery-error">Projects could not load right now. <a href="/gallery/">Try refreshing the gallery</a>, or browse the source on <a href="https://github.com/Jigar1234Nob" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>`;
      if (empty) empty.hidden = true;
      return;
    }
    state.projects = (data || []).filter(project => project && project.slug);
    state.cards = new Map();
    const cards = state.projects.map((project, index) => {
      const card = projectCard(project, {clickableTags: true});
      card.dataset.order = String(project.sort_order ?? index);
      card.dataset.created = project.created_at || "";
      state.cards.set(project.slug, card);
      return card;
    });
    grid.replaceChildren(...cards);
    if (!state.projects.length) {
      grid.innerHTML = `<p class="gallery-error">No published projects yet. Check back soon.</p>`;
      if (empty) empty.hidden = true;
      return;
    }
    renderFilters();
    // The URL may reference a category that no longer exists; fall back to everything.
    if (state.category !== "All" && !categoriesOf(state.projects).some(([category]) => category === state.category)) state.category = "All";
    apply();
  }

  search?.addEventListener("input", () => {
    state.query = search.value;
    apply();
  });
  search?.addEventListener("keydown", event => {
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      setSearch("", {focus: true});
    }
  });
  searchClear?.addEventListener("click", () => setSearch("", {focus: true}));

  filters?.addEventListener("click", event => {
    const chip = event.target.closest("[data-filter-chip]");
    if (!chip) return;
    state.category = chip.dataset.filterChip || "All";
    apply();
  });

  sortSelect?.addEventListener("change", () => {
    state.sort = sortSelect.value;
    apply();
  });

  statusSelect?.addEventListener("change", () => {
    state.status = statusSelect.value;
    apply();
  });

  grid?.addEventListener("click", event => {
    const tag = event.target.closest("[data-tag]");
    if (tag) setSearch(tag.dataset.tag || "", {focus: true});
  });

  root.addEventListener("click", event => {
    if (!event.target.closest("[data-clear-filters]")) return;
    state.category = "All";
    state.status = "All";
    if (statusSelect) statusSelect.value = "All";
    setSearch("", {focus: true});
    renderFilters();
  });

  reset?.addEventListener("click", () => {
    state.category = "All";
    state.status = "All";
    state.sort = "featured";
    if (statusSelect) statusSelect.value = "All";
    if (sortSelect) sortSelect.value = "featured";
    setSearch("", {focus: true});
    renderFilters();
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target.isContentEditable) return;
    event.preventDefault();
    search?.focus();
  });

  window.addEventListener("popstate", () => {
    readUrl();
    apply();
  });

  init();
}
