import { escapeHTML } from "../utils/dom.js";

export function renderEmptyState(options = {}) {
  const eyebrow = escapeHTML(options.eyebrow || "THE ARCHIVE IS OPEN");
  const title = escapeHTML(options.title || "A place for what stays.");
  const description = escapeHTML(options.description || "Your next experience can begin here.");
  const action = options.actionHref
    ? '<a class="text-link" href="' + escapeHTML(options.actionHref) + '">' + escapeHTML(options.actionLabel || "Explore ODYSSEY") + '<span aria-hidden="true">↗</span></a>'
    : "";
  return '<section class="empty-state" aria-labelledby="empty-state-title">' +
    '<div class="empty-art" aria-hidden="true"><span class="empty-orbit orbit-one"></span><span class="empty-orbit orbit-two"></span><span class="empty-star">✣</span></div>' +
    '<div class="empty-copy"><p class="eyebrow">' + eyebrow + '</p><h2 id="empty-state-title">' + title + '</h2><p class="body-copy">' + description + '</p>' + action + '</div>' +
    '</section>';
}
