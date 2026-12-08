import { getCustomization, getCustomizationDefaults, saveCustomization, resetCustomization, CATEGORIES } from "../modules/customization/customization.service.js";
import { escapeHTML } from "../utils/dom.js";

const labels={movie:"Movies",tv:"TV Shows",anime:"Anime",book:"Books",manga:"Manga",game:"Video Games"};
const options=(values,current)=>values.map(v=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+v[0].toUpperCase()+v.slice(1)+'</option>').join("");
export function renderCustomization(){
 return '<div class="page page-customization"><section class="page-intro"><p class="eyebrow">MAKE IT YOURS</p><div class="page-title-row"><h1 class="page-title">Customization studio<span class="accent-period">.</span></h1><span class="page-index">PHASE 08</span></div><p class="page-lede">Shape the way your archive looks, one detail at a time.</p></section><div class="custom-studio-grid"><nav class="custom-nav" aria-label="Customization sections"><a href="#custom-appearance">Appearance</a><a href="#custom-library">Library layout</a><a href="#custom-artwork">Category artwork</a><a href="#custom-type">Typography</a></nav><div class="custom-workspace"><section id="custom-appearance" class="custom-panel"><p class="eyebrow">01 / ATMOSPHERE</p><h2>Choose your palette.</h2><div class="custom-fields"><label>Theme<select data-pref="palette">'+options(["paper","midnight","forest","clay"],"paper")+'</select></label><label>Accent<select data-pref="accent">'+options(["copper","blue","violet","moss","rose"],"copper")+'</select></label><label>Visual density<select data-pref="density">'+options(["compact","comfortable","spacious"],"comfortable")+'</select></label></div></section><section id="custom-library" class="custom-panel"><p class="eyebrow">02 / THE ARCHIVE</p><h2>Library presentation.</h2><div class="custom-fields"><label>Layout<select data-pref="layout">'+options(["grid","list","compact"],"grid")+'</select></label><label>Grid columns<select data-pref="columns">'+options(["2","3","4","5","6"],"3")+'</select></label></div><div class="custom-checks">'+["title","rating","progress","status","year"].map(k=>'<label><input type="checkbox" data-info="'+k+'" checked> Show '+k+'</label>').join("")+'</div></section><section id="custom-artwork" class="custom-panel"><p class="eyebrow">03 / SIX PERSONAL ARCHIVES</p><h2>Give each category its own look.</h2><label class="category-select">Category<select id="custom-category">'+options(CATEGORIES,"movie")+'</select></label><div class="custom-fields" id="category-fields"></div><div class="custom-preview" id="custom-preview"><div class="custom-preview-art"></div><div><strong>Artwork preview</strong><p>Your selected presentation appears here.</p></div></div></section><section id="custom-type" class="custom-panel"><p class="eyebrow">04 / READING THE ARCHIVE</p><h2>Typography.</h2><div class="custom-fields"><label>Heading style<select data-pref="headingFont">'+options(["editorial","system"],"editorial")+'</select></label><label>Body style<select data-pref="bodyFont">'+options(["system","editorial"],"system")+'</select></label><label>Reading size<select data-pref="readingSize">'+options(["small","normal","large"],"normal")+'</select></label><label>Heading scale<select data-pref="headingScale">'+options(["small","normal","large"],"normal")+'</select></label></div></section><div class="custom-actions"><button class="button button-outline" id="custom-cancel" type="button">Cancel changes</button><button class="button button-outline" id="custom-reset" type="button">Reset all</button><button class="button button-dark" id="custom-apply" type="button">Apply changes</button></div><p id="custom-status" class="settings-save-status" role="status" aria-live="polite">Changes are a preview until applied.</p></div></div></div>';
}
export function mountCustomization(root){
 const original=getCustomization(); let draft=structuredClone(original); let kind="movie";
 const $=s=>root.querySelector(s), status=$("#custom-status"), fields=$("#category-fields"), preview=$("#custom-preview");
 const renderCategory=()=>{
  const c=draft.categories[kind];
  fields.innerHTML='<label>Artwork proportion<select data-cat="ratio">'+options(["portrait","landscape","square","original"],c.ratio)+'</select></label><label>Artwork shape<select data-cat="shape">'+options(["rectangle","rounded","soft","square","circle"],c.shape)+'</select></label><label>Image fit<select data-cat="fit">'+options(["cover","contain"],c.fit)+'</select></label><label>Category layout<select data-cat="layout">'+options(["grid","list","compact"],c.layout)+'</select></label><label>Artwork size<select data-cat="size">'+options(["small","medium","large"],c.size)+'</select></label>';
 };
 const paint=()=>{
  root.querySelectorAll("[data-pref]").forEach(el=>el.value=draft[el.dataset.pref]);
  root.querySelectorAll("[data-info]").forEach(el=>el.checked=draft.cardInfo[el.dataset.info]);
  $("#custom-category").value=kind; renderCategory();
  const c=draft.categories[kind]; preview.dataset.ratio=c.ratio;preview.dataset.shape=c.shape;preview.dataset.fit=c.fit;preview.dataset.size=c.size;
  preview.querySelector(".custom-preview-art").textContent=labels[kind];
  root.dataset.previewPalette=draft.palette;
 };
 const change=()=>{
  root.querySelectorAll("[data-pref]").forEach(el=>draft[el.dataset.pref]=el.dataset.pref==="columns"?Number(el.value):el.value);
  root.querySelectorAll("[data-info]").forEach(el=>draft.cardInfo[el.dataset.info]=el.checked);
  root.querySelectorAll("[data-cat]").forEach(el=>draft.categories[kind][el.dataset.cat]=el.value);
  paint();
 };
 root.addEventListener("change",e=>{
  if(e.target.id==="custom-category"){change();kind=e.target.value;renderCategory();paint();return;}
  if(e.target.matches("[data-pref],[data-info],[data-cat]")){change();status.textContent="Preview updated. Apply to save.";}
 });
 $("#custom-apply").addEventListener("click",async()=>{try{await saveCustomization(draft);status.textContent="Your customization is saved."; }catch(e){status.textContent="Could not save: "+e.message;}});
 $("#custom-cancel").addEventListener("click",()=>{draft=structuredClone(getCustomization());paint();status.textContent="Unsaved changes cancelled.";});
 $("#custom-reset").addEventListener("click",()=>{draft=getCustomizationDefaults();kind="movie";paint();status.textContent="Defaults loaded. Apply to save them.";});
 paint(); return ()=>{};
}
