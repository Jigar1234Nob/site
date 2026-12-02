// Home page featured projects: the top five published gallery projects.
// JPN is archived and excluded from the home page, as are any projects marked
// with metadata.hide_from_home.
import {loadPublishedProjects, metadataOf, projectCard} from "/assets/js/project-ui.js";

const grid = document.querySelector("#home-project-grid");

if (grid) {
  const {data, error} = await loadPublishedProjects();
  if (error) {
    console.error("Could not load featured portfolio projects:", error.message);
    grid.innerHTML = '<p class="featured-status">Projects could not load right now. <a href="/gallery/">Browse the full gallery ↗</a></p>';
  } else {
    const picks = (data || [])
      .filter(project => {
        if (!project || !project.slug) return false;
        if (project.slug === "jpn" || project.status === "archived") return false;
        const hide = metadataOf(project).hide_from_home;
        if (hide === true || hide === "true") return false;
        return true;
      })
      .slice(0, 5);

    if (!picks.length) {
      grid.innerHTML = '<p class="featured-status">No featured projects yet. <a href="/gallery/">Explore the gallery ↗</a></p>';
    } else {
      grid.replaceChildren(...picks.map((project, index) => projectCard(project, {lead: index === 0})));
      grid.dataset.count = String(picks.length);
    }
  }
}
