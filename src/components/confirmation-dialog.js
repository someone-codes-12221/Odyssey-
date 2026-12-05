import { escapeHTML } from "../utils/dom.js";

export function confirmAction({ title = "Are you sure?", message = "", confirmLabel = "Continue", cancelLabel = "Cancel", danger = false, details = [] } = {}) {
  if (typeof HTMLDialogElement === "undefined") return Promise.resolve(window.confirm(title + "\n\n" + message));
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "odyssey-dialog";
    const detailMarkup = details.length
      ? '<ul class="dialog-duplicates">' + details.map((item) => '<li><strong>' + escapeHTML(item.title) + '</strong><span>' + escapeHTML(item.kindLabel || item.kind) + '</span></li>').join("") + '</ul>'
      : "";
    dialog.innerHTML = '<div class="dialog-inner"><p class="eyebrow">ODYSSEY · CONFIRMATION</p><h2>' + escapeHTML(title) + '</h2><p class="dialog-message">' + escapeHTML(message) + '</p>' + detailMarkup +
      '<form method="dialog" class="dialog-actions"><button class="button dialog-cancel" value="cancel">' + escapeHTML(cancelLabel) + '</button><button class="button ' + (danger ? "button-danger" : "button-dark") + '" value="confirm">' + escapeHTML(confirmLabel) + '</button></form></div>';
    document.body.append(dialog);
    let settled = false;
    const finish = (accepted) => {
      if (settled) return;
      settled = true;
      dialog.remove();
      resolve(accepted);
    };
    dialog.addEventListener("close", () => finish(dialog.returnValue === "confirm"));
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close("cancel");
    });
    dialog.addEventListener("cancel", () => finish(false));
    dialog.showModal();
  });
}
