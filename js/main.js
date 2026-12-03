/* מרכז הריהוט — interactions (Motion + Lenis) */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const M = window.Motion;
  const hasMotion = !!(M && M.animate) && !reduced;
  const ease = [0.22, 1, 0.36, 1];

  window.__siteReady = true;
  if (!hasMotion) { root.classList.add("reduced"); root.classList.remove("js"); }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  // in-page anchors through Lenis (keeps easing + nav offset)
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const target = id === "#top" ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target, { offset: id === "#top" ? 0 : -60 });
    else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (target.id === "main" || id === "#main") target.setAttribute("tabindex", "-1"), target.focus({ preventScroll: true });
  });

  /* ---------- split helpers ---------- */
  function splitWords(el) {
    // split by <br> into lines, each line into words (keeps <em>)
    const html = el.innerHTML.trim();
    const lines = html.split(/<br\s*\/?>/i);
    const label = lines.map((l) => { const d = document.createElement("div"); d.innerHTML = l; return d.textContent.trim(); }).join(" ").replace(/\s+/g, " ");
    el.innerHTML = lines
      .map((line) => {
        const tmp = document.createElement("div");
        tmp.innerHTML = line.trim();
        const out = [];
        tmp.childNodes.forEach((node) => {
          if (node.nodeType === 3) {
            node.textContent.split(/\s+/).filter(Boolean).forEach((w) => out.push(`<span class="split-word">${w}</span>`));
          } else {
            const tag = node.tagName.toLowerCase();
            node.textContent.split(/\s+/).filter(Boolean).forEach((w) => out.push(`<${tag} class="split-word">${w}</${tag}>`));
          }
        });
        return `<span class="split-line">${out.join(" ")}</span>`;
      })
      .join("");
    el.setAttribute("aria-label", label);
    el.querySelectorAll(".split-line").forEach((s) => s.setAttribute("aria-hidden", "true"));
    return el.querySelectorAll(".split-word");
  }

  /* ---------- preloader + hero intro ---------- */
  const preloader = document.querySelector(".preloader");
  const heroTitle = document.querySelector(".hero__title");
  const heroWords = hasMotion ? splitWords(heroTitle) : [];
  const heroFades = document.querySelectorAll("[data-hero-fade]");

  async function intro() {
    if (!hasMotion) { preloader && preloader.remove(); return; }
    const { animate, stagger } = M;
    heroWords.forEach((w) => (w.style.transform = "translateY(110%)"));
    const line = preloader.querySelector(".preloader__line");
    const word = preloader.querySelector(".preloader__word");
    const since = preloader.querySelector(".preloader__since");
    animate(word, { opacity: [0, 1], y: [12, 0] }, { duration: 0.7, ease });
    animate(since, { opacity: [0, 1] }, { duration: 0.6, delay: 0.3 });
    await animate(line, { scaleX: [0, 1] }, { duration: 0.9, ease, delay: 0.15 });
    animate(".hero__media", { scale: [1.12, 1] }, { duration: 2.2, ease });
    await animate(preloader, { clipPath: ["inset(0 0 0 0)", "inset(0 0 100% 0)"] }, { duration: 0.85, ease: [0.76, 0, 0.24, 1] });
    preloader.remove();
    animate(heroWords, { transform: ["translateY(110%)", "translateY(0%)"] }, { duration: 1.1, ease, delay: stagger(0.08) });
    animate(heroFades, { opacity: [0, 1], transform: ["translateY(18px)", "translateY(0)"] }, { duration: 0.9, ease, delay: stagger(0.12, { startDelay: 0.45 }) });
  }
  // don't hold the page hostage if fonts are slow
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]).then(intro);

  /* ---------- nav: solid on scroll, hide on scroll-down ---------- */
  const nav = document.querySelector("[data-nav]");
  const bar = document.querySelector("[data-action-bar]");
  const hero = document.querySelector(".hero");
  let lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY;
    const heroEnd = hero.offsetHeight - 120;
    nav.classList.toggle("is-scrolled", y > 40);
    if (!document.body.classList.contains("menu-open")) {
      if (y > heroEnd && y > lastY + 4) nav.classList.add("is-hidden");
      else if (y < lastY - 4 || y <= heroEnd) nav.classList.remove("is-hidden");
    }
    bar && bar.classList.toggle("is-visible", y > heroEnd * 0.6);
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("mobile-menu");
  function openMenu() {
    menu.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "סגירת תפריט");
    document.body.classList.add("menu-open");
    lenis && lenis.stop();
    if (hasMotion) M.animate(menu.querySelectorAll("nav a, .btn"), { opacity: [0, 1], y: [24, 0] }, { duration: 0.6, ease, delay: M.stagger(0.06) });
    menu.querySelector("a").focus();
  }
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "פתיחת תפריט");
    document.body.classList.remove("menu-open");
    lenis && lenis.start();
  }
  toggle.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { closeMenu(); toggle.focus(); } });

  /* ---------- open-now (Israel time) ---------- */
  (function openNow() {
    const el = document.querySelector("[data-open-now]");
    if (!el) return;
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const mins = +get("hour") * 60 + +get("minute");
    const hours = { 0: [570, 1080], 1: [570, 1080], 2: [570, 1080], 3: [570, 1080], 4: [570, 1080], 5: [540, 840] };
    document.querySelectorAll(".hours tr").forEach((tr) => tr.dataset.days.split(",").map(Number).includes(day) && tr.classList.add("is-today"));
    const h = hours[day];
    const open = h && mins >= h[0] && mins < h[1];
    el.textContent = open ? "פתוח עכשיו" : "סגור כעת";
    el.classList.add(open ? "is-open" : "is-closed");
  })();

  /* ---------- collections lightbox ---------- */
  (function lightbox() {
    const dlg = document.querySelector("[data-lightbox-dialog]");
    const items = [...document.querySelectorAll("a[data-lightbox]")];
    if (!dlg || !items.length || typeof dlg.showModal !== "function") return; // no <dialog>: links open the image
    const img = dlg.querySelector("[data-lb-img]");
    const tTitle = dlg.querySelector("[data-lb-title]");
    const tText = dlg.querySelector("[data-lb-text]");
    const tIdx = dlg.querySelector("[data-lb-index]");
    let i = 0, opener = null;

    function show(n, dir = 0) {
      i = (n + items.length) % items.length;
      const a = items[i];
      const thumb = a.querySelector("img");
      img.src = thumb.currentSrc || thumb.src; // instant low-res, then swap to large
      img.alt = thumb.alt;
      const big = new Image();
      big.onload = () => { if (items[i] === a) img.src = big.src; };
      big.src = a.href;
      tTitle.textContent = a.querySelector("h3")?.textContent || "";
      tText.textContent = a.querySelector(".tile__body p")?.textContent || "";
      tIdx.textContent = `${String(i + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      if (window.Motion && !reduced) {
        window.Motion.animate(img, { opacity: [0, 1], transform: [`translateX(${dir * -40}px) scale(.98)`, "translateX(0) scale(1)"] }, { duration: 0.5, ease });
      }
    }
    function open(n) {
      opener = document.activeElement;
      show(n);
      dlg.showModal();
      document.body.classList.add("lb-open");
      lenis && lenis.stop();
      if (window.Motion && !reduced) window.Motion.animate(dlg, { opacity: [0, 1] }, { duration: 0.35 });
    }
    function close() {
      dlg.close();
    }
    dlg.addEventListener("close", () => {
      document.body.classList.remove("lb-open");
      lenis && lenis.start();
      opener && opener.focus({ preventScroll: true });
    });

    items.forEach((a, n) => a.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); open(n); }));
    dlg.querySelector("[data-lb-close]").addEventListener("click", close);
    dlg.querySelector("[data-lb-next]").addEventListener("click", () => show(i + 1, 1));
    dlg.querySelector("[data-lb-prev]").addEventListener("click", () => show(i - 1, -1));
    // click on the dark background (not the image/buttons) closes
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.classList.contains("lightbox__figure")) close(); });
    // RTL: ArrowLeft = next, ArrowRight = previous
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(i + 1, 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(i - 1, -1); }
    });
    // swipe on touch
    let sx = null;
    dlg.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    dlg.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) dx > 0 ? show(i + 1, 1) : show(i - 1, -1);
    });
  })();

  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- statement: words light up with scroll ---------- */
  const statement = document.querySelector("[data-words]");
  if (statement) {
    const words = statement.textContent.trim().split(/\s+/);
    statement.setAttribute("aria-label", words.join(" "));
    statement.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(" ");
    const spans = statement.querySelectorAll(".w");
    if (hasMotion) {
      M.scroll((p) => {
        const lit = Math.round(p * spans.length);
        spans.forEach((s, i) => s.classList.toggle("is-lit", i < lit));
      }, { target: statement, offset: ["start 0.85", "end 0.5"] });
    } else spans.forEach((s) => s.classList.add("is-lit"));
  }

  if (!hasMotion) return; /* ======= everything below is motion-only ======= */
  const { animate, scroll, inView, stagger } = M;

  /* hero: parallax depth while scrolling away */
  scroll(animate(".hero__media", { y: ["0%", "18%"] }, { ease: "linear" }), { target: hero, offset: ["start start", "end start"] });
  scroll(animate(".hero__content", { y: ["0%", "-30%"], opacity: [1, 0] }, { ease: "linear" }), { target: hero, offset: ["start start", "end 20%"] });

  /* generic parallax */
  document.querySelectorAll("[data-parallax]").forEach((el) => {
    const amt = parseFloat(el.dataset.parallax) || -10;
    scroll(animate(el, { y: [`${-amt}%`, `${amt}%`] }, { ease: "linear" }), { target: el.parentElement, offset: ["start end", "end start"] });
  });

  /* reveal on view, staggered by group */
  const groups = new Map();
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    const g = el.parentElement;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(el);
  });
  groups.forEach((els) => {
    els.forEach((el, i) => {
      inView(el, () => {
        animate(el, { opacity: [0, 1], transform: ["translateY(28px)", "translateY(0)"] }, { duration: 0.9, ease, delay: (i % 4) * 0.09 });
      }, { margin: "0px 0px -12% 0px" });
    });
  });

  /* section titles: masked line rise */
  document.querySelectorAll(".section-title").forEach((t) => {
    const ws = splitWords(t);
    ws.forEach((w) => (w.style.transform = "translateY(110%)"));
    inView(t, () => { animate(ws, { transform: ["translateY(110%)", "translateY(0%)"] }, { duration: 1, ease, delay: stagger(0.05) }); }, { margin: "0px 0px -15% 0px" });
  });

  /* counters */
  document.querySelectorAll("[data-count]").forEach((el) => {
    const dec = parseInt(el.dataset.decimals || "0", 10);
    el.textContent = (0).toFixed(dec);
    inView(el, () => {
      const to = parseFloat(el.dataset.count); // read late: live Google data may have updated it
      animate(0, to, { duration: 1.8, ease, onUpdate: (v) => (el.textContent = v.toFixed(dec)) });
    }, { amount: 0.8 });
  });

  /* custom process: active step drives the sticky image */
  const steps = document.querySelectorAll("[data-step]");
  const imgs = document.querySelectorAll("[data-step-img]");
  const num = document.querySelector("[data-step-num]");
  let activeStep = "0";
  function updateStep() {
    const mid = window.innerHeight / 2;
    let best = null, bestD = Infinity;
    steps.forEach((s) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = s; }
    });
    if (!best || best.dataset.step === activeStep) return;
    activeStep = best.dataset.step;
    steps.forEach((s) => s.classList.toggle("is-active", s === best));
    imgs.forEach((im) => im.classList.toggle("is-active", im.dataset.stepImg === activeStep));
    if (num) num.textContent = String(+activeStep + 1).padStart(2, "0");
  }
  window.addEventListener("scroll", updateStep, { passive: true });
  updateStep();

  /* stats line + quotes subtle drift */
  inView(".stats", (el) => { animate(el, { borderTopColor: ["rgba(217,208,196,0)", "rgba(217,208,196,1)"] }, { duration: 1.2 }); });

  /* magnetic buttons (fine pointers only) */
  if (finePointer) {
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        animate(btn, { x, y }, { type: "spring", stiffness: 300, damping: 20 });
      });
      btn.addEventListener("pointerleave", () => animate(btn, { x: 0, y: 0 }, { type: "spring", stiffness: 260, damping: 16 }));
    });
  }
})();
