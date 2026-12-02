// Shared helpers for rendering portfolio project records from Supabase.
// Used by the public gallery and the featured projects on the home page.
import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "/assets/js/supabase-client.js";

export const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const VISUALS = new Set(["jpn-visual","spc-visual","code-visual","lab-visual","music-visual","media-visual","video-visual"]);
const STATUS_LABELS = {live:"Live", in_progress:"In progress", planned:"Planned", paused:"Paused", archived:"Archived"};
const TAG_TONES = ["blue","green","purple","pink","amber","teal"];

export const escapeHtml = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

export function metadataOf(project) {
  const raw = project?.metadata;
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function tagsOf(project) {
  const tags = metadataOf(project).tags;
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  return tags
    .map(tag => String(tag ?? "").trim())
    .filter(tag => tag && !seen.has(tag.toLowerCase()) && seen.add(tag.toLowerCase()));
}

function hash(value) {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) result = (result * 31 + value.charCodeAt(index)) >>> 0;
  return result;
}

// Stable colour per tag so the same tag keeps the same colour across cards.
export function tagTone(tag) {
  return TAG_TONES[hash(String(tag).toLowerCase()) % TAG_TONES.length];
}

// Older records used one combined "Music & Media" category. Split them for display
// even before the database migration is applied, so the gallery stays tidy.
export function categoryOf(project) {
  const category = String(project?.category ?? "").trim();
  if (category !== "Music & Media") return category || "Project";
  const visual = metadataOf(project).visual_class;
  const slug = String(project?.slug ?? "");
  if (visual === "music-visual" || /music/i.test(slug)) return "Music";
  return "Video & Streaming";
}

export function statusLabel(status) {
  return STATUS_LABELS[status] || String(status ?? "Planned").replace(/_/g, " ");
}

export function visualOf(project) {
  const visual = metadataOf(project).visual_class;
  if (visual === "media-visual") return "video-visual";
  return VISUALS.has(visual) ? visual : "code-visual";
}

function glyphOf(project) {
  const glyph = metadataOf(project).glyph;
  if (glyph) return String(glyph);
  const initials = String(project?.title ?? "J.").split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  return initials || "J.";
}

export function projectLinks(project) {
  const metadata = metadataOf(project);
  const links = [[project.website_url, "Open project \u2197"], [project.repository_url, "Source code \u2197"]];
  if (Array.isArray(metadata.links)) {
    for (const item of metadata.links) links.push([item?.url, item?.label]);
  }
  return links
    .filter(([url, label]) => url && label)
    .map(([url, label]) => {
      try {
        const parsed = new URL(url);
        if (!["https:", "http:"].includes(parsed.protocol)) return null;
        return {url: parsed.href, label: String(label).replace(/\u2197/g, "").trim()};
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function searchTextOf(project) {
  return [
    project.slug,
    project.title,
    project.summary,
    project.description,
    categoryOf(project),
    statusLabel(project.status),
    ...tagsOf(project)
  ].filter(Boolean).join(" ").toLowerCase();
}

export async function loadPublishedProjects() {
  return db
    .from("projects")
    .select("slug,title,summary,description,category,status,website_url,repository_url,sort_order,created_at,metadata")
    .eq("is_published", true)
    .order("sort_order", {ascending: true})
    .order("created_at", {ascending: false});
}

/**
 * Build a project card element.
 * @param {object} project Supabase project row.
 * @param {{clickableTags?: boolean, lead?: boolean}} options
 */
export function projectCard(project, options = {}) {
  const {clickableTags = false, lead = false} = options;
  const tags = tagsOf(project);
  const category = categoryOf(project);
  const status = project.status || "planned";
  const links = projectLinks(project);
  const card = document.createElement("article");
  card.className = `project-card${lead ? " is-lead" : ""}`;
  card.dataset.slug = project.slug || "";
  card.dataset.title = project.title || "";
  card.dataset.status = status;
  card.dataset.category = category;
  card.dataset.tags = tags.join("|");
  card.dataset.search = searchTextOf(project);

  const title = escapeHtml(project.title || "Untitled project");
  const titleMarkup = links[0]
    ? `<a href="${escapeHtml(links[0].url)}" target="_blank" rel="noopener noreferrer">${title}</a>`
    : title;

  const tagMarkup = tags.map(tag => {
    const className = `project-tag tag-${tagTone(tag)}`;
    return clickableTags
      ? `<button type="button" class="${className}" data-tag="${escapeHtml(tag)}" aria-label="Search projects tagged ${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
      : `<span class="${className}">${escapeHtml(tag)}</span>`;
  }).join("");

  const actionMarkup = links.map(link => `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} \u2197</a>`).join("");

  card.innerHTML = `
    <div class="project-visual ${visualOf(project)}" aria-hidden="true"><span class="project-glyph">${escapeHtml(glyphOf(project))}</span></div>
    <div class="project-card-content">
      <div class="project-meta">
        <span class="project-category" data-category="${escapeHtml(category)}">${escapeHtml(category)}</span>
        <span class="project-status" data-status="${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span>
      </div>
      <h2>${titleMarkup}</h2>
      <p>${escapeHtml(project.summary || "")}</p>
      ${tags.length ? `<div class="project-tags" aria-label="Tags">${tagMarkup}</div>` : ""}
      ${actionMarkup ? `<div class="project-actions">${actionMarkup}</div>` : ""}
    </div>`;
  return card;
}
