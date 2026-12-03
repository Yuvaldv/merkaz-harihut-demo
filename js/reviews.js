/* Live Google reviews → 5★ slider (Places API (New) via Maps JavaScript API) */
(() => {
  const cfg = window.SITE_CONFIG || {};
  const slider = document.querySelector("[data-reviews]");
  if (!slider) return;
  const track = slider.querySelector("[data-reviews-track]");
  const prev = document.querySelector("[data-reviews-prev]");
  const next = document.querySelector("[data-reviews-next]");
  const bar = document.querySelector("[data-reviews-progress]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CACHE_KEY = "mh_google_reviews_v1";

  /* ---------------- slider behaviour (works for fallback and live cards) ---------------- */
  const isRTL = getComputedStyle(track).direction === "rtl";
  const step = () => {
    const card = track.querySelector(".rcard");
    if (!card) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  };
  // normalised 0..max scroll position regardless of RTL scrollLeft sign
  const pos = () => Math.abs(track.scrollLeft);
  const max = () => track.scrollWidth - track.clientWidth;
  // index-based paging; animated with Motion (native smooth scroll + mandatory snap is unreliable)
  let anim = null;
  function scrollToPos(p) {
    const target = (isRTL ? -1 : 1) * Math.max(0, Math.min(max(), p));
    anim && anim.stop();
    if (reduced || !window.Motion) { track.scrollLeft = target; return; }
    track.style.scrollSnapType = "none";
    anim = window.Motion.animate(track.scrollLeft, target, {
      duration: 0.7, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => (track.scrollLeft = v),
      onComplete: () => { track.style.scrollSnapType = ""; anim = null; }
    });
  }
  function go(dir) {
    const s = step(), m = max();
    const atEnd = pos() >= m - 4, atStart = pos() <= 4;
    if (dir > 0 && atEnd) return scrollToPos(0);
    if (dir < 0 && atStart) return scrollToPos(m);
    const idx = Math.round(pos() / s) + dir;
    scrollToPos(idx * s);
  }
  function updateUI() {
    const m = max();
    const p = m > 0 ? pos() / m : 1;
    const visible = m > 0 ? track.clientWidth / track.scrollWidth : 1;
    if (bar) { bar.style.width = `${Math.max(visible, 0.08) * 100}%`; bar.style.transform = `translateX(${(isRTL ? -1 : 1) * p * (1 / Math.max(visible, 0.08) - 1) * 100}%)`; }
    const noScroll = m <= 4;
    prev.disabled = next.disabled = noScroll;
  }
  prev.addEventListener("click", () => { go(-1); restart(); });
  next.addEventListener("click", () => { go(1); restart(); });
  track.addEventListener("scroll", () => requestAnimationFrame(updateUI), { passive: true });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(isRTL ? 1 : -1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(isRTL ? -1 : 1); }
  });
  window.addEventListener("resize", updateUI);

  // autoplay: pauses on hover/focus/touch and when off-screen
  let timer = null, visibleOnScreen = false, paused = false;
  function restart() { clearInterval(timer); if (reduced) return; timer = setInterval(() => { if (visibleOnScreen && !paused && !document.hidden) go(1); }, 5500); }
  ["pointerenter", "focusin", "touchstart"].forEach((ev) => slider.addEventListener(ev, () => (paused = true), { passive: true }));
  ["pointerleave", "focusout"].forEach((ev) => slider.addEventListener(ev, () => (paused = false)));
  new IntersectionObserver(([e]) => (visibleOnScreen = e.isIntersecting), { threshold: 0.3 }).observe(slider);

  // drag-to-scroll with mouse (touch already scrolls natively)
  let drag = null;
  track.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; drag = { x: e.clientX, left: track.scrollLeft, moved: false }; track.classList.add("is-dragging"); });
  window.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; track.scrollLeft = drag.left - dx; });
  window.addEventListener("pointerup", () => { if (!drag) return; track.classList.remove("is-dragging"); drag = null; });

  updateUI(); restart();

  /* ---------------- rendering ---------------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (s, n = 320) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n)).trim() + "…" : s);

  function render(data) {
    const { reviews, rating, count, url } = data;
    if (rating) document.querySelectorAll("[data-g-rating]").forEach((el) => { el.dataset.count = rating.toFixed(1); el.textContent = rating.toFixed(1); });
    if (count) document.querySelectorAll("[data-g-count]").forEach((el) => { el.dataset.count = count; el.textContent = count.toLocaleString("he-IL"); });
    if (url) document.querySelectorAll("[data-g-url]").forEach((a) => (a.href = url));
    if (!reviews.length) return; // keep fallback cards

    track.innerHTML = reviews.map((r) => {
      const initial = esc((r.author || "?").trim().charAt(0));
      const avatar = r.photo
        ? `<img class="rcard__avatar" src="${esc(r.photo)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" />`
        : `<span class="rcard__avatar" aria-hidden="true">${initial}</span>`;
      const name = r.authorUrl
        ? `<a href="${esc(r.authorUrl)}" target="_blank" rel="noopener nofollow"><strong>${esc(r.author)}</strong></a>`
        : `<strong>${esc(r.author)}</strong>`;
      return `<figure class="rcard">
        <div class="rcard__stars" aria-label="5 כוכבים">★★★★★</div>
        <blockquote><p>${esc(clamp(r.text))}</p></blockquote>
        <figcaption>${avatar}<span>${name}<small>${esc(r.when || "ביקורת בגוגל")}</small></span></figcaption>
      </figure>`;
    }).join("");
    track.scrollLeft = 0;
    slider.classList.add("is-live");
    updateUI();
  }

  /* ---------------- data: cache → Google ---------------- */
  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.t < (cfg.CACHE_HOURS || 12) * 3600e3) return c.d;
    } catch (_) {}
    return null;
  }
  const writeCache = (d) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d })); } catch (_) {} };

  function loadMaps(key) {
    if (window.google?.maps?.importLibrary) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const cb = "__mhMapsReady";
      window[cb] = () => { resolve(); delete window[cb]; };
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=${encodeURIComponent(cfg.REVIEWS_LANGUAGE || "he")}&callback=${cb}`;
      s.async = true;
      s.onerror = () => reject(new Error("Google Maps JS failed to load"));
      document.head.appendChild(s);
    });
  }

  async function fetchLive() {
    const key = cfg.GOOGLE_MAPS_API_KEY;
    if (!key) return null;
    await loadMaps(key);
    const { Place } = await google.maps.importLibrary("places");

    let id = cfg.GOOGLE_PLACE_ID || localStorage.getItem("mh_place_id");
    if (!id) {
      const { places } = await Place.searchByText({ textQuery: cfg.PLACE_QUERY, fields: ["id"], language: cfg.REVIEWS_LANGUAGE || "he", maxResultCount: 1 });
      id = places?.[0]?.id;
      if (!id) throw new Error("Place not found");
      try { localStorage.setItem("mh_place_id", id); } catch (_) {}
    }

    const place = new Place({ id, requestedLanguage: cfg.REVIEWS_LANGUAGE || "he" });
    await place.fetchFields({ fields: ["rating", "userRatingCount", "reviews", "googleMapsURI"] });

    const min = cfg.MIN_STARS || 5;
    const reviews = (place.reviews || [])
      .filter((r) => (r.rating || 0) >= min && (r.text || "").trim().length > 20)
      .map((r) => ({
        text: (r.text || "").replace(/\s+/g, " ").trim(),
        author: r.authorAttribution?.displayName || "לקוח/ה",
        authorUrl: r.authorAttribution?.uri || "",
        photo: r.authorAttribution?.photoURI || "",
        when: r.relativePublishTimeDescription || ""
      }));

    return { reviews, rating: place.rating, count: place.userRatingCount, url: place.googleMapsURI };
  }

  const cached = readCache();
  if (cached) render(cached);

  // fetch when the section is about to be seen (no API cost for visitors who never scroll there)
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (cached) return;
    try {
      const data = await fetchLive();
      if (data) { writeCache(data); render(data); }
    } catch (err) {
      console.warn("[reviews] live Google reviews unavailable, showing fallback:", err.message);
    }
  }, { rootMargin: "600px 0px" });
  io.observe(slider);
})();
