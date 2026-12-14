const byId = (id) => document.getElementById(id);
const create = (tag, className = "", text = "") => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
};

function media(item, { autoplay = false } = {}) {
  if (item.embed) {
    const frame = create("iframe");
    frame.src = item.embed;
    frame.title = item.label;
    frame.allowFullscreen = true;
    frame.loading = "lazy";
    return frame;
  }
  if (!item.src) return create("div", "media-placeholder", item.label);
  if (item.type === "video") {
    const video = create("video");
    video.src = item.src;
    video.autoplay = autoplay;
    video.controls = !autoplay;
    video.loop = autoplay;
    video.muted = autoplay;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", item.label);
    return video;
  }
  const image = create("img");
  image.src = item.src;
  image.alt = item.alt || item.label;
  image.loading = "lazy";
  return image;
}

const title = [project.name, project.subtitle].filter(Boolean).join(": ");
document.title = title;
byId("project-title").textContent = title;
for (const [index, author] of project.authors.entries()) {
  const block = create("span", "author-block");
  const name = create(author.url ? "a" : "span", "", author.name);
  if (author.url) name.href = author.url;
  block.append(name, create("sup", "", author.affiliation));
  if (index < project.authors.length - 1) block.append(", ");
  byId("authors").append(block, " ");
}
for (const [index, affiliation] of project.affiliations.entries()) {
  const block = create("span", "author-block");
  block.append(create("sup", "", affiliation.number), affiliation.name);
  if (index < project.affiliations.length - 1) block.append(", ");
  byId("affiliations").append(block, " ");
}
for (const resource of project.resources) {
  const wrapper = create("span", "link-block");
  const link = create("a", "external-link button is-normal is-rounded is-dark");
  const icon = create("span", "icon");
  icon.setAttribute("aria-hidden", "true");
  icon.append(create("i", resource.icon));
  link.append(icon, create("span", "", resource.label));
  if (resource.url) {
    link.href = resource.url;
    if (resource.label === "Paper" || resource.label === "Code") {
      const footerLink = create("a", "icon-link");
      footerLink.href = resource.url;
      footerLink.setAttribute("aria-label", resource.label);
      footerLink.append(create("i", resource.icon));
      byId("footer-links").append(footerLink, " ");
    }
  } else {
    link.setAttribute("aria-disabled", "true");
  }
  wrapper.append(link);
  byId("resources").append(wrapper, " ");
}

if (project.resources.some(resource => !resource.url)) {
  byId("resources").append(create("span", "is-inline-block", "(Coming soon)"));
}

byId("teaser").append(media(project.teaser, { autoplay: true }));

byId("abstract").append(...project.abstract.map((paragraph) => create("p", "", paragraph)));
byId("method-text").textContent = project.method.description;
byId("method-media").append(media(project.method));

byId("bibtex").textContent = project.bibtex || "BibTeX citation to be added.";

