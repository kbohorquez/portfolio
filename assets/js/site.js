(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const opposite = (theme) => (theme === "dark" ? "light" : "dark");
  const currentTheme = () => root.dataset.theme || "light";

  /* ------------------------------------------------------------------
     Welcome typewriter (home page, first load of the session)
     The head script adds .has-intro to <html>, which shows the screen
     before first paint. Here we type the word out, hold, then fade the
     screen away. Click or any key skips it.
     ------------------------------------------------------------------ */

  const introScreen = document.querySelector(".intro-screen");
  if (introScreen && root.classList.contains("has-intro")) {
    const line = "Welcome";
    const out = introScreen.querySelector("[data-intro-text]");
    let done = false;
    let timer;

    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        sessionStorage.setItem("introSeen", "1");
      } catch (e) {}
      introScreen.classList.add("is-leaving");
      setTimeout(() => {
        root.classList.remove("has-intro");
        introScreen.remove();
      }, 600);
    };

    const type = (i) => {
      out.textContent = line.slice(0, i);
      if (i < line.length) {
        // Slightly uneven keystrokes read as typing, not a ticker.
        timer = setTimeout(() => type(i + 1), 80 + Math.random() * 70);
      } else {
        timer = setTimeout(finish, 1000);
      }
    };

    // Wait briefly for Chivo Mono so the letters don't swap font mid-word.
    const fontReady = document.fonts ? document.fonts.load('400 1rem "Chivo Mono"') : Promise.resolve();
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 800))]).then(() => {
      if (!done) timer = setTimeout(() => type(1), 300);
    });

    introScreen.addEventListener("click", finish);
    window.addEventListener("keydown", finish, { once: true });
  }

  /* ------------------------------------------------------------------
     Theme swap figures: a Light / Dark switch shows one component in
     either mode, switching instantly. Here we set the mode, the pressed
     state, and which layer screen readers get.
     ------------------------------------------------------------------ */

  /* Tabs (page layouts): one panel at a time; arrow keys move along. */
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const notes = group.closest("figure")?.querySelectorAll("[data-tab-note]") ?? [];

    const select = (tab) => {
      const key = tab.dataset.tab;
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        group.querySelector(`[data-tab-panel="${t.dataset.tab}"]`).hidden = !on;
      });
      notes.forEach((n) => (n.hidden = n.dataset.tabNote !== key));
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        next.focus();
        select(next);
      });
    });
  });

  document.querySelectorAll("[data-swap]").forEach((swap) => {
    const buttons = swap.querySelectorAll("[data-swap-to]");
    const layers = swap.querySelectorAll(".swap__layer");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const mode = button.dataset.swapTo;
        swap.dataset.swap = mode;
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        layers.forEach((layer) =>
          layer.setAttribute("aria-hidden", String(!layer.classList.contains(`swap__layer--${mode}`)))
        );
      });
    });
  });

  /* ------------------------------------------------------------------
     Bookshelf: click a cover to open it to my review. One book open at a
     time; click the page, press Escape or open another book to close.
     ------------------------------------------------------------------ */

  const bookCovers = document.querySelectorAll(".book__cover[aria-controls]");

  const setBook = (cover, open) => {
    const book = cover.closest(".book");
    book.classList.toggle("is-open", open);
    cover.setAttribute("aria-expanded", String(open));
    const title = cover.querySelector(".book__cover-title").textContent;
    cover.setAttribute("aria-label", `${title}: ${open ? "close" : "open"} my review`);
  };

  bookCovers.forEach((cover) => {
    cover.addEventListener("click", () => {
      const opening = cover.getAttribute("aria-expanded") !== "true";
      bookCovers.forEach((other) => other !== cover && setBook(other, false));
      setBook(cover, opening);
    });

    const page = document.getElementById(cover.getAttribute("aria-controls"));
    page.addEventListener("click", () => {
      setBook(cover, false);
      cover.focus();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    bookCovers.forEach((cover) => {
      if (cover.getAttribute("aria-expanded") === "true") {
        setBook(cover, false);
        cover.focus();
      }
    });
  });

  /* ------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------ */

  const themeButtons = document.querySelectorAll("[data-theme-toggle]");

  function syncThemeUI() {
    const theme = currentTheme();
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      const label = btn.querySelector("[data-theme-label]");
      if (label) label.textContent = theme === "dark" ? "Dark" : "Light";
      btn.setAttribute("aria-label", `Switch to ${opposite(theme)} mode`);
      btn.dataset.tip = `switch to ${opposite(theme)} mode`;
    });
    if (inspector.ready) inspector.refresh();
  }

  themeButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = opposite(currentTheme());
      document.body.classList.add("is-theme-switching");
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      syncThemeUI();
      window.setTimeout(() => document.body.classList.remove("is-theme-switching"), 400);
    })
  );

  /* ------------------------------------------------------------------
     Header border on scroll
     ------------------------------------------------------------------ */

  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------
     Case study sidebar: highlight the section in view, and show
     "Back to top" once the reader has scrolled down.
     ------------------------------------------------------------------ */

  const toc = document.querySelector(".toc");
  if (toc) {
    const links = [...toc.querySelectorAll("ol a[href^='#']")];
    const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

    const update = () => {
      const line = window.innerHeight * 0.3;
      // Always mark one section: Overview until the next one reaches the line.
      let active = 0;
      sections.forEach((s, i) => {
        if (s.getBoundingClientRect().top <= line) active = i;
      });
      links.forEach((a, i) => {
        a.classList.toggle("is-active", i === active);
        if (i === active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      toc.classList.toggle("is-scrolled", window.scrollY > window.innerHeight * 0.6);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    toc.querySelector(".toc__top")?.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      document.getElementById("main")?.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------
     Lightbox for case study images
     ------------------------------------------------------------------ */

  const zoomables = document.querySelectorAll(".figure--zoomable img, .swap--compare img");
  if (zoomables.length && "HTMLDialogElement" in window) {
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", "Enlarged image");
    const big = document.createElement("img");
    dialog.appendChild(big);
    // Always visible and focused on open, so Esc is discoverable without a
    // mouse. Its click bubbles to the dialog, which closes.
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "lightbox__close";
    closeButton.setAttribute("aria-label", "Close");
    closeButton.setAttribute("aria-keyshortcuts", "Escape");
    closeButton.innerHTML = 'close <kbd class="key">esc</kbd>';
    dialog.appendChild(closeButton);
    // Holding Enter to open shouldn't immediately press Close.
    dialog.addEventListener("keydown", (e) => {
      if (e.repeat && e.key === "Enter") e.preventDefault();
    });
    document.body.appendChild(dialog);
    dialog.addEventListener("click", () => {
      hideTip();
      dialog.close();
    });

    // Close on Esc wherever focus is. Browsers differ on whether the dialog
    // gets the key after a mouse click, so the whole page listens.
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !dialog.open) return;
      e.preventDefault();
      e.stopPropagation();
      hideTip();
      dialog.close();
    }, true);

    // A small label beside the pointer: "zoom in" over an image, "close"
    // over the enlarged one. Mouse only and decorative: the keys are in the
    // caption and on the Close button.
    const tip = document.createElement("div");
    tip.className = "cursor-tip";
    tip.setAttribute("aria-hidden", "true");
    const tipIcons = {
      "zoom in": '<path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/>',
      close: '<path d="m3.5 3.5 9 9M12.5 3.5l-9 9"/>',
    };
    const hideTip = () => tip.classList.remove("is-shown");
    const showTip = (text, x, y, parent) => {
      if (tip.parentNode !== parent) parent.appendChild(tip);
      if (tip.dataset.label !== text) {
        tip.dataset.label = text;
        tip.innerHTML = `<svg viewBox="0 0 16 16" focusable="false">${tipIcons[text]}</svg>${text}`;
      }
      const left = Math.min(x + 14, window.innerWidth - tip.offsetWidth - 8);
      const top = Math.min(y + 18, window.innerHeight - tip.offsetHeight - 8);
      tip.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
      tip.classList.add("is-shown");
    };
    const followPointer = (el, text, parent) => {
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        if (closeButton.contains(e.target)) hideTip();
        else showTip(text, e.clientX, e.clientY, parent);
      });
      el.addEventListener("pointerleave", hideTip);
    };
    followPointer(dialog, "close", dialog);
    dialog.addEventListener("cancel", hideTip); // Esc
    dialog.addEventListener("close", () => { if (!dialog.open) hideTip(); });
    window.addEventListener("scroll", () => { if (!dialog.open) hideTip(); }, { passive: true });

    // The color behind an image: the nearest ancestor that has one.
    const colorBehind = (img) => {
      for (let el = img.parentElement; el; el = el.parentElement) {
        const color = getComputedStyle(el).backgroundColor;
        if (color !== "transparent" && color !== "rgba(0, 0, 0, 0)") return color;
      }
      return "";
    };

    // An image with labels drawn over it in HTML enlarges together with them:
    // a copy of its [data-zoom-group] stands in for the plain image.
    let groupCopy = null;
    const showGroup = (img) => {
      groupCopy?.remove();
      groupCopy = null;
      const group = img.closest("[data-zoom-group]");
      big.hidden = Boolean(group);
      if (!group) return;
      groupCopy = group.cloneNode(true);
      const theme = img.closest("[data-theme]");
      if (theme) groupCopy.dataset.theme = theme.dataset.theme;
      groupCopy.style.setProperty("--ratio", img.naturalWidth / img.naturalHeight || 1);
      groupCopy.querySelectorAll("img").forEach((copy) => {
        ["tabindex", "role", "aria-label", "style", "loading"].forEach((name) => copy.removeAttribute(name));
      });
      dialog.prepend(groupCopy);
    };

    zoomables.forEach((img) => {
      img.style.cursor = "pointer";
      followPointer(img, "zoom in", document.body);
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", `Enlarge image: ${img.alt}`);
      const open = () => {
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        big.style.backgroundColor = getComputedStyle(img).backgroundColor;
        dialog.style.backgroundColor = colorBehind(img);
        showGroup(img);
        hideTip();
        dialog.showModal();
        closeButton.focus({ preventScroll: true });
      };
      img.addEventListener("click", open);
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    // Name the key in the caption: Enter zooms the image that has focus.
    const figures = new Set([...zoomables].map((img) => img.closest(".prose .figure")).filter(Boolean));
    figures.forEach((figure) => {
      const caption = figure.querySelector(":scope > figcaption");
      if (!caption) return;
      const hint = document.createElement("span");
      hint.className = "zoom-hint";
      hint.setAttribute("aria-hidden", "true");
      hint.innerHTML = '<kbd class="key">enter</kbd> zoom in';
      caption.prepend(hint);
    });
  }

  /* ------------------------------------------------------------------
     Copy email
     ------------------------------------------------------------------ */

  // The tooltip flips to "copied" for a moment; the hidden label
  // announces the same thing to screen readers.
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.querySelector("[data-copy-label]");
    const tip = btn.dataset.tip;
    let timer;
    btn.addEventListener("click", async () => {
      let message;
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        message = "copied";
      } catch (e) {
        message = "press ⌘C to copy";
      }
      if (label) label.textContent = message;
      if (tip) btn.dataset.tip = message;
      btn.classList.add("is-tip-shown");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (label) label.textContent = "";
        if (tip) btn.dataset.tip = tip;
        btn.classList.remove("is-tip-shown");
      }, 1800);
    });
  });

  /* ------------------------------------------------------------------
     Name pronunciation: plays a recording if one exists at
     data-say-audio, otherwise falls back to the browser's Spanish voice.
     ------------------------------------------------------------------ */

  document.querySelectorAll("[data-say]").forEach((btn) => {
    const done = () => btn.classList.remove("is-playing");
    const speak = () => {
      if (!("speechSynthesis" in window)) return done();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(btn.dataset.say);
      // Only ever choose from natural-sounding voices. Otherwise leave
      // the voice unset so the browser uses its default for es-US (the
      // voice list loads late, so picking "any Spanish voice" made the
      // second play sound different from the first).
      u.lang = "es-US";
      const preferred = ["Google español de Estados Unidos", "Paulina", "Mónica", "Google español"];
      const voices = speechSynthesis.getVoices();
      const voice = preferred.map((name) => voices.find((v) => v.name.startsWith(name))).find(Boolean);
      if (voice) u.voice = voice;
      u.rate = 0.85;
      u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    };
    btn.addEventListener("click", () => {
      btn.classList.add("is-playing");
      const src = btn.dataset.sayAudio;
      if (!src) return speak();
      const audio = new Audio(src);
      audio.addEventListener("ended", done);
      audio.play().catch(speak); // no recording yet, so use the voice
    });
  });

  /* ------------------------------------------------------------------
     Token inspector
     Reads the semantic tokens straight out of tokens.css, resolves each
     one in both themes, then matches hovered elements' computed colors
     back to the token (and the primitive behind it).
     ------------------------------------------------------------------ */

  const inspector = {
    ready: false,
    on: false,
    tokens: { light: [], dark: [] },
    primitives: {},
    outline: null,
    size: null,
    tip: null,
    lastTarget: null,
    lastEvent: null,

    collect() {
      const semantic = { light: {}, dark: {} };
      for (const sheet of document.styleSheets) {
        if (!sheet.href || !sheet.href.includes("tokens.css")) continue;
        let rules;
        try {
          rules = sheet.cssRules;
        } catch (e) {
          continue;
        }
        for (const rule of rules) {
          if (!rule.style) continue;
          const theme = rule.selectorText.includes("dark") ? "dark" : "light";
          for (let i = 0; i < rule.style.length; i++) {
            const name = rule.style[i];
            if (!name.startsWith("--")) continue;
            const raw = rule.style.getPropertyValue(name).trim();
            if (name.startsWith("--color-")) {
              const ref = raw.match(/var\(--([\w-]+)\)/);
              semantic[theme][name.slice(2)] = ref ? ref[1] : null;
            } else if (/^#[0-9a-f]{3,8}$/i.test(raw)) {
              this.primitives[name.slice(2)] = raw.toLowerCase();
            }
          }
        }
      }

      ["light", "dark"].forEach((theme) => {
        const probe = document.createElement("div");
        probe.dataset.theme = theme;
        probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
        document.body.appendChild(probe);
        this.tokens[theme] = Object.entries(semantic[theme]).map(([name, primitive]) => {
          probe.style.color = `var(--${name})`;
          return { name, primitive, rgb: getComputedStyle(probe).color };
        });
        probe.remove();
      });
    },

    build() {
      this.outline = document.createElement("div");
      this.outline.className = "inspector-outline";
      this.size = document.createElement("span");
      this.size.className = "inspector-outline__size";
      this.outline.appendChild(this.size);

      this.tip = document.createElement("div");
      this.tip.className = "inspector-tip";
      this.tip.setAttribute("aria-hidden", "true");

      this.banner = document.createElement("div");
      this.banner.className = "inspector-banner";
      this.banner.innerHTML =
        "<span>Inspecting tokens. Hover anything.</span><button type='button'>Done <span aria-hidden='true'>(esc)</span></button>";
      this.banner.querySelector("button").addEventListener("click", () => this.toggle(false));

      document.body.append(this.outline, this.tip, this.banner);
      this.ready = true;
    },

    toggle(force) {
      if (!this.ready) {
        this.collect();
        this.build();
      }
      this.on = typeof force === "boolean" ? force : !this.on;
      root.classList.toggle("is-inspecting", this.on);
      document.querySelectorAll("[data-inspect-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(this.on)));
      if (!this.on) this.lastTarget = null;
    },

    refresh() {
      if (this.on && this.lastEvent) this.inspect(this.lastEvent);
    },

    themeOf(el) {
      const scoped = el.closest("[data-theme]");
      return scoped ? scoped.dataset.theme : currentTheme();
    },

    match(rgb, theme, prefer) {
      const list = this.tokens[theme] || [];
      const hits = list.filter((t) => t.rgb === rgb);
      return hits.find((t) => prefer.some((p) => t.name.startsWith(p))) || hits[0] || null;
    },

    hex(rgb) {
      const m = rgb.match(/\d+(\.\d+)?/g);
      if (!m) return rgb;
      const [r, g, b] = m.map(Number);
      return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
    },

    row(key, rgb, token) {
      const sw = `<span class="inspector-tip__swatch" style="background:${rgb}"></span>`;
      if (!token) return `<div class="inspector-tip__row"><span class="inspector-tip__key">${key}</span><span>${sw}${this.hex(rgb)} <span class="inspector-tip__ref">(raw value)</span></span></div>`;
      const prim = token.primitive ? `${token.primitive} · ${this.primitives[token.primitive] || this.hex(rgb)}` : this.hex(rgb);
      return `<div class="inspector-tip__row"><span class="inspector-tip__key">${key}</span><span>${sw}${token.name}<br><span class="inspector-tip__ref">↳ ${prim}</span></span></div>`;
    },

    inspect(e) {
      this.lastEvent = e;
      let el = e.target;
      if (!(el instanceof Element) || el.closest(".inspector-banner")) {
        this.outline.style.display = "none";
        this.tip.style.display = "none";
        return;
      }
      this.outline.style.display = "";
      this.tip.style.display = "";
      const theme = this.themeOf(el);
      const cs = getComputedStyle(el);

      // Background: nearest ancestor that paints one.
      let bgEl = el;
      let bg = cs.backgroundColor;
      while (bgEl && (bg === "rgba(0, 0, 0, 0)" || bg === "transparent")) {
        bgEl = bgEl.parentElement;
        bg = bgEl ? getComputedStyle(bgEl).backgroundColor : "rgb(255, 255, 255)";
      }

      const rows = [];
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (hasText || el.matches("a, button, h1, h2, h3, h4, p, li, dt, dd, span, code, b, strong, td, th, figcaption")) {
        rows.push(this.row("text", cs.color, this.match(cs.color, theme, ["color-text-", "color-link-"])));
      }
      rows.push(this.row("fill", bg, this.match(bg, bgEl ? this.themeOf(bgEl) : theme, ["color-surface-"])));
      if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none") {
        rows.push(this.row("border", cs.borderTopColor, this.match(cs.borderTopColor, theme, ["color-border-"])));
      }
      const family = cs.fontFamily.split(",")[0].replace(/["']/g, "");
      const lh = cs.lineHeight === "normal" ? "normal" : `${Math.round(parseFloat(cs.lineHeight))}`;
      rows.push(
        `<div class="inspector-tip__row"><span class="inspector-tip__key">type</span><span>${family} ${cs.fontWeight}<br><span class="inspector-tip__ref">${Math.round(parseFloat(cs.fontSize))}/${lh}${cs.letterSpacing !== "normal" ? " · " + cs.letterSpacing : ""}</span></span></div>`
      );

      const cls = el.classList[0] ? `.${el.classList[0]}` : "";
      this.tip.innerHTML = `<div class="inspector-tip__el">&lt;${el.tagName.toLowerCase()}&gt;${cls} · ${theme}</div>${rows.join("")}`;

      const rect = el.getBoundingClientRect();
      Object.assign(this.outline.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
      this.size.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
      this.size.style.top = rect.top < 24 ? `${rect.height + 2}px` : "-20px";

      const pad = 16;
      const tw = this.tip.offsetWidth;
      const th = this.tip.offsetHeight;
      let x = e.clientX + pad;
      let y = e.clientY + pad;
      if (x + tw > window.innerWidth - 8) x = e.clientX - tw - pad;
      if (y + th > window.innerHeight - 8) y = e.clientY - th - pad;
      this.tip.style.left = `${Math.max(8, x)}px`;
      this.tip.style.top = `${Math.max(8, y)}px`;
    },
  };

  document.querySelectorAll("[data-inspect-toggle]").forEach((btn) => btn.addEventListener("click", () => inspector.toggle()));

  document.addEventListener("mousemove", (e) => {
    if (inspector.on) inspector.inspect(e);
  });

  document.addEventListener(
    "scroll",
    () => {
      if (inspector.on && inspector.lastEvent) inspector.inspect(inspector.lastEvent);
    },
    { passive: true }
  );

  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest && e.target.closest("input, textarea, [contenteditable]");
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "i" || e.key === "I") inspector.toggle();
    if (e.key === "Escape" && inspector.on) inspector.toggle(false);
  });

  syncThemeUI();
})();
