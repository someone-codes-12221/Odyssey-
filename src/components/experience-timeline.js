import { escapeHTML } from "../utils/dom.js";
import { getMediaType, getMediaStatus } from "../utils/media.js";

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function progressDescription(change) {
  if (!change || !Object.keys(change).length) return "No progress change recorded";
  return Object.entries(change).map(([key, values]) => {
    const label = key.replace(/([A-Z])/g, " $1").toLowerCase();
    return label + ": " + (values.from ?? "—") + " → " + (values.to ?? "—");
  }).join(" · ");
}

function eventFromLog(log) {
  const detail = log.detail || {};
  if (log.type === "session") {
    const type = detail.sessionType || "session";
    const title = ({
      viewing: "Film viewing recorded",
      rewatch: "Rewatch recorded",
      episode: "Episode session recorded",
      reading: "Reading session recorded",
      chapter: "Manga reading session recorded",
      gameplay: "Gameplay session recorded"
    })[type] || "Experience session recorded";
    const changes = progressDescription(detail.progressChange);
    const duration = detail.durationMinutes ? "Duration: " + detail.durationMinutes + " min" : "";
    return { occurredAt: log.occurredAt, title, body: [changes, duration].filter(Boolean).join(" · "), note: detail.note, detail };
  }
  if (log.type === "progress-updated") return {
    occurredAt: log.occurredAt, title: "Progress updated",
    body: progressDescription(detail.progressChange), detail
  };
  if (log.type === "journal-updated") return {
    occurredAt: log.occurredAt, title: "Journal updated",
    body: (detail.fields || []).map((field) => field.replace(/([A-Z])/g, " $1").toLowerCase()).join(", "),
    detail
  };
  if (log.type === "updated") return {
    occurredAt: log.occurredAt, title: "Archive entry updated",
    body: "Saved changes to this entry", detail
  };
  if (log.type === "favorite-changed") return {
    occurredAt: log.occurredAt,
    title: detail.isFavorite ? "Added to favourites" : "Removed from favourites",
    body: "", detail
  };
  return null;
}

export function buildTimelineEvents(record, logs = []) {
  const entry = record.entry;
  const events = [];
  if (entry.addedAt) events.push({
    occurredAt: entry.addedAt, title: "Added to your archive",
    body: getMediaType(record.mediaItem.kind).label, key: "created"
  });
  (entry.statusHistory || []).forEach((item, index) => {
    if (index === 0 && item.changedAt === entry.addedAt) return;
    events.push({
      occurredAt: item.changedAt,
      title: "Status changed · " + getMediaStatus(item.status).label,
      body: "Your archive status was updated", key: "status-" + index
    });
  });
  (entry.completionHistory || []).forEach((date, index) => {
    const represented = (entry.statusHistory || []).some((item, statusIndex) =>
      statusIndex > 0 && item.status === "COMPLETED" && item.changedAt === date
    );
    if (!represented) events.push({
      occurredAt: date, title: "Marked completed",
      body: "Completion recorded in your archive", key: "complete-" + index
    });
  });
  logs.forEach((log) => {
    const event = eventFromLog(log);
    if (event) events.push({ ...event, key: log.id });
  });
  return events.filter((event) => event.occurredAt && !Number.isNaN(new Date(event.occurredAt).getTime()))
    .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));
}

export function renderExperienceTimeline(record, logs = []) {
  const events = buildTimelineEvents(record, logs);
  if (!events.length) return '<div class="timeline-empty">No history has been recorded yet.</div>';
  return '<ol class="experience-timeline">' + events.map((event) =>
    '<li class="timeline-event"><span class="timeline-marker" aria-hidden="true"></span><div class="timeline-event-content">' +
    '<time datetime="' + escapeHTML(event.occurredAt) + '">' + escapeHTML(dateLabel(event.occurredAt)) + '</time>' +
    '<strong>' + escapeHTML(event.title) + '</strong>' +
    (event.body ? '<p>' + escapeHTML(event.body) + '</p>' : '') +
    (event.note ? '<p class="timeline-note">' + escapeHTML(event.note) + '</p>' : '') +
    (event.detail?.previousProgress || event.detail?.newProgress
      ? '<details class="timeline-details"><summary>Inspect progress snapshot</summary><p>Before: ' + escapeHTML(JSON.stringify(event.detail.previousProgress || {})) +
        '</p><p>After: ' + escapeHTML(JSON.stringify(event.detail.newProgress || {})) + '</p></details>' : '') +
    '</div></li>'
  ).join("") + '</ol>';
}
