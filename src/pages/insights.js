import { renderEmptyState } from "../components/empty-state.js";

export function renderInsights() {
  return '<div class="page page-insights">' +
    '<section class="page-intro"><p class="eyebrow">PATTERNS IN YOUR PATH</p><div class="page-title-row"><h1 id="page-title" class="page-title">Insights<span class="accent-period">.</span></h1><span class="page-index">05 — REFLECTION</span></div><p class="page-lede">A quiet look back at what you explore, return to and remember.</p></section>' +
    '<section class="insight-preview"><div class="insight-preview-top"><span>YOUR YEAR, IN STORIES</span><span>AN EMPTY CANVAS</span></div><div class="insight-preview-main"><div class="insight-big-mark">✳</div><p>THE SHAPE OF<br><em>YOUR CURIOSITY.</em></p><div class="insight-axis"><span>01</span><span>02</span><span>03</span><span>04</span><span>05</span></div></div></section>' +
    renderEmptyState({ eyebrow: "NOTHING TO MEASURE — YET", title: "The story comes first.", description: "Your insights will take shape naturally as your archive grows. No made-up numbers, just patterns drawn from your own history.", actionHref: "#/add", actionLabel: "Add your first entry" }) +
  '</div>';
}
