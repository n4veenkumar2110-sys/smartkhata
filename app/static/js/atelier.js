/* SmartKhata Atelier UI — Vanilla JS Motion, Theme Switcher, Overlays & Shortcuts */
(function () {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const desktopMouse = finePointer && !reducedMotion;

  const THEME_MODE_KEY = "sk-theme-mode";
  const THEME_PRESET_KEY = "sk-theme-preset";
  const CURTAIN_KEY = "sk-curtain-shown";
  const TOUR_KEY = "sk-tour-done";

  const VALID_PRESETS = ["atelier-indigo", "crextio-gold", "piship-parchment", "obsidian-noir"];

  function applyTheme(mode, preset) {
    const cleanMode = mode === "dark" ? "dark" : "light";
    const cleanPreset = VALID_PRESETS.includes(preset) ? preset : "atelier-indigo";

    root.dataset.theme = cleanMode;
    root.classList.toggle("dark", cleanMode === "dark");
    if (cleanPreset === "atelier-indigo") {
      delete root.dataset.preset;
    } else {
      root.dataset.preset = cleanPreset;
    }

    try {
      localStorage.setItem(THEME_MODE_KEY, cleanMode);
      localStorage.setItem(THEME_PRESET_KEY, cleanPreset);
    } catch (_err) {
      // Ignore storage failures in restricted contexts.
    }

    document.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      const active = btn.getAttribute("data-theme-mode") === cleanMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    document.querySelectorAll("[data-theme-preset]").forEach((btn) => {
      const active = btn.getAttribute("data-theme-preset") === cleanPreset;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    document.querySelectorAll("[data-theme-select]").forEach((sel) => {
      sel.value = cleanPreset;
    });

    window.dispatchEvent(
      new CustomEvent("sk:themechange", { detail: { mode: cleanMode, preset: cleanPreset } })
    );
  }

  function initThemeControls() {
    let savedMode = "light";
    let savedPreset = "atelier-indigo";
    try {
      savedMode = localStorage.getItem(THEME_MODE_KEY) || root.dataset.theme || "light";
      savedPreset = localStorage.getItem(THEME_PRESET_KEY) || root.dataset.preset || "atelier-indigo";
    } catch (_err) {
      // Keep defaults when storage is unavailable.
    }
    applyTheme(savedMode, savedPreset);

    document.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.getAttribute("data-theme-mode"), root.dataset.preset || "atelier-indigo");
      });
    });

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = root.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(nextMode, root.dataset.preset || "atelier-indigo");
      });
    });

    document.querySelectorAll("[data-theme-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(root.dataset.theme || "light", btn.getAttribute("data-theme-preset"));
      });
    });

    document.querySelectorAll("[data-theme-select]").forEach((sel) => {
      sel.addEventListener("change", () => {
        applyTheme(root.dataset.theme || "light", sel.value);
      });
    });
  }

  function initScrollProgress() {
    const bar = document.getElementById("sk-scroll-progress");
    if (!bar) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  function initReveals() {
    const items = Array.from(document.querySelectorAll("[data-reveal]"));
    if (items.length === 0) return;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );

    items.forEach((el) => observer.observe(el));

    // Failsafe ensure everything reveals even if a viewport check is missed.
    window.setTimeout(() => {
      items.forEach((el) => el.classList.add("is-visible"));
    }, 900);
  }

  function easeOutExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function initCountUps() {
    const nodes = Array.from(document.querySelectorAll("[data-countup]"));
    if (nodes.length === 0 || reducedMotion) return;

    const animateNode = (el) => {
      const original = el.dataset.originalText || el.textContent.trim();
      el.dataset.originalText = original;

      const match = original.match(/^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/);
      if (!match) return;

      const prefix = match[1];
      const numStr = match[2];
      const suffix = match[3];
      const target = Number.parseFloat(numStr);
      if (!Number.isFinite(target) || target === 0) return;

      const decimals = (numStr.split(".")[1] || "").length;
      const start = performance.now();
      const duration = 1050;

      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        if (progress >= 1) {
          el.textContent = original;
          return;
        }
        const value = target * easeOutExpo(progress);
        el.textContent = `${prefix}${value.toFixed(decimals)}${suffix}`;
        window.requestAnimationFrame(step);
      };

      window.requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach(animateNode);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            animateNode(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    nodes.forEach((el) => io.observe(el));
  }

  function initSpotlightCards() {
    if (!desktopMouse) return;

    document.querySelectorAll(".bento-card").forEach((card) => {
      let raf = 0;
      let mx = 0;
      let my = 0;

      card.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        mx = e.clientX - rect.left;
        my = e.clientY - rect.top;
        if (!raf) {
          raf = window.requestAnimationFrame(() => {
            card.style.setProperty("--mx", `${mx.toFixed(0)}px`);
            card.style.setProperty("--my", `${my.toFixed(0)}px`);
            card.style.setProperty("--spot-op", "1");
            raf = 0;
          });
        }
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--spot-op", "0");
      });
    });
  }

  function initMagneticButtons() {
    if (!desktopMouse) return;

    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      const strength = 5;
      btn.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        btn.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  function initCustomCursor() {
    const ring = document.getElementById("sk-cursor-ring");
    if (!ring || !desktopMouse) return;

    let tx = -120;
    let ty = -120;
    let cx = -120;
    let cy = -120;
    let visible = false;
    let hovering = false;

    const tick = () => {
      cx += (tx - cx) * 0.24;
      cy += (ty - cy) * 0.24;
      const scale = hovering ? 1.75 : 1;
      ring.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;
      ring.style.opacity = visible ? "0.78" : "0";
      ring.style.borderColor = hovering ? "var(--accent-display)" : "var(--ink)";
      window.requestAnimationFrame(tick);
    };

    window.addEventListener(
      "mousemove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        visible = true;
        const target = e.target instanceof Element ? e.target : null;
        hovering = Boolean(target && target.closest("a, button, input, select, textarea, label"));
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      visible = false;
    });

    window.requestAnimationFrame(tick);
  }

  function initAuthVisualEffects() {
    if (!desktopMouse) return;

    const aperture = document.querySelector("[data-aperture]");
    if (aperture) {
      aperture.style.transform = "scale(0.94)";
      aperture.style.opacity = "0.72";
      aperture.style.transition = "transform 700ms cubic-bezier(0.16, 1, 0.3, 1), opacity 600ms ease";
      window.requestAnimationFrame(() => {
        aperture.style.transform = "scale(1)";
        aperture.style.opacity = "1";
      });
    }

    const parallax = document.querySelector("[data-parallax]");
    const tilt = document.querySelector("[data-tilt]");

    const updateScrollMotion = () => {
      const ratio = Math.min(1, Math.max(-1, window.scrollY / 400));
      if (parallax) {
        parallax.style.transform = `translate3d(0, ${(ratio * 14).toFixed(1)}px, 0)`;
      }
      if (tilt) {
        tilt.style.transform = `rotate(${(-1.2 + ratio * 2.4).toFixed(2)}deg) translate3d(0, ${(ratio * -8).toFixed(1)}px, 0)`;
      }
    };

    if (parallax || tilt) {
      window.addEventListener("scroll", updateScrollMotion, { passive: true });
      updateScrollMotion();
    }

    if (tilt) {
      tilt.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = tilt.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        tilt.style.transform = `perspective(700px) rotateX(${(-ny * 4).toFixed(2)}deg) rotateY(${(nx * 4).toFixed(2)}deg)`;
      });
      tilt.addEventListener("pointerleave", () => {
        updateScrollMotion();
      });
    }
  }

  function initEntranceCurtain() {
    const curtain = document.getElementById("sk-entrance-curtain");
    document.querySelectorAll("[data-logout-form]").forEach((form) => {
      form.addEventListener("submit", () => {
        try {
          sessionStorage.removeItem(CURTAIN_KEY);
        } catch (_err) {
          // Ignore storage error.
        }
      });
    });

    if (!curtain) return;
    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(CURTAIN_KEY) === "1";
    } catch (_err) {
      alreadyShown = true;
    }

    if (reducedMotion || alreadyShown) {
      curtain.remove();
      return;
    }

    try {
      sessionStorage.setItem(CURTAIN_KEY, "1");
    } catch (_err) {
      // Ignore storage error.
    }

    window.requestAnimationFrame(() => curtain.classList.add("is-active"));
    window.setTimeout(() => {
      curtain.classList.add("is-leaving");
      window.setTimeout(() => curtain.remove(), 600);
    }, 760);
  }

  function initSlidingTabs() {
    document.querySelectorAll("[data-sliding-tabs]").forEach((group) => {
      const indicator = group.querySelector(".sk-sliding-indicator");
      const active = group.querySelector(".is-active");
      if (!indicator || !active) return;

      const positionTo = (el) => {
        const left = el.offsetLeft - 4;
        indicator.style.width = `${el.offsetWidth}px`;
        indicator.style.transform = `translate3d(${left}px, 0, 0)`;
      };

      positionTo(active);
      window.addEventListener("resize", () => positionTo(group.querySelector(".is-active") || active));
    });
  }

  function initToasts() {
    const viewport = document.getElementById("sk-toast-viewport");
    const sources = Array.from(document.querySelectorAll("[data-flash-msg]"));
    if (!viewport || sources.length === 0) return;

    sources.forEach((src, idx) => {
      const text = src.textContent.trim();
      if (!text) return;

      const toast = document.createElement("div");
      toast.className = "sk-toast";

      const left = document.createElement("div");
      left.style.display = "flex";
      left.style.alignItems = "center";
      left.style.gap = "10px";

      const badge = document.createElement("span");
      badge.className = "font-mono-label";
      badge.style.color = "var(--monolith-accent)";
      badge.textContent = "NOTE";

      const msg = document.createElement("span");
      msg.style.fontSize = "13px";
      msg.style.fontWeight = "600";
      msg.textContent = text;

      const close = document.createElement("button");
      close.type = "button";
      close.className = "sk-btn sk-btn-sm";
      close.style.background = "transparent";
      close.style.color = "var(--monolith-ink)";
      close.style.padding = "2px 6px";
      close.setAttribute("aria-label", "Dismiss");
      close.textContent = "×";

      const dismiss = () => {
        toast.classList.remove("is-open");
        window.setTimeout(() => toast.remove(), 220);
      };
      close.addEventListener("click", dismiss);

      left.append(badge, msg);
      toast.append(left, close);
      viewport.appendChild(toast);

      window.setTimeout(() => toast.classList.add("is-open"), 30 + idx * 60);
      window.setTimeout(dismiss, 4500 + idx * 500);
    });
  }

  function initModalsAndOverlays() {
    const commandModal = document.getElementById("sk-command-modal");
    const shortcutsModal = document.getElementById("sk-shortcuts-modal");
    const confirmModal = document.getElementById("sk-confirm-modal");
    const tourModal = document.getElementById("sk-tour-modal");
    const tourFloat = document.getElementById("sk-tour-float");

    const allModals = [commandModal, shortcutsModal, confirmModal, tourModal].filter(Boolean);
    const closeAll = () => allModals.forEach((m) => m.classList.remove("is-open"));

    allModals.forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeAll();
      });
      modal.querySelectorAll("[data-modal-close]").forEach((btn) => {
        btn.addEventListener("click", closeAll);
      });
    });

    // Command Palette
    if (commandModal) {
      const input = commandModal.querySelector("[data-cmd-input]");
      const items = Array.from(commandModal.querySelectorAll("[data-cmd-item]"));
      let selected = 0;

      const renderFilter = () => {
        const q = (input ? input.value : "").trim().toLowerCase();
        const visible = [];
        items.forEach((item) => {
          const match = !q || item.textContent.toLowerCase().includes(q);
          item.style.display = match ? "flex" : "none";
          if (match) visible.push(item);
        });
        selected = Math.min(selected, Math.max(0, visible.length - 1));
        visible.forEach((item, idx) => {
          item.style.background = idx === selected ? "var(--paper-2)" : "transparent";
        });
        return visible;
      };

      const openCommand = () => {
        closeAll();
        commandModal.classList.add("is-open");
        if (input) {
          input.value = "";
          renderFilter();
          window.setTimeout(() => input.focus(), 20);
        }
      };

      document.querySelectorAll("[data-open-command]").forEach((btn) => {
        btn.addEventListener("click", openCommand);
      });

      if (input) {
        input.addEventListener("input", () => {
          selected = 0;
          renderFilter();
        });
        input.addEventListener("keydown", (e) => {
          const visible = renderFilter();
          if (e.key === "ArrowDown" && visible.length) {
            e.preventDefault();
            selected = Math.min(visible.length - 1, selected + 1);
            renderFilter();
          } else if (e.key === "ArrowUp" && visible.length) {
            e.preventDefault();
            selected = Math.max(0, selected - 1);
            renderFilter();
          } else if (e.key === "Enter" && visible[selected]) {
            e.preventDefault();
            visible[selected].click();
          }
        });
      }

      items.forEach((item) => {
        item.addEventListener("click", () => {
          const href = item.getAttribute("data-href");
          const action = item.getAttribute("data-cmd-action");
          closeAll();
          if (href) {
            window.location.assign(href);
          } else if (action === "toggle-theme") {
            const next = root.dataset.theme === "dark" ? "light" : "dark";
            applyTheme(next, root.dataset.preset || "atelier-indigo");
          } else if (action === "open-shortcuts" && shortcutsModal) {
            shortcutsModal.classList.add("is-open");
          } else if (action === "open-tour" && tourModal) {
            tourModal.classList.add("is-open");
          } else if (action === "toggle-lang") {
            const form = document.querySelector("[data-lang-toggle-form]");
            if (form) form.submit();
          }
        });
      });

      window.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          if (commandModal.classList.contains("is-open")) {
            closeAll();
          } else {
            openCommand();
          }
        }
      });
    }

    // Shortcuts Modal (?)
    if (shortcutsModal) {
      document.querySelectorAll("[data-open-shortcuts]").forEach((btn) => {
        btn.addEventListener("click", () => {
          closeAll();
          shortcutsModal.classList.add("is-open");
        });
      });

      window.addEventListener("keydown", (e) => {
        const tag = (e.target && e.target.tagName) || "";
        const editing = ["INPUT", "TEXTAREA", "SELECT"].includes(tag) || (e.target && e.target.isContentEditable);
        if (e.key === "Escape") {
          closeAll();
        } else if (!editing && e.key === "?") {
          e.preventDefault();
          if (shortcutsModal.classList.contains("is-open")) {
            closeAll();
          } else {
            closeAll();
            shortcutsModal.classList.add("is-open");
          }
        }
      });
    }

    // Confirm Dialog for Soft Delete
    if (confirmModal) {
      let pendingForm = null;
      const acceptBtn = confirmModal.querySelector("[data-confirm-accept]");
      const msgNode = confirmModal.querySelector("[data-confirm-body]");

      document.querySelectorAll("[data-confirm-form]").forEach((form) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          pendingForm = form;
          if (msgNode) {
            msgNode.textContent = form.getAttribute("data-confirm-text") || msgNode.textContent;
          }
          closeAll();
          confirmModal.classList.add("is-open");
        });
      });

      if (acceptBtn) {
        acceptBtn.addEventListener("click", () => {
          if (pendingForm) {
            const target = pendingForm;
            pendingForm = null;
            closeAll();
            HTMLFormElement.prototype.submit.call(target);
          }
        });
      }
    }

    // First-Visit Non-Blocking Tour + Modal Re-trigger
    const markTourDone = () => {
      try {
        localStorage.setItem(TOUR_KEY, "1");
      } catch (_err) {
        // Ignore storage error.
      }
    };

    if (tourFloat) {
      let done = true;
      try {
        done = localStorage.getItem(TOUR_KEY) === "1";
      } catch (_err) {
        done = true;
      }

      if (!done) {
        tourFloat.classList.add("is-open");
      }

      const steps = Array.from(tourFloat.querySelectorAll("[data-tour-step]"));
      let stepIdx = 0;
      const showStep = (nextIdx) => {
        stepIdx = Math.max(0, Math.min(steps.length - 1, nextIdx));
        steps.forEach((s, i) => {
          s.style.display = i === stepIdx ? "block" : "none";
        });
        const counter = tourFloat.querySelector("[data-tour-counter]");
        if (counter) counter.textContent = `0${stepIdx + 1} / 0${steps.length}`;
        const nextBtn = tourFloat.querySelector("[data-tour-next]");
        const doneBtn = tourFloat.querySelector("[data-tour-finish]");
        if (nextBtn) nextBtn.style.display = stepIdx < steps.length - 1 ? "inline-flex" : "none";
        if (doneBtn) doneBtn.style.display = stepIdx === steps.length - 1 ? "inline-flex" : "none";
      };

      if (steps.length > 0) showStep(0);

      tourFloat.querySelectorAll("[data-tour-next]").forEach((btn) => {
        btn.addEventListener("click", () => showStep(stepIdx + 1));
      });
      tourFloat.querySelectorAll("[data-tour-finish], [data-tour-dismiss]").forEach((btn) => {
        btn.addEventListener("click", () => {
          markTourDone();
          tourFloat.classList.remove("is-open");
        });
      });
    }

    if (tourModal) {
      document.querySelectorAll("[data-open-tour]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (tourFloat) tourFloat.classList.remove("is-open");
          closeAll();
          tourModal.classList.add("is-open");
          markTourDone();
        });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initThemeControls();
    initScrollProgress();
    initReveals();
    initCountUps();
    initSpotlightCards();
    initMagneticButtons();
    initCustomCursor();
    initAuthVisualEffects();
    initEntranceCurtain();
    initSlidingTabs();
    initToasts();
    initModalsAndOverlays();
  });
})();
