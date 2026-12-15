/* Rodimons trade calculator — powered by the limiteds already loaded by /catalog. */
(function () {
  "use strict";

  var CACHE_KEY = "rodix-limiteds-cache";
  var MAX_PER_SIDE = 4;
  var items = [];
  var offer = [];
  var request = [];
  var activeSide = "offer";
  var CLICK_MODE_IDLE = "CLICK_MODE_IDLE";
  var CLICK_MODE_ITEM_PICK = "CLICK_MODE_ITEM_PICK";
  var uiInputMode = CLICK_MODE_IDLE;
  var selectedSlot = null;
  var lastModifiedSlot = { offer: 0, request: 0 };
  var search = document.getElementById("trade_calculator_page_search_textbox");
  var results = document.querySelector(".mix_container[data-ref='mix_container']");
  var topPagination = document.getElementById("pagination_control_top");
  var bottomPagination = document.getElementById("pagination_control_bottom");
  var offerSlots = document.getElementById("offer_items");
  var requestSlots = document.getElementById("request_items");
  var offerRobux = document.getElementById("offer_robux_textbox");
  var requestRobux = document.getElementById("request_robux_textbox");

  if (!search || !results || !offerSlots || !requestSlots) return;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function fmt(value) {
    return (Number(value) || 0).toLocaleString("en-US");
  }
  function itemImage(item) {
    if (!item || typeof item.image !== "string" || !item.image) return "";
    return "/api/rodix/" + item.image.replace(/^\/+/, "");
  }
  function readCache() {
    try {
      var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.items)) {
        items = cached.items.filter(function (item) {
          return item && item.isLimited === true && item.id != null;
        });
        renderResults();
        setStatus(items.length
          ? "Loaded " + fmt(items.length) + " Rodix limiteds from the catalog."
          : "No Rodix limiteds were found in the shared catalog yet.");
        return true;
      }
    } catch (error) {
      console.warn("Could not read the shared Rodix limiteds cache:", error);
    }
    items = [];
    renderResults();
    setStatus("Visit the Rodix catalog once to load its limiteds here.");
    return false;
  }
  function setStatus(message) {
    var status = document.getElementById("rodimons-trade-status");
    if (status) status.textContent = message;
  }
  function selectedIds() {
    return new Set(offer.concat(request).filter(Boolean).map(function (item) { return String(item.id); }));
  }
  function renderResults() {
    var query = (search.value || "").trim().toLowerCase();
    results.replaceChildren();
    results.classList.add("rodimons-trade-results");
    var visible = items.filter(function (item) {
      return !query || String(item.name || "").toLowerCase().includes(query);
    });
    if (!items.length) {
      results.appendChild(el("div", "rodimons-trade-empty", "Here's what I have will appear here after the Rodix catalog has loaded."));
      return;
    }
    if (!visible.length) {
      results.appendChild(el("div", "rodimons-trade-empty", "No Rodix limiteds match your search."));
      return;
    }
    var alreadyAdded = selectedIds();
    visible.slice(0, 240).forEach(function (item) {
      var card = el("div", "rodimons-trade-item-card");
      var image = el("img", "rodimons-trade-item-image");
      image.alt = item.name || "Rodix limited";
      image.loading = "lazy";
      image.src = itemImage(item);
      image.onerror = function () { this.style.visibility = "hidden"; };
      var info = el("div", "rodimons-trade-item-info");
      var itemName = el("a", "rodimons-trade-item-name", item.name || ("Item " + item.id));
      itemName.href = "/item/" + encodeURIComponent(item.id);
      itemName.target = "_top";
      itemName.style.color = "inherit";
      itemName.style.textDecoration = "none";
      info.appendChild(itemName);
      var stats = el("div", "rodimons-trade-item-stats",
        "RAP: " + fmt(item.rap) + " · Quantity: " + fmt(item.totalQuantity) + " · Resales: " + fmt(item.resaleCount));
      info.appendChild(stats);
      var actions = el("div", "rodimons-trade-item-actions");
      var target = activeSide === "offer" ? offer : request;
      var button = el("button", "btn btn-sm " + (activeSide === "offer" ? "btn-flat-light-blue-sm" : "btn-flat-dark-gray-sm"),
        activeSide === "offer" ? "Add to Offer" : "Add to Request");
      button.type = "button";
      button.disabled = alreadyAdded.has(String(item.id)) || target.filter(Boolean).length >= MAX_PER_SIDE;
      button.addEventListener("click", function (event) { event.stopPropagation(); addItem(item, activeSide); });
      card.addEventListener("click", function (event) {
        if (event.target.closest("a, button")) return;
        addItem(item, activeSide);
      });
      card.style.cursor = "pointer";
      actions.appendChild(button);
      card.append(image, info, actions);
      results.appendChild(card);
    });
    if (visible.length > 240) {
      results.appendChild(el("div", "rodimons-trade-empty", "Showing the first 240 matches. Search by name to narrow the list."));
    }
  }
  function addItem(item, side, slotIndex) {
    var targetSide = side || activeSide;
    var target = targetSide === "offer" ? offer : request;
    var index = Number.isInteger(slotIndex) ? slotIndex : null;
    if (uiInputMode === CLICK_MODE_ITEM_PICK && selectedSlot) {
      targetSide = selectedSlot.side;
      target = targetSide === "offer" ? offer : request;
      index = selectedSlot.index;
    }
    if (offer.concat(request).filter(Boolean).some(function (entry) { return String(entry.id) === String(item.id); })) return;
    if (index === null) {
      var start = lastModifiedSlot[targetSide] % MAX_PER_SIDE;
      for (var offset = 0; offset < MAX_PER_SIDE; offset++) {
        var candidate = (start + offset) % MAX_PER_SIDE;
        if (!target[candidate]) { index = candidate; break; }
      }
      if (index < 0) {
        setStatus("Each side can hold up to " + MAX_PER_SIDE + " limiteds. Select an empty slot first.");
        return;
      }
    }
    if (index < 0 || index >= MAX_PER_SIDE) return;
    target[index] = item;
    lastModifiedSlot[targetSide] = index;
    selectedSlot = null;
    uiInputMode = CLICK_MODE_IDLE;
    activeSide = targetSide;
    renderSlots();
    renderTotals();
    renderResults();
  }
  function removeItem(side, index) {
    (side === "offer" ? offer : request)[index] = null;
    lastModifiedSlot[side] = index;
    if (selectedSlot && selectedSlot.side === side && selectedSlot.index === index) {
      selectedSlot = null;
      uiInputMode = CLICK_MODE_IDLE;
    }
    renderSlots();
    renderTotals();
    renderResults();
  }
  function selectSlot(side, index) {
    selectedSlot = { side: side, index: index };
    uiInputMode = CLICK_MODE_ITEM_PICK;
    activeSide = side;
    renderSlots();
    renderResults();
    setStatus("Choose a Rodix limited below for the highlighted " + (side === "offer" ? "Offer" : "Request") + " slot.");
  }
  function renderSlots() {
    [[offerSlots, offer, "offer"], [requestSlots, request, "request"]].forEach(function (group) {
      var container = group[0], selected = group[1], side = group[2];
      Array.from(container.querySelectorAll(".trade-item")).forEach(function (slot, index) {
        var item = selected[index];
        var isSelected = selectedSlot && selectedSlot.side === side && selectedSlot.index === index;
        slot.classList.add("rodimons-trade-slot");
        slot.replaceChildren();
        slot.setAttribute("role", "button");
        slot.setAttribute("tabindex", "0");
        slot.setAttribute("aria-label", item ? item.name : (isSelected ? "Selecting item for " + side : "Select empty " + side + " slot"));
        if (!item) {
          if (isSelected) {
            var target = el("img", "rodimons-trade-select-overlay");
            target.src = "https://www.rolimons.com/images/item_select.png";
            target.alt = "Select item";
            slot.appendChild(target);
          } else {
            slot.appendChild(el("div", "rodimons-trade-slot-empty", "+ Select slot"));
          }
          return;
        }
        var image = el("img", "trade-item-img shadow-sm m-0");
        image.src = itemImage(item);
        image.alt = item.name || "Rodix limited";
        image.onerror = function () { this.style.visibility = "hidden"; };
        var name = el("div", "rodimons-trade-slot-name", item.name || ("Item " + item.id));
        var rap = el("div", "rodimons-trade-slot-rap", "RAP " + fmt(item.rap));
        var remove = el("img", "rodimons-trade-slot-remove");
        remove.src = "https://www.rolimons.com/images/item_remove.png";
        remove.alt = "Remove item";
        remove.setAttribute("role", "button");
        remove.setAttribute("tabindex", "0");
        remove.setAttribute("aria-label", "Remove " + (item.name || "item"));
        remove.addEventListener("click", function (event) {
          event.stopPropagation();
          removeItem(side, index);
        });
        remove.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            removeItem(side, index);
          }
        });
        slot.append(image, name, rap, remove);
      });
    });
  }
  [offerSlots, requestSlots].forEach(function (container, sideIndex) {
    var side = sideIndex === 0 ? "offer" : "request";
    container.addEventListener("click", function (event) {
      if (event.target.closest(".rodimons-trade-slot-remove")) return;
      var slot = event.target.closest(".trade-item");
      if (!slot) return;
      var absoluteIndex = Number(slot.getAttribute("data-item-slot"));
      var index = Number.isFinite(absoluteIndex)
        ? (side === "offer" ? absoluteIndex : absoluteIndex - 4)
        : Array.prototype.indexOf.call(container.querySelectorAll(".trade-item"), slot);
      if (index >= 0 && index < MAX_PER_SIDE) selectSlot(side, index);
    });
    container.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      var slot = event.target.closest(".trade-item");
      if (!slot) return;
      event.preventDefault();
      slot.click();
    });
  });
  function renderTotals() {
    var offerRap = offer.filter(Boolean).reduce(function (sum, item) { return sum + (Number(item.rap) || 0); }, 0);
    var requestRap = request.filter(Boolean).reduce(function (sum, item) { return sum + (Number(item.rap) || 0); }, 0);
    var offerCash = Math.max(0, Number((offerRobux && offerRobux.value || "0").replace(/[^0-9]/g, "")) || 0);
    var requestCash = Math.max(0, Number((requestRobux && requestRobux.value || "0").replace(/[^0-9]/g, "")) || 0);
    var offerTotal = offerRap + offerCash;
    var requestTotal = requestRap + requestCash;
    var offerRapNode = document.getElementById("offer_rap_total_textbox");
    var requestRapNode = document.getElementById("request_rap_total_textbox");
    if (offerRapNode) offerRapNode.textContent = fmt(offerRap);
    if (requestRapNode) requestRapNode.textContent = fmt(requestRap);
    var delta = document.getElementById("trade_delta_card");
    if (delta) {
      delta.classList.remove("trade-delta-empty");
      delta.replaceChildren();
      var diff = requestTotal - offerTotal;
      var title = diff > 0 ? "You gain" : diff < 0 ? "You lose" : "Trade is even";
      delta.appendChild(el("div", "rodimons-trade-delta-title", title));
      delta.appendChild(el("div", "rodimons-trade-delta-number " + (diff > 0 ? "text-success" : diff < 0 ? "text-danger" : ""), (diff > 0 ? "+" : "") + fmt(diff) + " RAP"));
      delta.appendChild(el("div", "small text-muted", "Including Robux"));
    }
  }

  var style = el("style");
  style.textContent = [
    ".rodimons-trade-results{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;min-height:180px}",
    ".rodimons-trade-item-card{display:flex;align-items:center;gap:10px;background:#30363c;padding:10px;border:1px solid #444b52;min-width:0}",
    ".rodimons-trade-item-image{width:64px;height:64px;object-fit:contain;flex:0 0 64px}",
    ".rodimons-trade-item-info{min-width:0;flex:1}",
    ".rodimons-trade-item-name{color:#eee;font-weight:600;overflow-wrap:anywhere}",
    ".rodimons-trade-item-name:hover{text-decoration:underline!important;color:#fff!important}",
    ".rodimons-trade-item-stats{color:#aaa;font-size:11px;margin-top:4px}",
    ".rodimons-trade-item-actions{display:flex;flex-direction:column;gap:5px}",
    ".rodimons-trade-item-actions button{font-size:11px;white-space:nowrap}",
    ".rodimons-trade-empty{color:#bbb;padding:24px;text-align:center;grid-column:1/-1}",
    ".rodimons-trade-slot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:150px;padding:8px;background:#252a2f;border:1px dashed #59616a;overflow:hidden;cursor:pointer;transition:all .15s ease}",
    ".rodimons-trade-slot:hover{background:#343a40;border-color:#87939e}",
    ".rodimons-trade-slot .trade-item-img{width:100px;height:100px;object-fit:contain}",
    ".rodimons-trade-slot-empty{color:#89929b;font-size:12px}",
    ".rodimons-trade-select-overlay{display:block;width:100%;height:100%;min-height:110px;object-fit:contain;pointer-events:none}",
    ".rodimons-trade-slot-name{color:#eee;font-size:11px;text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".rodimons-trade-slot-rap{color:#aaa;font-size:11px}",
    ".rodimons-trade-slot-remove{display:none;position:absolute;inset:0;width:100%;height:100%;padding:12px;object-fit:contain;cursor:pointer}",
    ".rodimons-trade-slot:has(.trade-item-img):hover .trade-item-img,.rodimons-trade-slot:has(.trade-item-img):hover .rodimons-trade-slot-name,.rodimons-trade-slot:has(.trade-item-img):hover .rodimons-trade-slot-rap{display:none}",
    ".rodimons-trade-slot:has(.trade-item-img):hover .rodimons-trade-slot-remove{display:block}",
    ".rodimons-trade-side-switch{display:flex;gap:8px;margin:12px 0}",
    ".rodimons-trade-side-switch button{flex:1}",
    ".rodimons-trade-delta-title{font-weight:600;color:#ddd}",
    ".rodimons-trade-delta-number{font-size:20px;font-weight:700}",
    "@media(max-width:600px){.rodimons-trade-item-card{flex-wrap:wrap}.rodimons-trade-item-actions{width:100%;flex-direction:row}.rodimons-trade-item-actions button{flex:1}}"
  ].join("\n");
  document.head.appendChild(style);

  // Match the compact site navbar shown in the reference: Trading, Catalog, Players only.
  var navbarItems = document.querySelector("#navbarSupportedContent .main-navbar-ul");
  if (navbarItems) {
    Array.from(navbarItems.children).forEach(function (entry) {
      var keep = entry.querySelector("#navbarTradingDropdown, #navbarCatalogDropdown, #navbarPlayersDropdown");
      if (!keep) entry.remove();
    });
    navbarItems.style.width = "100%";
    navbarItems.style.justifyContent = "center";
    navbarItems.style.alignItems = "center";
    navbarItems.style.gap = "18px";
    navbarItems.style.flexWrap = "nowrap";
  }

  document.querySelectorAll(".mix_item").forEach(function (node) { node.remove(); });
  [topPagination, bottomPagination].forEach(function (node) { if (node) node.style.display = "none"; });
  var sourceSelect = document.getElementById("inventory-source-select");
  if (sourceSelect) sourceSelect.closest("#inventory-controls-container").style.display = "none";

  var toolbar = document.querySelector(".item-picker-toolbar");
  var heading = el("div", "text-light font-weight-bold mb-1", "Here's what I have");
  heading.style.fontSize = "18px";
  var subheading = el("div", "small text-muted mb-2", "These are the limiteds loaded from the Rodix catalog.");
  var status = el("div", "small text-muted mb-2");
  status.id = "rodimons-trade-status";
  var switcher = el("div", "rodimons-trade-side-switch");
  var offerButton = el("button", "btn btn-sm btn-flat-light-blue-sm", "Add to Offer");
  var requestButton = el("button", "btn btn-sm btn-flat-dark-gray-sm", "Add to Request");
  offerButton.type = requestButton.type = "button";
  offerButton.addEventListener("click", function () {
    activeSide = "offer";
    offerButton.classList.add("active");
    requestButton.classList.remove("active");
    setStatus("Selected side: Offer. Use the item buttons below to add limiteds.");
    renderResults();
  });
  requestButton.addEventListener("click", function () {
    activeSide = "request";
    requestButton.classList.add("active");
    offerButton.classList.remove("active");
    setStatus("Selected side: Request. Use the item buttons below to add limiteds.");
    renderResults();
  });
  offerButton.classList.add("active");
  switcher.append(offerButton, requestButton);
  if (toolbar) {
    var firstRow = toolbar.querySelector("#inventory-controls-container");
    if (firstRow) firstRow.insertAdjacentElement("afterend", heading);
    else toolbar.prepend(heading);
    heading.insertAdjacentElement("afterend", subheading);
    subheading.insertAdjacentElement("afterend", status);
    status.insertAdjacentElement("afterend", switcher);
  } else {
    var searchWrap = search.closest(".col-12");
    if (searchWrap && searchWrap.parentNode) {
      searchWrap.parentNode.insertBefore(heading, searchWrap);
      heading.insertAdjacentElement("afterend", subheading);
      subheading.insertAdjacentElement("afterend", status);
      status.insertAdjacentElement("afterend", switcher);
    }
  }
  // Also allow choosing a default side; both per-card add buttons remain available.
  var searchClear = document.getElementById("trade_calculator_page_search_textbox_clear");
  search.addEventListener("input", renderResults);
  if (searchClear) searchClear.addEventListener("click", function (event) {
    event.preventDefault();
    search.value = "";
    renderResults();
    search.focus();
  });
  [offerRobux, requestRobux].forEach(function (input) {
    if (!input) return;
    input.addEventListener("input", function () {
      this.value = this.value.replace(/[^0-9]/g, "").slice(0, 9);
      renderTotals();
    });
  });
  window.addEventListener("rodix-limiteds-ready", function (event) {
    if (event.detail && Array.isArray(event.detail)) {
      items = event.detail.filter(function (item) { return item && item.isLimited === true; });
      renderResults();
      setStatus("Loaded " + fmt(items.length) + " Rodix limiteds from the catalog.");
    }
  });
  window.addEventListener("storage", function (event) {
    if (event.key === CACHE_KEY) readCache();
  });

  renderSlots();
  renderTotals();
  readCache();
})();
