import { getSetting, saveSetting } from "../library/library.repository.js";

export const CATEGORIES = Object.freeze(["movie","tv","anime","book","manga","game"]);
const DEFAULTS = Object.freeze({
  version: 1, palette: "paper", accent: "copper", density: "comfortable",
  layout: "grid", columns: 3, headingFont: "editorial", bodyFont: "system",
  readingSize: "normal", headingScale: "normal",
  cardInfo: { title: true, rating: true, progress: true, status: true, year: true },
  categories: {
    movie: { ratio:"portrait", shape:"rounded", fit:"cover", layout:"grid", size:"medium" },
    tv: { ratio:"portrait", shape:"rounded", fit:"cover", layout:"grid", size:"medium" },
    anime: { ratio:"portrait", shape:"rounded", fit:"cover", layout:"grid", size:"medium" },
    book: { ratio:"portrait", shape:"soft", fit:"contain", layout:"grid", size:"medium" },
    manga: { ratio:"portrait", shape:"rounded", fit:"contain", layout:"grid", size:"medium" },
    game: { ratio:"landscape", shape:"rounded", fit:"cover", layout:"grid", size:"medium" }
  }
});
const palettes = ["paper","midnight","forest","clay"];
const accents = ["copper","blue","violet","moss","rose"];
const choices = {
  ratio:["portrait","landscape","square","original"],
  shape:["rectangle","rounded","soft","square","circle"],
  fit:["cover","contain"], layout:["grid","list","compact"], size:["small","medium","large"]
};
const safe = (v, allowed, fallback) => allowed.includes(v) ? v : fallback;
function normalize(raw) {
  const value = raw && typeof raw === "object" ? raw : {};
  const categories = {};
  for (const kind of CATEGORIES) {
    const src = value.categories?.[kind] || {};
    const base = DEFAULTS.categories[kind];
    categories[kind] = {
      ratio:safe(src.ratio,choices.ratio,base.ratio),
      shape:safe(src.shape,choices.shape,base.shape),
      fit:safe(src.fit,choices.fit,base.fit),
      layout:safe(src.layout,choices.layout,base.layout),
      size:safe(src.size,choices.size,base.size)
    };
  }
  const info = value.cardInfo || {};
  return {
    version:1, palette:safe(value.palette,palettes,"paper"),
    accent:safe(value.accent,accents,"copper"),
    density:safe(value.density,["compact","comfortable","spacious"],"comfortable"),
    layout:safe(value.layout,choices.layout,"grid"),
    columns:Math.min(6,Math.max(2,Number(value.columns)||3)),
    headingFont:safe(value.headingFont,["editorial","system"],"editorial"),
    bodyFont:safe(value.bodyFont,["system","editorial"],"system"),
    readingSize:safe(value.readingSize,["small","normal","large"],"normal"),
    headingScale:safe(value.headingScale,["small","normal","large"],"normal"),
    cardInfo:{title:info.title!==false,rating:info.rating!==false,progress:info.progress!==false,status:info.status!==false,year:info.year!==false},
    categories
  };
}
let current = normalize(DEFAULTS);
export function getCustomizationDefaults(){ return normalize(DEFAULTS); }
export function getCustomization(){ return normalize(current); }
export function applyCustomization(value) {
  current = normalize(value);
  const root=document.documentElement;
  root.dataset.palette=current.palette;
  root.dataset.accent=current.accent;
  root.dataset.density=current.density;
  root.dataset.headingFont=current.headingFont;
  root.dataset.bodyFont=current.bodyFont;
  root.dataset.readingSize=current.readingSize;
  root.dataset.headingScale=current.headingScale;
  window.dispatchEvent(new CustomEvent("odyssey:customization-changed",{detail:{preferences:current}}));
  return current;
}
export async function initializeCustomization(){
  try { const saved=await getSetting("customization.v1"); applyCustomization(saved?.value || DEFAULTS); }
  catch { applyCustomization(DEFAULTS); }
  return current;
}
export async function saveCustomization(value){
  const next=normalize(value);
  await saveSetting("customization.v1",next);
  applyCustomization(next);
  return next;
}
export async function resetCustomization(){ return saveCustomization(DEFAULTS); }
