(function () {
  "use strict";

  const DATA = window.CRAFTY_COOKIE_DATA;
  if (!DATA) return;

  const state = {
    category: "all",
    quickFilter: "none",
    query: "",
    showAllInAllTab: false,
    galleryGroup: "all",
    lightboxIndex: -1,
    activeGalleryItems: DATA.gallery.slice()
  };

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Mobile menu drawer
  const navToggle = $("#navToggle");
  const mobileNav = $("#mobileNav");
  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!open));
      mobileNav.hidden = open;
    });
    mobileNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navToggle.setAttribute("aria-expanded", "false");
        mobileNav.hidden = true;
      });
    });
  }

  // Render category tabs
  const tabsEl = $("#categoryTabs");
  function renderCategoryTabs() {
    if (!tabsEl) return;
    tabsEl.innerHTML = DATA.categories
      .map((cat) => {
        const count =
          cat.id === "all"
            ? DATA.products.length
            : DATA.products.filter((p) => p.category === cat.id).length;
        const active = state.category === cat.id;
        return `<button type="button" class="cat-tab${active ? " is-active" : ""}" role="tab" aria-selected="${active}" data-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.label)} <span>(${count})</span></button>`;
      })
      .join("");
  }

  if (tabsEl) {
    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.getAttribute("data-cat");
      if (state.category !== "all") {
        state.showAllInAllTab = true;
      }
      renderCategoryTabs();
      renderMenu();
    });
  }

  // Quick filters
  const quickFiltersEl = $("#quickFilters");
  if (quickFiltersEl) {
    quickFiltersEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.quickFilter = btn.getAttribute("data-filter");
      if (state.quickFilter === "gf" && state.category !== "all" && state.category !== "gluten-free") {
        state.category = "all";
        renderCategoryTabs();
      }
      quickFiltersEl.querySelectorAll(".filter-chip").forEach((c) => {
        c.classList.toggle("is-active", c === btn);
      });
      renderMenu();
    });
  }

  // Live local search
  const searchInput = $("#menuSearch");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.query = searchInput.value.trim().toLowerCase();
      renderMenu();
    });
  }

  // Toggle Show All in "All Menu"
  const toggleAllBtn = $("#toggleAllBtn");
  if (toggleAllBtn) {
    toggleAllBtn.addEventListener("click", () => {
      state.showAllInAllTab = !state.showAllInAllTab;
      renderMenu();
    });
  }

  function getFilteredProducts() {
    return DATA.products.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.quickFilter === "under50" && !(p.numericPrice <= 50)) return false;
      if (state.quickFilter === "gf" && p.category !== "gluten-free") return false;
      if (state.quickFilter === "tiered" && !p.tags.includes("tiered")) return false;
      if (state.quickFilter === "party" && !p.tags.includes("party")) return false;
      if (state.query) {
        const hay = `${p.name} ${p.categoryLabel} ${p.price}`.toLowerCase();
        if (!hay.includes(state.query)) return false;
      }
      return true;
    });
  }

  function renderMenu() {
    const gridEl = $("#menuGrid");
    const metaEl = $("#categoryMeta");
    const footerEl = $("#menuFooter");
    if (!gridEl) return;

    const filtered = getFilteredProducts();
    const activeCat = DATA.categories.find((c) => c.id === state.category) || DATA.categories[0];

    const isDefaultAll =
      state.category === "all" &&
      state.quickFilter === "none" &&
      !state.query &&
      !state.showAllInAllTab;

    const visible = isDefaultAll ? filtered.slice(0, 9) : filtered;

    if (metaEl) {
      const subText = activeCat.subtitle ? ` — ${escapeHtml(activeCat.subtitle)}.` : "";
      const catLinkLabel =
        activeCat.id === "all"
          ? "Open full storefront on Bakesy &#8599;"
          : `View ${escapeHtml(activeCat.label)} category on Bakesy &#8599;`;
      metaEl.innerHTML = `
        <span>Showing <strong>${visible.length}</strong> of <strong>${filtered.length}</strong> items${subText}</span>
        <a href="${escapeHtml(activeCat.bakesyUrl)}" target="_blank" rel="noopener noreferrer">${catLinkLabel}</a>
      `;
    }

    if (!visible.length) {
      gridEl.innerHTML = `
        <div class="empty-state">
          <p><strong>No menu items match that filter.</strong></p>
          <p>Try clearing your search or switching back to <em>All Menu</em>.</p>
        </div>`;
    } else {
      gridEl.innerHTML = visible
        .map((p) => {
          const badgeHtml = p.badge
            ? `<span class="product-card__badge${p.badgeTone === "muted" ? " product-card__badge--muted" : ""}">${escapeHtml(p.badge)}</span>`
            : "";
          const noteHtml = p.note ? `<p class="product-card__note">${escapeHtml(p.note)}</p>` : "";
          return `
            <article class="product-card">
              <div class="product-card__media">
                <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)} by The Crafty Cookie" loading="lazy" width="400" height="300">
                ${badgeHtml}
              </div>
              <div class="product-card__body">
                <span class="product-card__cat">${escapeHtml(p.categoryLabel)}</span>
                <h3 class="product-card__title">${escapeHtml(p.name)}</h3>
                <p class="product-card__price">${escapeHtml(p.price)}</p>
                ${noteHtml}
                <div class="product-card__actions">
                  <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="product-card__link">
                    <span>View &amp; Order on Bakesy</span>
                    <span aria-hidden="true">&#8599;</span>
                  </a>
                </div>
              </div>
            </article>
          `;
        })
        .join("");
    }

    if (footerEl && toggleAllBtn) {
      const showToggle = state.category === "all" && state.quickFilter === "none" && !state.query;
      footerEl.hidden = !showToggle;
      if (showToggle) {
        toggleAllBtn.textContent = state.showAllInAllTab
          ? "Show Featured 9 Items"
          : `Show All ${filtered.length} Menu Items`;
      }
    }
  }

  // Render flavors & icings
  function renderFlavors() {
    const cakeEl = $("#cakeFlavorList");
    const icingEl = $("#icingList");
    const cookieEl = $("#cookieSeasonalList");
    if (cakeEl) {
      cakeEl.innerHTML = DATA.flavors.cakes
        .map(
          (f) =>
            `<li><span>${escapeHtml(f.name)}</span>${f.note ? `<span class="flavor-star">${escapeHtml(f.note)}</span>` : ""}</li>`
        )
        .join("");
    }
    if (icingEl) {
      icingEl.innerHTML = DATA.flavors.icings.map((i) => `<li><span>${escapeHtml(i)}</span></li>`).join("");
    }
    if (cookieEl) {
      const rows = [
        ...DATA.flavors.cookies.map((c) => `<li><span>Cookie Flavor: ${escapeHtml(c)}</span></li>`),
        ...DATA.flavors.seasonal.map((s) => `<li><span>${escapeHtml(s)}</span></li>`)
      ];
      cookieEl.innerHTML = rows.join("");
    }
  }

  // Render Gallery & Lightbox
  const galleryGrid = $("#galleryGrid");
  const galleryFilters = $("#galleryFilters");
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightboxImg");
  const lightboxTitle = $("#lightboxTitle");
  const lightboxCaption = $("#lightboxCaption");
  const lightboxCounter = $("#lightboxCounter");
  const lightboxClose = $("#lightboxClose");
  let lastFocusedEl = null;

  function renderGallery() {
    if (!galleryGrid) return;
    state.activeGalleryItems =
      state.galleryGroup === "all"
        ? DATA.gallery.slice()
        : DATA.gallery.filter((g) => g.group === state.galleryGroup);

    galleryGrid.innerHTML = state.activeGalleryItems
      .map(
        (g, idx) => `
          <button type="button" class="gallery-item" data-gidx="${idx}" aria-label="View ${escapeHtml(g.title)} larger">
            <img src="${escapeHtml(g.img)}" alt="${escapeHtml(g.caption)}" loading="lazy" width="360" height="450">
            <div class="gallery-item__caption">
              <strong>${escapeHtml(g.title)}</strong>
              <span>Tap to inspect</span>
            </div>
          </button>
        `
      )
      .join("");
  }

  if (galleryFilters) {
    galleryFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-group]");
      if (!btn) return;
      state.galleryGroup = btn.getAttribute("data-group");
      galleryFilters.querySelectorAll(".filter-chip").forEach((c) => {
        c.classList.toggle("is-active", c === btn);
      });
      renderGallery();
    });
  }

  function showLightboxItem(index) {
    const items = state.activeGalleryItems;
    if (!items.length || !lightbox) return;
    state.lightboxIndex = (index + items.length) % items.length;
    const item = items[state.lightboxIndex];
    lightboxImg.src = item.img;
    lightboxImg.alt = item.caption;
    lightboxTitle.textContent = item.title;
    lightboxCaption.textContent = item.caption;
    lightboxCounter.textContent = `${state.lightboxIndex + 1} / ${items.length}`;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    showLightboxItem(index);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  if (galleryGrid) {
    galleryGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-gidx]");
      if (!card) return;
      openLightbox(Number(card.getAttribute("data-gidx")));
    });
  }

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target.getAttribute("data-close") === "true") closeLightbox();
    });
    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    const prevBtn = $("#lightboxPrev");
    const nextBtn = $("#lightboxNext");
    if (prevBtn) prevBtn.addEventListener("click", () => showLightboxItem(state.lightboxIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => showLightboxItem(state.lightboxIndex + 1));

    document.addEventListener("keydown", (e) => {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showLightboxItem(state.lightboxIndex - 1);
      if (e.key === "ArrowRight") showLightboxItem(state.lightboxIndex + 1);
    });
  }

  // Render Reviews
  function renderReviews() {
    const el = $("#reviewsGrid");
    if (!el) return;
    el.innerHTML = DATA.reviews
      .map(
        (r) => `
          <article class="review-card">
            <div class="review-card__stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
            <h3 class="review-card__headline">${escapeHtml(r.headline)}</h3>
            <p class="review-card__text">&ldquo;${escapeHtml(r.text)}&rdquo;</p>
            <footer class="review-card__author">
              <strong>${escapeHtml(r.author)}</strong>
              <span>${escapeHtml(r.date)}</span>
            </footer>
          </article>
        `
      )
      .join("");
  }

  // Render FAQ Accordion
  function renderFaqs() {
    const el = $("#faqList");
    if (!el) return;
    el.innerHTML = DATA.faqs
      .map(
        (f, i) => `
          <div class="faq-item">
            <button type="button" class="faq-trigger" aria-expanded="${i === 0 ? "true" : "false"}" aria-controls="faqPanel${i}">
              <span>${escapeHtml(f.q)}</span>
              <span class="faq-icon" aria-hidden="true">+</span>
            </button>
            <div class="faq-panel" id="faqPanel${i}"${i === 0 ? "" : " hidden"}>
              ${escapeHtml(f.a)}
            </div>
          </div>
        `
      )
      .join("");

    el.addEventListener("click", (e) => {
      const btn = e.target.closest(".faq-trigger");
      if (!btn) return;
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  }

  // Initial render
  renderCategoryTabs();
  renderMenu();
  renderFlavors();
  renderGallery();
  renderReviews();
  renderFaqs();
})();
