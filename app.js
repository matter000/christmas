/* ==========================================================================
   松间星愿 NOËL — interactions & the handmade SVG Christmas tree
   No dependencies. Everything is stored locally in this browser.
   ========================================================================== */

(() => {
  'use strict';

  /* ---------- Small helpers ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const storage = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },
  };

  const pad2 = (number) => String(number).padStart(2, '0');
  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (character) => {
      const entities = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character];
    });

  /* Seeded pseudo-random numbers keep the hand-drawn tree identical on every load. */
  const seeded = (index, seed) => {
    const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };

  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const SITE_URL = 'https://matter000.github.io/christmas/';
  const todayStamp = () => {
    const now = new Date();
    return `${pad2(now.getMonth() + 1)}.${pad2(now.getDate())}`;
  };

  /* Copy text with a graceful fallback for insecure contexts / older browsers. */
  async function copyText(text) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (error) {
      copied = false;
    }
    if (!copied) {
      try {
        const previousFocus = document.activeElement;
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.top = '-1000px';
        helper.style.opacity = '0';
        // A modal <dialog> makes the rest of the page inert, so keep the helper inside it.
        const host = document.querySelector('dialog[open]') || document.body;
        host.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        helper.remove();
        if (copied && previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
          previousFocus.focus({ preventScroll: true });
        }
      } catch (error) {
        copied = false;
      }
    }
    return copied;
  }

  /* ==========================================================================
     Sound — a tiny music-box lullaby composed in C major, no audio files needed
     ========================================================================== */
  const SoundEngine = (() => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    let context = null;
    let musicGain = null;
    let sfxGain = null;
    let playing = false;
    let loopTimer = null;
    const activeOscillators = new Set();
    const BEAT = 60 / 72;

    const BARS = [
      { root: 48, tones: [60, 64, 67, 71], melody: [[0, 76], [2, 79]] }, // Cmaj7
      { root: 45, tones: [57, 60, 64, 67], melody: [[0, 72], [2, 76]] }, // Am7
      { root: 41, tones: [53, 57, 60, 64], melody: [[0, 76], [2, 72]] }, // Fmaj7
      { root: 43, tones: [55, 59, 62, 64], melody: [[0, 74], [2, 71]] }, // G6
      { root: 45, tones: [57, 60, 64, 67], melody: [[0, 72], [2, 76]] }, // Am7
      { root: 41, tones: [53, 57, 60, 64], melody: [[0, 76], [2, 72]] }, // Fmaj7
      { root: 48, tones: [60, 64, 67, 71], melody: [[0, 79], [2, 76]] }, // Cmaj7
      { root: 43, tones: [55, 59, 62, 64], melody: [[0, 74], [2, 71]] }, // G6
    ];

    const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    function ensureContext() {
      if (!AudioContextClass) return null;
      if (!context) {
        context = new AudioContextClass();
        musicGain = context.createGain();
        musicGain.gain.value = 0;
        musicGain.connect(context.destination);
        sfxGain = context.createGain();
        sfxGain.gain.value = 0.92;
        sfxGain.connect(context.destination);
      }
      if (context.state === 'suspended') {
        context.resume().catch(() => {});
      }
      return context;
    }

    function tone(target, { midi, at, duration, peak, attack = 0.008, partials = [[1, 1, 1]] }) {
      if (!context || !target) return;
      partials.forEach(([ratio, level, decay = 1]) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const end = at + duration * decay;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(midiToFreq(midi) * ratio, at);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak * level), at + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(end, at + attack + 0.05));
        oscillator.connect(gain);
        gain.connect(target);
        oscillator.start(at);
        oscillator.stop(end + 0.08);
        activeOscillators.add(oscillator);
        oscillator.onended = () => {
          activeOscillators.delete(oscillator);
          try {
            gain.disconnect();
          } catch (error) {
            /* already disconnected */
          }
        };
      });
    }

    function scheduleLoop() {
      if (!context || !playing) return;
      const start = context.currentTime + 0.1;
      BARS.forEach((bar, barIndex) => {
        const barStart = start + barIndex * 4 * BEAT;

        // Soft sustained pad underneath the music box.
        [bar.root, bar.root + 7, bar.root + 12, bar.tones[2]].forEach((midi, index) => {
          tone(musicGain, {
            midi,
            at: barStart + index * 0.015,
            duration: 4.5,
            peak: index === 0 ? 0.011 : 0.006,
            attack: 0.75,
            partials: [[1, 1, 1], [2, 0.1, 0.82]],
          });
        });

        // Gently rolling music-box arpeggio.
        const pattern = [0, 1, 2, 3, 2, 1, 2, 3];
        pattern.forEach((toneIndex, step) => {
          tone(musicGain, {
            midi: bar.tones[toneIndex],
            at: barStart + step * 0.5 * BEAT,
            duration: 1.7,
            peak: step === 0 ? 0.021 : 0.014,
            attack: 0.006,
            partials: [[1, 1, 1], [2, 0.27, 0.55], [3, 0.07, 0.35]],
          });
        });

        // A sparse melody, like a star every other bar.
        bar.melody.forEach(([beat, midi]) => {
          tone(musicGain, {
            midi,
            at: barStart + beat * BEAT,
            duration: 2.5,
            peak: 0.028,
            attack: 0.01,
            partials: [[1, 1, 1], [2, 0.19, 0.5], [3, 0.055, 0.32]],
          });
        });
      });
      const loopMs = BARS.length * 4 * BEAT * 1000;
      loopTimer = window.setTimeout(scheduleLoop, Math.max(1000, loopMs - 170));
    }

    function stopMusic() {
      if (!context) return;
      playing = false;
      if (loopTimer) {
        window.clearTimeout(loopTimer);
        loopTimer = null;
      }
      const now = context.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(musicGain.gain.value, now);
      musicGain.gain.linearRampToValueAtTime(0, now + 0.35);
      activeOscillators.forEach((oscillator) => {
        try {
          oscillator.stop(now + 0.4);
        } catch (error) {
          /* oscillator may already have finished */
        }
      });
    }

    async function toggle() {
      const ctx = ensureContext();
      if (!ctx) return { ok: false, playing: false };
      try {
        if (ctx.state === 'suspended') await ctx.resume();
      } catch (error) {
        /* resume can still be retried by the next click */
      }
      if (playing) {
        stopMusic();
        return { ok: true, playing: false };
      }
      playing = true;
      const now = ctx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(musicGain.gain.value, now);
      musicGain.gain.linearRampToValueAtTime(0.9, now + 1.1);
      scheduleLoop();
      return { ok: true, playing: true };
    }

    function chime(kind = 'star') {
      const ctx = ensureContext();
      if (!ctx) return;
      const sequences = {
        star: [[0, 84], [0.075, 88], [0.15, 91], [0.24, 96]],
        wish: [[0, 79], [0.1, 84], [0.2, 88]],
        gift: [[0, 72], [0.08, 76], [0.16, 79], [0.24, 84]],
        blessing: [[0, 76], [0.09, 79], [0.18, 84], [0.27, 88], [0.36, 91]],
        lampOn: [[0, 67], [0.1, 72]],
        lampOff: [[0, 67], [0.1, 64]],
      };
      const sequence = sequences[kind] || sequences.star;
      const start = ctx.currentTime + 0.035;
      const peak = kind === 'star' ? 0.025 : 0.019;
      sequence.forEach(([offset, midi]) => {
        tone(sfxGain, {
          midi,
          at: start + offset,
          duration: 1.55,
          peak,
          attack: 0.006,
          partials: [[1, 1, 1], [2, 0.22, 0.55], [3, 0.06, 0.34]],
        });
      });
    }

    return {
      supported: Boolean(AudioContextClass),
      toggle,
      chime,
      isPlaying: () => playing,
    };
  })();

  /* ==========================================================================
     Header, mobile navigation & scroll spy
     ========================================================================== */
  function initHeader() {
    const header = $('.site-header');
    if (!header) return;

    const menuToggle = $('#menu-toggle');
    const links = $('#primary-nav');
    const backdrop = $('#nav-backdrop');
    const dock = $('#mobile-dock');
    const hero = $('.hero');
    const footer = $('.site-footer');

    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };

    const updateDock = () => {
      if (!dock || !hero) return;
      const threshold = Math.max(
        window.innerHeight * 0.55,
        hero.offsetHeight - window.innerHeight * 0.28
      );
      const footerNear = footer
        ? footer.getBoundingClientRect().top < window.innerHeight * 0.86
        : false;
      dock.classList.toggle(
        'is-visible',
        window.innerWidth <= 760 && window.scrollY > threshold && !footerNear
      );
    };

    const updateChrome = () => {
      updateHeader();
      updateDock();
    };
    updateChrome();
    window.addEventListener('scroll', updateChrome, { passive: true });
    window.addEventListener('resize', updateDock, { passive: true });
    window.addEventListener('load', updateChrome, { once: true });

    if (!menuToggle || !links) return;

    const closeMenu = ({ restoreFocus = false } = {}) => {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', '打开导航菜单');
      links.classList.remove('is-open');
      backdrop?.classList.remove('is-visible');
      document.body.classList.remove('menu-open');
      document.documentElement.classList.remove('menu-open');
      if (restoreFocus) menuToggle.focus();
    };

    const openMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', '关闭导航菜单');
      links.classList.add('is-open');
      backdrop?.classList.add('is-visible');
      document.body.classList.add('menu-open');
      document.documentElement.classList.add('menu-open');
      window.setTimeout(() => {
        if (menuToggle.getAttribute('aria-expanded') === 'true') {
          links.querySelector('a')?.focus({ preventScroll: true });
        }
      }, 70);
    };

    menuToggle.addEventListener('click', () => {
      if (menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
      } else {
        openMenu();
      }
    });

    links.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });

    backdrop?.addEventListener('click', () => closeMenu({ restoreFocus: true }));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu({ restoreFocus: true });
    });

    document.addEventListener('click', (event) => {
      if (menuToggle.getAttribute('aria-expanded') === 'true' && !header.contains(event.target)) {
        closeMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) closeMenu();
    });

    const typingSelector = 'textarea, input[type="text"], input[type="email"], input[type="search"]';
    const isTypingField = (target) =>
      target instanceof Element && Boolean(target.closest(typingSelector));

    document.addEventListener('focusin', (event) => {
      if (isTypingField(event.target)) document.body.classList.add('is-typing');
    });
    document.addEventListener('focusout', (event) => {
      if (!isTypingField(event.target)) return;
      window.setTimeout(() => {
        if (!isTypingField(document.activeElement)) document.body.classList.remove('is-typing');
      }, 60);
    });

    // Scroll spy: light up the link of the section currently in the middle of the viewport.
    const navLinks = $$('a[data-nav]');
    const sections = Array.from(new Set(navLinks.map((link) => link.dataset.nav)))
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
              const active = link.dataset.nav === entry.target.id;
              link.classList.toggle('is-active', active);
              if (active) {
                link.setAttribute('aria-current', 'true');
              } else {
                link.removeAttribute('aria-current');
              }
            });
          });
        },
        { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
      );
      sections.forEach((section) => spy.observe(section));
    }
  }

  /* ==========================================================================
     Countdown
     ========================================================================== */
  function initCountdown() {
    const label = $('#countdown-label');
    const parts = {
      days: $('#cd-days'),
      hours: $('#cd-hours'),
      minutes: $('#cd-minutes'),
      seconds: $('#cd-seconds'),
    };
    if (!label || !parts.days) return;

    const update = () => {
      const now = new Date();
      const year = now.getFullYear();
      const christmas = new Date(year, 11, 25, 0, 0, 0, 0);
      const christmasEnds = new Date(year, 11, 26, 0, 0, 0, 0);

      if (now >= christmas && now < christmasEnds) {
        label.textContent = '今天是圣诞节 · 圣诞快乐';
        Object.values(parts).forEach((element) => {
          if (element) element.textContent = '00';
        });
        return;
      }

      let target = christmas;
      if (now >= christmasEnds) {
        target = new Date(year + 1, 11, 25, 0, 0, 0, 0);
        label.textContent = '距离下个圣诞节';
      } else {
        label.textContent = '距离圣诞节';
      }

      const remaining = Math.max(0, target.getTime() - now.getTime());
      const totalSeconds = Math.floor(remaining / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      parts.days.textContent = pad2(days);
      parts.hours.textContent = pad2(hours);
      parts.minutes.textContent = pad2(minutes);
      parts.seconds.textContent = pad2(seconds);
    };

    update();
    window.setInterval(update, 1000);
  }

  /* ==========================================================================
     Scroll reveal
     ========================================================================== */
  let revealObserver = null;

  function observeReveal(root = document) {
    const elements = root.matches && root.matches('.reveal')
      ? [root]
      : $$('.reveal', root);
    if (!elements.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }
    if (!revealObserver) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }
    elements.forEach((element) => revealObserver.observe(element));
  }

  function initReveal() {
    if (!('IntersectionObserver' in window) || reducedMotion) {
      $$('.reveal').forEach((element) => element.classList.add('is-visible'));
      return;
    }
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -38px 0px' }
    );
    $$('.reveal').forEach((element) => revealObserver.observe(element));
  }

  /* ==========================================================================
     The Christmas tree — hand-built SVG
     ========================================================================== */
  const CX = 320;

  const TIERS = [
    { apexY: 337, baseY: 600, topHalf: 24, bottomHalf: 248, lobes: 8, seed: 5 },
    { apexY: 260, baseY: 504, topHalf: 18, bottomHalf: 203, lobes: 7, seed: 3 },
    { apexY: 180, baseY: 404, topHalf: 14, bottomHalf: 157, lobes: 6, seed: 1 },
    { apexY: 102, baseY: 305, topHalf: 8, bottomHalf: 112, lobes: 5, seed: 4 },
    { apexY: 68, baseY: 214, topHalf: 4, bottomHalf: 64, lobes: 4, seed: 2 },
  ];

  const ORB_IDS = {
    pine: 'orbPine',
    berry: 'orbBerry',
    gold: 'orbGold',
    blue: 'orbBlue',
    ivory: 'orbIvory',
  };

  const ORNAMENTS = [
    { x: 300, y: 232, r: 8.5, color: 'berry', delay: -2.1, dur: 5.1 },
    { x: 344, y: 214, r: 9, color: 'gold', delay: -0.8, dur: 5.7 },
    { x: 263, y: 284, r: 11, color: 'gold', delay: -3.2, dur: 5.4 },
    { x: 318, y: 267, r: 12, color: 'berry', delay: -1.4, dur: 6.1 },
    { x: 373, y: 286, r: 9, color: 'blue', delay: -2.8, dur: 5.8 },
    { x: 224, y: 360, r: 13, color: 'berry', delay: -1.8, dur: 6.2 },
    { x: 278, y: 333, r: 9, color: 'ivory', delay: -4.1, dur: 5.2 },
    { x: 332, y: 362, r: 12, color: 'pine', delay: -2.5, dur: 5.9 },
    { x: 397, y: 343, r: 10, color: 'gold', delay: -0.5, dur: 5.5 },
    { x: 190, y: 441, r: 12, color: 'gold', delay: -3.6, dur: 6 },
    { x: 248, y: 407, r: 9, color: 'blue', delay: -1.1, dur: 5.3 },
    { x: 306, y: 449, r: 14, color: 'berry', delay: -2.9, dur: 6.3 },
    { x: 368, y: 421, r: 9, color: 'ivory', delay: -0.4, dur: 5.6 },
    { x: 432, y: 452, r: 12, color: 'pine', delay: -1.9, dur: 5.9 },
    { x: 168, y: 509, r: 11, color: 'gold', delay: -2.2, dur: 5.7 },
    { x: 225, y: 469, r: 10, color: 'berry', delay: -4.4, dur: 6.1 },
    { x: 281, y: 506, r: 9, color: 'ivory', delay: -1.2, dur: 5.1 },
    { x: 339, y: 474, r: 10, color: 'blue', delay: -3.3, dur: 5.8 },
    { x: 402, y: 498, r: 12, color: 'gold', delay: -0.7, dur: 5.5 },
    { x: 471, y: 512, r: 13, color: 'berry', delay: -2.6, dur: 6 },
    { x: 198, y: 573, r: 12, color: 'berry', delay: -1.5, dur: 5.6 },
    { x: 270, y: 552, r: 8, color: 'gold', delay: -3.8, dur: 5.2 },
    { x: 335, y: 578, r: 10, color: 'pine', delay: -0.9, dur: 5.8 },
    { x: 397, y: 548, r: 9, color: 'ivory', delay: -2.3, dur: 5.4 },
    { x: 455, y: 573, r: 12, color: 'gold', delay: -4.1, dur: 6.1 },
  ];

  const WISH_SLOTS = [
    { x: 286, y: 193, r: 7.5 },
    { x: 365, y: 245, r: 8.5 },
    { x: 252, y: 322, r: 9 },
    { x: 386, y: 382, r: 9 },
    { x: 199, y: 396, r: 8.5 },
    { x: 348, y: 430, r: 9 },
    { x: 234, y: 535, r: 10 },
    { x: 421, y: 533, r: 8.5 },
    { x: 302, y: 523, r: 8 },
    { x: 472, y: 466, r: 8.5 },
    { x: 350, y: 184, r: 7.5 },
    { x: 170, y: 550, r: 7.5 },
  ];

  const LIGHT_PATHS = [
    { d: 'M264 151 C281 171 300 174 320 158 C341 142 360 170 378 165', step: 34 },
    { d: 'M245 251 C267 278 290 286 320 261 C350 236 378 286 401 252', step: 36 },
    { d: 'M196 359 C228 389 269 397 320 365 C373 330 421 393 447 359', step: 38 },
    { d: 'M168 458 C208 492 262 504 320 468 C380 431 436 496 472 458', step: 40 },
    { d: 'M140 548 C186 586 251 598 320 565 C389 533 459 587 503 548', step: 41 },
  ];

  const SKY_STARS = [
    { x: 92, y: 128, s: 1.05, delay: -1.2, dur: 4.6 },
    { x: 154, y: 68, s: 0.62, delay: -2.4, dur: 5.2 },
    { x: 498, y: 82, s: 0.82, delay: -0.4, dur: 4.2 },
    { x: 565, y: 166, s: 0.7, delay: -1.8, dur: 5.4 },
    { x: 585, y: 310, s: 0.52, delay: -2.7, dur: 4.8 },
    { x: 68, y: 320, s: 0.64, delay: -0.9, dur: 5.6 },
    { x: 88, y: 490, s: 0.82, delay: -1.5, dur: 4.5 },
    { x: 200, y: 42, s: 0.55, delay: -3.1, dur: 5.1 },
    { x: 416, y: 42, s: 0.7, delay: -2, dur: 4.7 },
    { x: 554, y: 458, s: 0.56, delay: -0.6, dur: 5.3 },
    { x: 112, y: 220, s: 0.42, delay: -1.1, dur: 5.8 },
    { x: 505, y: 234, s: 0.45, delay: -2.2, dur: 4.4 },
    { x: 522, y: 566, s: 0.65, delay: -1.5, dur: 5 },
    { x: 108, y: 602, s: 0.5, delay: -2.6, dur: 4.9 },
  ];

  const SKY_DOTS = [
    [64, 226, 1.5], [128, 174, 1.2], [174, 120, 1.5], [212, 96, 1],
    [470, 136, 1.1], [526, 118, 1.4], [572, 248, 1.2], [598, 384, 1.5],
    [532, 382, 1], [66, 420, 1.2], [58, 554, 1.5], [146, 466, 1],
    [116, 670, 1.4], [216, 694, 1.2], [398, 704, 1.1], [498, 660, 1.4],
    [584, 608, 1.2], [596, 498, 1], [260, 26, 1.1], [360, 22, 1.3],
  ];

  function buildTierGeometry(tier, index) {
    const leftX = CX - tier.bottomHalf;
    const rightX = CX + tier.bottomHalf;
    let d = `M${CX} ${tier.apexY} C${CX - tier.topHalf - 12} ${tier.apexY + 34} ${leftX + 36} ${tier.baseY - 82} ${leftX} ${tier.baseY - 6}`;
    const lobes = [];
    let x0 = leftX;
    let y0 = tier.baseY - 6;
    for (let i = 0; i < tier.lobes; i += 1) {
      const x1 = leftX + 2 * tier.bottomHalf * ((i + 1) / tier.lobes);
      const y1 = i === tier.lobes - 1
        ? tier.baseY - 6
        : tier.baseY - 12 - 6 * seeded(i + index * 3, tier.seed);
      const ctrlX = (x0 + x1) / 2;
      const ctrlY = tier.baseY + 17 + 8 * seeded(i * 2 + 1, tier.seed);
      d += ` Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      lobes.push({ x0, y0, x1, y1, ctrlX, ctrlY });
      x0 = x1;
      y0 = y1;
    }
    d += ` C${rightX - 36} ${tier.baseY - 82} ${CX + tier.topHalf + 12} ${tier.apexY + 34} ${CX} ${tier.apexY} Z`;
    return { d, lobes };
  }

  function tierMarkup(tier, index) {
    const { d, lobes } = buildTierGeometry(tier, index);
    const gradient = index % 2 === 0 ? 'tierGradA' : 'tierGradB';
    let snow = '';
    lobes.forEach((lobe, lobeIndex) => {
      const chance = seeded(lobeIndex * 5 + index * 11, tier.seed);
      if (chance <= 0.34) return;
      const span = lobe.x1 - lobe.x0;
      const startX = lobe.x0 + span * 0.15;
      const endX = lobe.x1 - span * 0.15;
      const lift = 9 + seeded(lobeIndex + 2, index + 1) * 4;
      const width = (2.1 + seeded(lobeIndex, index + 2) * 1.2).toFixed(2);
      const opacity = (0.3 + seeded(lobeIndex + 3, index + 5) * 0.3).toFixed(2);
      snow += `<path d="M${startX.toFixed(1)} ${(lobe.y0 - 3).toFixed(1)} Q${lobe.ctrlX.toFixed(1)} ${(lobe.ctrlY - lift).toFixed(1)} ${endX.toFixed(1)} ${(lobe.y1 - 3).toFixed(1)}" fill="none" stroke="#eff3df" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
    });

    let boughs = '';
    for (const side of [-1, 1]) {
      for (let line = 0; line < 3; line += 1) {
        const endX = CX + side * tier.bottomHalf * (0.5 + line * 0.15);
        const endY = tier.baseY - 26 - line * 10;
        const ctrlX = CX + side * tier.bottomHalf * (0.18 + line * 0.08);
        const ctrlY = (tier.apexY + tier.baseY) / 2 + 8 + line * 12;
        boughs += `<path d="M${CX + side * 6} ${tier.apexY + 28} Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}" fill="none" stroke="#c2e3ca" stroke-width="${(1.15 + line * 0.22).toFixed(2)}" stroke-linecap="round" opacity=".095"/>`;
      }
    }

    return `<g>
      <path d="${d}" fill="url(#${gradient})" stroke="#91c6a8" stroke-opacity=".15" stroke-width="1.2" stroke-linejoin="round"/>
      ${boughs}
      ${snow}
    </g>`;
  }

  function ornamentMarkup(ornament) {
    const r = ornament.r;
    const sparkle = r >= 10
      ? `<path d="M0 0l1.1 2.5 2.5 1.1-2.5 1.1-1.1 2.5-1.1-2.5-2.5-1.1 2.5-1.1z" fill="#fff3ca" opacity=".88" transform="translate(${(r + 4).toFixed(1)} ${(-r - 1).toFixed(1)})"/>`
      : '';
    return `<g class="bauble" transform="translate(${ornament.x} ${ornament.y})">
      <path d="M0 -17 Q1.7 -11 0 -7" fill="none" stroke="#e8c98b" stroke-width="1.25" opacity=".52"/>
      <g class="bauble__sway" style="--sway-delay:${ornament.delay}s;--sway-dur:${ornament.dur}s">
        <ellipse cx="${(r * 0.18).toFixed(1)}" cy="${(r * 0.55).toFixed(1)}" rx="${(r * 0.8).toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" fill="#03120e" opacity=".18"/>
        <rect x="-4.2" y="-9.5" width="8.4" height="6.5" rx="1.8" fill="url(#capGold)"/>
        <circle r="${r}" fill="url(#${ORB_IDS[ornament.color]})"/>
        <ellipse cx="${(-r * 0.32).toFixed(2)}" cy="${(-r * 0.36).toFixed(2)}" rx="${(r * 0.27).toFixed(2)}" ry="${(r * 0.17).toFixed(2)}" fill="#fff" opacity=".46" transform="rotate(-32 ${(-r * 0.32).toFixed(2)} ${(-r * 0.36).toFixed(2)})"/>
        <path d="M${(-r * 0.55).toFixed(2)} ${(r * 0.22).toFixed(2)} A${(r * 0.62).toFixed(2)} ${(r * 0.62).toFixed(2)} 0 0 0 ${(r * 0.45).toFixed(2)} ${(r * 0.42).toFixed(2)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".28"/>
        ${sparkle}
      </g>
    </g>`;
  }

  function giftMarkup({ x, y, w, h, body, lid, ribbon, rotate = 0 }) {
    const knotX = w / 2;
    const tagY = h * 0.42 + 15;
    const rotateCenter = `${w / 2} ${h / 2}`;
    return `<g transform="translate(${x} ${y}) rotate(${rotate} ${rotateCenter})" filter="url(#softShadow)">
      <ellipse cx="${knotX}" cy="${h + 9}" rx="${(w * 0.56).toFixed(1)}" ry="11" fill="#03110d" opacity=".38"/>
      <rect x="0" y="0" width="${w}" height="${h}" rx="5" fill="url(#${body})"/>
      <rect x="0" y="0" width="${(w * 0.26).toFixed(1)}" height="${h}" rx="5" fill="#fff" opacity=".075"/>
      <rect x="${(knotX - 7).toFixed(1)}" y="0" width="14" height="${h}" fill="url(#${ribbon})"/>
      <rect x="0" y="${(h * 0.4).toFixed(1)}" width="${w}" height="10" fill="url(#${ribbon})" opacity=".95"/>
      <rect x="-7" y="-14" width="${w + 14}" height="22" rx="4" fill="url(#${lid})"/>
      <rect x="${(knotX - 8).toFixed(1)}" y="-14" width="16" height="22" fill="url(#${ribbon})"/>
      <g transform="translate(${knotX} -15)">
        <path d="M0 2 C-20 -17 -34 -8 -27 3 C-22 11 -9 9 0 2Z" fill="url(#${ribbon})" stroke="rgba(255,255,255,.16)" stroke-width=".8"/>
        <path d="M0 2 C20 -17 34 -8 27 3 C22 11 9 9 0 2Z" fill="url(#${ribbon})" stroke="rgba(255,255,255,.16)" stroke-width=".8"/>
        <path d="M0 3 C-9 6 -17 12 -22 20 C-10 20 -3 13 0 3Z" fill="url(#${ribbon})" opacity=".92"/>
        <path d="M0 3 C9 6 17 12 22 20 C10 20 3 13 0 3Z" fill="url(#${ribbon})" opacity=".92"/>
        <ellipse cx="0" cy="2" rx="5" ry="6.5" fill="url(#${ribbon})"/>
      </g>
      <g transform="rotate(7 ${w - 14} ${tagY + 10})">
        <path d="M${w - 22} ${tagY + 8} Q${w - 13} ${tagY - 1} ${w - 7} ${tagY - 2}" fill="none" stroke="#e7c88e" stroke-width="1.1" opacity=".6"/>
        <rect x="${w - 22}" y="${tagY}" width="16" height="22" rx="2.5" fill="#f8eed8"/>
        <circle cx="${w - 18}" cy="${tagY + 4.5}" r="1.5" fill="#a97e49"/>
        <path d="M${w - 17} ${tagY + 11} h8 M${w - 17} ${tagY + 15} h6" stroke="#b99d75" stroke-width="1" stroke-linecap="round" opacity=".7"/>
      </g>
    </g>`;
  }

  function buildTreeSvg(svg) {
    const starsMarkup = SKY_STARS.map(
      (star) => `<g class="sky-star" transform="translate(${star.x} ${star.y}) scale(${star.s})" style="--star-delay:${star.delay}s;--star-dur:${star.dur}s"><path d="M0 -10 C1.3 -2.2 2.2 -1.3 10 0 C2.2 1.3 1.3 2.2 0 10 C-1.3 2.2 -2.2 1.3 -10 0 C-2.2 -1.3 -1.3 -2.2 0 -10Z"/></g>`
    ).join('');

    const dotsMarkup = SKY_DOTS.map(
      ([x, y, r], index) => `<circle class="sky-dot" cx="${x}" cy="${y}" r="${r}" style="--star-delay:${(-index * 0.43).toFixed(2)}s;--star-dur:${(4 + (index % 5) * 0.55).toFixed(2)}s"/>`
    ).join('');

    const ornamentsMarkup = ORNAMENTS.map(ornamentMarkup).join('');

    const lightsMarkup = LIGHT_PATHS.map(
      ({ d }, index) => `<path id="light-path-${index}" class="light-string__wire" d="${d}" fill="none" stroke="#061b14" stroke-width="2.8" stroke-linecap="round"/>
        <path class="light-string__glow" d="${d}" fill="none" stroke="#ffd891" stroke-width="1.4" stroke-linecap="round" filter="url(#glowSoft)"/>`
    ).join('');

    const tiersMarkup = TIERS.map(tierMarkup).join('');

    const giftsMarkup = [
      giftMarkup({ x: 127, y: 602, w: 92, h: 62, body: 'giftRed', lid: 'giftRedLid', ribbon: 'ribbonGold', rotate: -4 }),
      giftMarkup({ x: 405, y: 596, w: 108, h: 70, body: 'giftGreen', lid: 'giftGreenLid', ribbon: 'ribbonRed', rotate: 4 }),
      giftMarkup({ x: 265, y: 636, w: 90, h: 49, body: 'giftIvory', lid: 'giftIvoryLid', ribbon: 'ribbonRed', rotate: -1 }),
    ].join('');

    svg.innerHTML = `
      <defs>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#efd8a3" stop-opacity=".3"/>
          <stop offset=".3" stop-color="#7fbd9f" stop-opacity=".2"/>
          <stop offset=".62" stop-color="#347562" stop-opacity=".1"/>
          <stop offset="1" stop-color="#061a15" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ffe8ad" stop-opacity=".78"/>
          <stop offset=".38" stop-color="#ecc27e" stop-opacity=".3"/>
          <stop offset="1" stop-color="#e9bc75" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="starGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff8dc"/>
          <stop offset=".42" stop-color="#f8db97"/>
          <stop offset="1" stop-color="#ce9747"/>
        </linearGradient>
        <linearGradient id="tierGradA" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#327b5c"/>
          <stop offset=".36" stop-color="#205c46"/>
          <stop offset=".74" stop-color="#143f31"/>
          <stop offset="1" stop-color="#0a2820"/>
        </linearGradient>
        <linearGradient id="tierGradB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#398464"/>
          <stop offset=".38" stop-color="#24654d"/>
          <stop offset=".76" stop-color="#164535"/>
          <stop offset="1" stop-color="#0c2d24"/>
        </linearGradient>
        <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#4c3521"/>
          <stop offset=".45" stop-color="#89633d"/>
          <stop offset="1" stop-color="#3d2a1b"/>
        </linearGradient>
        <radialGradient id="snowGround" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#eaf0e4" stop-opacity=".95"/>
          <stop offset=".56" stop-color="#c9d8ca" stop-opacity=".65"/>
          <stop offset="1" stop-color="#9ab7a8" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="orbPine" cx="35%" cy="28%" r="74%">
          <stop offset="0" stop-color="#d3f3df"/>
          <stop offset=".26" stop-color="#6fc39b"/>
          <stop offset=".58" stop-color="#287e5f"/>
          <stop offset="1" stop-color="#0c372b"/>
        </radialGradient>
        <radialGradient id="orbBerry" cx="35%" cy="28%" r="74%">
          <stop offset="0" stop-color="#ffd6c9"/>
          <stop offset=".25" stop-color="#f28271"/>
          <stop offset=".58" stop-color="#c9443e"/>
          <stop offset="1" stop-color="#741b24"/>
        </radialGradient>
        <radialGradient id="orbGold" cx="35%" cy="28%" r="74%">
          <stop offset="0" stop-color="#fff7d3"/>
          <stop offset=".25" stop-color="#f6d486"/>
          <stop offset=".58" stop-color="#cf9647"/>
          <stop offset="1" stop-color="#7b5022"/>
        </radialGradient>
        <radialGradient id="orbBlue" cx="35%" cy="28%" r="74%">
          <stop offset="0" stop-color="#e0f3ff"/>
          <stop offset=".25" stop-color="#93c3e1"/>
          <stop offset=".58" stop-color="#4d7fa6"/>
          <stop offset="1" stop-color="#24455f"/>
        </radialGradient>
        <radialGradient id="orbIvory" cx="35%" cy="28%" r="74%">
          <stop offset="0" stop-color="#fffdf5"/>
          <stop offset=".25" stop-color="#f2e4c0"/>
          <stop offset=".58" stop-color="#c6b083"/>
          <stop offset="1" stop-color="#786441"/>
        </radialGradient>
        <linearGradient id="capGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fbe6b8"/>
          <stop offset="1" stop-color="#b68546"/>
        </linearGradient>
        <linearGradient id="giftRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ef8477"/>
          <stop offset=".48" stop-color="#cb4c44"/>
          <stop offset="1" stop-color="#89252c"/>
        </linearGradient>
        <linearGradient id="giftRedLid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f6a395"/>
          <stop offset=".5" stop-color="#d65e53"/>
          <stop offset="1" stop-color="#9c2f35"/>
        </linearGradient>
        <linearGradient id="giftGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#78c29e"/>
          <stop offset=".48" stop-color="#2e7e61"/>
          <stop offset="1" stop-color="#124535"/>
        </linearGradient>
        <linearGradient id="giftGreenLid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#9cdbbb"/>
          <stop offset=".5" stop-color="#3f9673"/>
          <stop offset="1" stop-color="#17503e"/>
        </linearGradient>
        <linearGradient id="giftIvory" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff3d8"/>
          <stop offset=".48" stop-color="#e6c58f"/>
          <stop offset="1" stop-color="#a27842"/>
        </linearGradient>
        <linearGradient id="giftIvoryLid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff9e6"/>
          <stop offset=".5" stop-color="#efd29f"/>
          <stop offset="1" stop-color="#b68a4b"/>
        </linearGradient>
        <linearGradient id="ribbonGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#b17e3f"/>
          <stop offset=".43" stop-color="#f8e1ae"/>
          <stop offset=".63" stop-color="#e8c17b"/>
          <stop offset="1" stop-color="#b17e3f"/>
        </linearGradient>
        <linearGradient id="ribbonRed" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#8c2d2d"/>
          <stop offset=".43" stop-color="#e97465"/>
          <stop offset=".63" stop-color="#ee8e7c"/>
          <stop offset="1" stop-color="#8c2d2d"/>
        </linearGradient>
        <filter id="glowSoft" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="glowStrong" x="-160%" y="-160%" width="420%" height="420%">
          <feGaussianBlur stdDeviation="7" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="bulbGlow" x="-180%" y="-180%" width="460%" height="460%">
          <feGaussianBlur stdDeviation="3.6"/>
        </filter>
        <filter id="softShadow" x="-30%" y="-40%" width="160%" height="190%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#020c09" flood-opacity=".4"/>
        </filter>
      </defs>

      <g class="parallax-layer parallax-layer--far">
        <g class="halo-glow">
          <circle cx="320" cy="306" r="252" fill="url(#halo)"/>
          <circle cx="320" cy="306" r="218" fill="none" stroke="#efd49a" stroke-opacity=".2" stroke-width="1"/>
          <circle cx="320" cy="306" r="234" fill="none" stroke="#efd49a" stroke-opacity=".15" stroke-width="1" stroke-dasharray="2 10"/>
        </g>
        ${starsMarkup}
        ${dotsMarkup}
      </g>

      <g class="parallax-layer parallax-layer--mid">
        <path d="M292 560 L348 560 L344 674 Q320 684 296 674 Z" fill="url(#trunkGrad)"/>
        <path d="M305 595 Q307 633 303 672 M334 594 Q331 635 338 673" fill="none" stroke="#dcb783" stroke-width="1" stroke-linecap="round" opacity=".2"/>
        ${tiersMarkup}
        <g class="ornaments">${ornamentsMarkup}</g>
        <g id="wish-ornaments"></g>
        <g class="light-strings">${lightsMarkup}</g>
        <g id="lights-bulbs"></g>
        <g class="tree-star" transform="translate(320 67)" aria-hidden="true">
          <circle class="tree-star__aura" r="58" fill="url(#starGlow)"/>
          <g class="tree-star__pulse">
            <g fill="none" stroke="#ffe6a8" stroke-width="1.5" stroke-linecap="round" opacity=".52">
              <path d="M0 -57 V-48 M0 48 V57 M-57 0 H-48 M48 0 H57"/>
              <path d="M-32 -32l6 6 M26 -32l-6 6 M-32 32l6 -6 M26 32l-6 -6" opacity=".55"/>
            </g>
            <path class="tree-star__main" d="M0 -47 L9.5 -9.5 L47 0 L9.5 9.5 L0 47 L-9.5 9.5 L-47 0 L-9.5 -9.5 Z" fill="url(#starGold)" filter="url(#glowStrong)"/>
            <path d="M0 -28 L5 -5 L28 0 L5 5 L0 28 L-5 5 L-28 0 L-5 -5 Z" fill="#fff8dc" opacity=".92" transform="rotate(45)"/>
            <circle r="5.2" fill="#fffbea"/>
            <circle r="10" fill="none" stroke="#fff2c6" stroke-width="1.2" opacity=".6"/>
          </g>
        </g>
      </g>

      <g class="parallax-layer parallax-layer--near">
        <ellipse cx="320" cy="671" rx="264" ry="35" fill="url(#snowGround)"/>
        <ellipse cx="320" cy="664" rx="158" ry="11" fill="#edf2e8" opacity=".13"/>
        ${giftsMarkup}
        <path d="M131 671 Q168 682 211 670 M410 670 Q462 681 520 662" fill="none" stroke="#f0f3e7" stroke-width="2.4" stroke-linecap="round" opacity=".15"/>
      </g>
    `;
  }

  function populateBulbs(svg) {
    const host = $('#lights-bulbs', svg);
    if (!host) return;
    const colors = ['#ffd58d', '#fff1c0', '#ff9b86', '#a9e9cd'];
    const markup = [];
    LIGHT_PATHS.forEach(({ step }, pathIndex) => {
      const path = svg.querySelector(`#light-path-${pathIndex}`);
      if (!path || typeof path.getTotalLength !== 'function') return;
      const total = path.getTotalLength();
      let bulbIndex = 0;
      for (let length = step * 0.57; length < total - 10; length += step) {
        const point = path.getPointAtLength(length);
        const color = colors[(bulbIndex + pathIndex * 2) % colors.length];
        const delay = -(seeded(bulbIndex + pathIndex * 7, pathIndex + 2) * 3.2).toFixed(2);
        const duration = (2.5 + seeded(bulbIndex + pathIndex * 3, pathIndex + 1) * 1.9).toFixed(2);
        markup.push(`<g class="light-bulb" transform="translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})">
          <circle class="light-bulb__halo" r="9" fill="${color}" opacity=".42" filter="url(#bulbGlow)" style="--bulb-delay:${delay}s;--bulb-dur:${duration}s"/>
          <rect x="-2.1" y="-5.4" width="4.2" height="3.4" rx="1.1" fill="#d4aa62"/>
          <circle r="3.25" fill="#fff9e5"/>
          <circle r="1.55" fill="${color}" opacity=".55"/>
        </g>`);
        bulbIndex += 1;
      }
    });
    host.innerHTML = markup.join('');
  }

  /* ==========================================================================
     Wishes
     ========================================================================== */
  const WISH_STORAGE_KEY = 'noel.wishes.v1';
  const DEFAULT_WISHES = [
    { id: 'seed-1', text: '愿家人的体检报告，每一项都平安。', author: '小满', color: 'pine', date: '12.20', likes: 12, liked: false, own: false },
    { id: 'seed-2', text: '希望明年这个时候，我们还在彼此身边。', author: '阿栗', color: 'berry', date: '12.19', likes: 9, liked: false, own: false },
    { id: 'seed-3', text: '愿每一个晚归的人，都有一盏灯在等。', author: '南星', color: 'gold', date: '12.18', likes: 15, liked: false, own: false },
    { id: 'seed-4', text: '希望今年可以勇敢一点，把想做的事做成。', author: '七喜', color: 'blue', date: '12.17', likes: 7, liked: false, own: false },
  ];
  const WISH_COLORS = ['pine', 'berry', 'gold', 'blue'];
  const HEART_ICON = '<svg class="heart-btn__icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.6S3 12.4 3 7.6C3 5.2 4.8 3.5 7 3.5c1.3 0 2.4.6 3 1.7.6-1.1 1.7-1.7 3-1.7 2.2 0 4 1.7 4 4.1 0 4.8-7 9-7 9z"/></svg>';
  const POSTCARD_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.6" y="4.6" width="14.8" height="10.8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 13.2l3.9-3.3 2.9 2.4 2.2-1.8 3.9 3.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.1" cy="7.7" r="1" fill="currentColor"/></svg>';

  let wishes = [];
  let wishSort = 'new';
  let wishFilter = 'all';
  let postcardStudio = null;

  function normalizeWish(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 60) : '';
    if (!text) return null;
    const author = typeof raw.author === 'string' && raw.author.trim()
      ? raw.author.trim().slice(0, 12)
      : '匿名旅人';
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : `wish-${Date.now()}-${index}`,
      text,
      author,
      color: WISH_COLORS.includes(raw.color) ? raw.color : 'pine',
      date: typeof raw.date === 'string' && raw.date ? raw.date.slice(0, 12) : '12.25',
      likes: Number.isFinite(Number(raw.likes)) ? Math.max(0, Math.floor(Number(raw.likes))) : 0,
      liked: Boolean(raw.liked),
      own: Boolean(raw.own),
    };
  }

  function loadWishes() {
    const stored = storage.get(WISH_STORAGE_KEY, null);
    if (!Array.isArray(stored)) {
      return DEFAULT_WISHES.map((wish) => ({ ...wish }));
    }
    const clean = stored.map(normalizeWish).filter(Boolean);
    return clean.length ? clean : DEFAULT_WISHES.map((wish) => ({ ...wish }));
  }

  function saveWishes() {
    storage.set(WISH_STORAGE_KEY, wishes);
  }

  function tiltForIndex(index) {
    const angles = [-0.75, 0.62, -0.35, 0.72, -0.55, 0.45, -0.28, 0.58];
    return angles[index % angles.length];
  }

  function wishCardHtml(wish, index, isNew) {
    const tilt = tiltForIndex(index);
    const badge = wish.own ? 'MY WISH' : `WISH · ${pad2(index + 1)}`;
    return `<article class="wish-tag wish-tag--${wish.color}${isNew ? ' is-new' : ''}" data-wish-id="${escapeHtml(wish.id)}" style="--tilt:${tilt}deg">
      <div class="wish-tag__top">
        <span class="wish-tag__badge"><i class="wish-tag__orb" aria-hidden="true"></i>${badge}</span>
        <span class="wish-tag__date">${escapeHtml(wish.date)}</span>
      </div>
      <p class="wish-tag__text">${escapeHtml(wish.text)}</p>
      <div class="wish-tag__footer">
        <span class="wish-tag__author">${escapeHtml(wish.author)}</span>
        <div class="wish-tag__actions">
          ${wish.own ? `<button class="remove-btn" type="button" data-action="remove" data-wish-id="${escapeHtml(wish.id)}" aria-label="取下${escapeHtml(wish.author)}的这条心愿">取下</button>` : ''}
          <button class="postcard-btn" type="button" data-action="postcard" data-wish-id="${escapeHtml(wish.id)}" aria-label="把${escapeHtml(wish.author)}的这条心愿做成明信片" title="做成明信片">${POSTCARD_ICON}</button>
          <button class="heart-btn" type="button" data-action="like" data-wish-id="${escapeHtml(wish.id)}" aria-pressed="${wish.liked}" aria-label="给${escapeHtml(wish.author)}的这条心愿送一颗心，当前 ${wish.likes} 颗">
            ${HEART_ICON}
            <span class="heart-btn__count">${wish.likes}</span>
          </button>
        </div>
      </div>
    </article>`;
  }

  function syncWishToolbar() {
    $$('.wish-sort__btn').forEach((button) => {
      const active = button.dataset.wishSort === wishSort;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const mineToggle = $('#wish-mine-toggle');
    if (!mineToggle) return;
    const ownTotal = wishes.filter((wish) => wish.own).length;
    if (ownTotal === 0 && wishFilter === 'mine') wishFilter = 'all';
    mineToggle.disabled = ownTotal === 0;
    mineToggle.setAttribute('aria-pressed', String(wishFilter === 'mine'));
    const count = $('#wish-mine-count');
    if (count) count.textContent = String(ownTotal);
  }

  function renderWishes(newWishId = null) {
    const list = $('#wish-list');
    if (!list) return;
    syncWishToolbar();
    const filtered = wishFilter === 'mine' ? wishes.filter((wish) => wish.own) : wishes;
    const items = wishSort === 'loved'
      ? filtered
          .map((wish, index) => ({ wish, index }))
          .sort((a, b) => (b.wish.likes - a.wish.likes) || (a.index - b.index))
          .map((entry) => entry.wish)
      : filtered;
    if (!items.length) {
      list.innerHTML = '<p class="wish-empty">还没有属于自己的心愿。写下一句，让它挂上树梢吧。</p>';
    } else {
      list.innerHTML = items.map((wish, index) => wishCardHtml(wish, index, wish.id === newWishId)).join('');
    }
    const count = $('#wish-count');
    if (count) count.textContent = String(wishes.length);
    const limitNote = $('#wish-limit');
    if (limitNote) limitNote.hidden = wishes.filter((wish) => wish.own).length <= WISH_SLOTS.length;
  }

  function syncWishOrnaments(newWishId = null) {
    const host = $('#wish-ornaments');
    if (!host) return;
    const ownWishes = wishes.filter((wish) => wish.own).slice(0, WISH_SLOTS.length);
    const markup = ownWishes.map((wish, index) => {
      const slot = WISH_SLOTS[index];
      const r = slot.r;
      const animate = newWishId === null || wish.id === newWishId;
      return `<g class="wish-ornament" transform="translate(${slot.x} ${slot.y})">
        <path d="M0 -16 Q1.6 -10 0 -7" fill="none" stroke="#e8c98b" stroke-width="1.25" opacity=".55"/>
        <g class="bauble__sway" style="--sway-delay:${(-1.1 - index * 0.47).toFixed(2)}s;--sway-dur:${(5.2 + (index % 4) * 0.45).toFixed(2)}s">
          <g class="${animate ? 'wish-ornament__pop' : ''}">
            <circle r="${r + 8}" fill="url(#${ORB_IDS[wish.color]})" opacity=".16"/>
            <circle r="${r + 3.5}" fill="none" stroke="#ffe6ad" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>
            <rect x="-3.7" y="-9.8" width="7.4" height="6" rx="1.6" fill="url(#capGold)"/>
            <circle r="${r}" fill="url(#${ORB_IDS[wish.color]})"/>
            <ellipse cx="${(-r * 0.3).toFixed(2)}" cy="${(-r * 0.34).toFixed(2)}" rx="${(r * 0.24).toFixed(2)}" ry="${(r * 0.15).toFixed(2)}" fill="#fff" opacity=".48" transform="rotate(-32 ${(-r * 0.3).toFixed(2)} ${(-r * 0.34).toFixed(2)})"/>
            <path class="wish-ornament__spark" d="M0 -3.2 L0.9 -0.9 L3.2 0 L0.9 0.9 L0 3.2 L-0.9 0.9 L-3.2 0 L-0.9 -0.9Z" fill="#fff7dd" opacity=".92" style="--star-delay:${(-index * 0.6).toFixed(2)}s"/>
          </g>
        </g>
      </g>`;
    });
    host.innerHTML = markup.join('');
  }

  function initWishes() {
    wishSort = 'new';
    wishFilter = 'all';
    wishes = loadWishes();
    renderWishes();
    syncWishOrnaments();

    const form = $('#wish-form');
    const textarea = $('#wish-text');
    const nameInput = $('#wish-name');
    const counter = $('#wish-count-current');
    const errorBox = $('#wish-error');
    const successBox = $('#wish-success');
    const list = $('#wish-list');
    if (!form || !textarea) return;
    const mineToggle = $('#wish-mine-toggle');
    const liveRegion = $('#wish-live');
    let latestWishId = null;
    let pendingRemoval = { id: null, timer: null };

    const announce = (message) => {
      if (!liveRegion) return;
      liveRegion.textContent = '';
      window.setTimeout(() => {
        liveRegion.textContent = message;
      }, 30);
    };

    const disarmRemoval = (button) => {
      if (!button) return;
      const wish = wishes.find((item) => item.id === button.dataset.wishId);
      button.classList.remove('is-confirming');
      button.textContent = '取下';
      button.setAttribute('aria-label', `取下${wish ? wish.author : '我'}的这条心愿`);
    };

    const resetPendingRemoval = () => {
      if (pendingRemoval.timer) window.clearTimeout(pendingRemoval.timer);
      if (pendingRemoval.id && list) {
        const button = $$('.remove-btn', list).find((item) => item.dataset.wishId === pendingRemoval.id);
        disarmRemoval(button);
      }
      pendingRemoval = { id: null, timer: null };
    };

    const updateCounter = () => {
      if (counter) counter.textContent = String(textarea.value.length);
    };

    const clearError = () => {
      errorBox.textContent = '';
      textarea.classList.remove('is-invalid');
      textarea.removeAttribute('aria-invalid');
    };

    textarea.addEventListener('input', () => {
      updateCounter();
      clearError();
      if (successBox) successBox.hidden = true;
    });
    nameInput?.addEventListener('input', () => {
      if (successBox) successBox.hidden = true;
    });
    updateCounter();

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = textarea.value.trim().replace(/\s+/g, ' ');
      if (!text) {
        errorBox.textContent = '先写下一句心愿，再把它挂上树吧。';
        textarea.classList.add('is-invalid');
        textarea.setAttribute('aria-invalid', 'true');
        textarea.focus();
        return;
      }
      clearError();
      const author = nameInput && nameInput.value.trim()
        ? nameInput.value.trim().slice(0, 12)
        : '匿名旅人';
      const colorInput = form.querySelector('input[name="color"]:checked');
      const now = new Date();
      const wish = {
        id: `wish-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        text: text.slice(0, 60),
        author,
        color: colorInput && WISH_COLORS.includes(colorInput.value) ? colorInput.value : 'pine',
        date: `${pad2(now.getMonth() + 1)}.${pad2(now.getDate())}`,
        likes: 0,
        liked: false,
        own: true,
      };
      wishSort = 'new';
      wishFilter = 'all';
      resetPendingRemoval();
      latestWishId = wish.id;
      wishes.unshift(wish);
      renderWishes(wish.id);
      syncWishOrnaments(wish.id);
      saveWishes();
      textarea.value = '';
      if (nameInput) nameInput.value = '';
      updateCounter();
      if (successBox) {
        successBox.hidden = false;
        if (window.innerWidth <= 760) {
          window.setTimeout(() => {
            const rect = successBox.getBoundingClientRect();
            window.scrollTo({
              top: Math.max(
                0,
                window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2
              ),
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
          }, 70);
        }
      }
      SoundEngine.chime('wish');
    });

    list?.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const heart = event.target.closest('.heart-btn');
      if (heart) {
        const wish = wishes.find((item) => item.id === heart.dataset.wishId);
        if (!wish) return;
        wish.liked = !wish.liked;
        wish.likes = Math.max(0, wish.likes + (wish.liked ? 1 : -1));
        saveWishes();
        heart.setAttribute('aria-pressed', String(wish.liked));
        heart.setAttribute(
          'aria-label',
          `给${wish.author}的这条心愿送一颗心，当前 ${wish.likes} 颗`
        );
        const count = $('.heart-btn__count', heart);
        if (count) count.textContent = String(wish.likes);
        heart.classList.remove('is-beating');
        // Restart the little heartbeat animation.
        void heart.offsetWidth;
        heart.classList.add('is-beating');
        window.setTimeout(() => heart.classList.remove('is-beating'), 500);
        if (wish.liked) SoundEngine.chime('wish');
        return;
      }

      const postcardButton = event.target.closest('.postcard-btn');
      if (postcardButton) {
        const wish = wishes.find((item) => item.id === postcardButton.dataset.wishId);
        if (wish) {
          postcardStudio?.open(
            { text: wish.text, author: wish.author, date: wish.date, color: wish.color, kind: 'wish' },
            postcardButton
          );
        }
        return;
      }

      const removeButton = event.target.closest('.remove-btn');
      if (!removeButton) return;
      const wishId = removeButton.dataset.wishId;
      const wish = wishes.find((item) => item.id === wishId);
      if (!wish || !wish.own) return;

      // First tap arms the removal; a second tap within a few seconds confirms it.
      if (pendingRemoval.id !== wishId) {
        resetPendingRemoval();
        pendingRemoval.id = wishId;
        removeButton.classList.add('is-confirming');
        removeButton.textContent = '确认';
        removeButton.setAttribute('aria-label', `再点一次，确认取下${wish.author}的这条心愿`);
        pendingRemoval.timer = window.setTimeout(() => {
          if (pendingRemoval.id === wishId) resetPendingRemoval();
        }, 3200);
        removeButton.focus({ preventScroll: true });
        return;
      }

      resetPendingRemoval();
      wishes = wishes.filter((item) => item.id !== wishId);
      if (latestWishId === wishId) {
        latestWishId = null;
        if (successBox) successBox.hidden = true;
      }
      saveWishes();
      renderWishes();
      syncWishOrnaments();
      announce(`已经取下${wish.author}的这张心愿签。`);
      SoundEngine.chime('lampOff');
      const nextFocus = mineToggle && !mineToggle.disabled
        ? mineToggle
        : $('.wish-sort__btn.is-active');
      nextFocus?.focus({ preventScroll: true });
    });

    $$('.wish-sort__btn').forEach((button) => {
      button.addEventListener('click', () => {
        const next = button.dataset.wishSort === 'loved' ? 'loved' : 'new';
        if (next === wishSort) return;
        wishSort = next;
        resetPendingRemoval();
        renderWishes();
        announce(
          wishSort === 'loved'
            ? '已切换为最暖在前，被点亮爱心最多的心愿排在最前面。'
            : '已切换为最新在前。'
        );
      });
    });

    mineToggle?.addEventListener('click', () => {
      if (mineToggle.disabled) return;
      wishFilter = wishFilter === 'mine' ? 'all' : 'mine';
      resetPendingRemoval();
      renderWishes();
      announce(wishFilter === 'mine' ? '现在只展示我写下的心愿。' : '现在展示全部心愿。');
    });

    const successPostcard = $('#success-postcard');
    successPostcard?.addEventListener('click', () => {
      const wish = wishes.find((item) => item.id === latestWishId);
      if (!wish) return;
      postcardStudio?.open(
        { text: wish.text, author: wish.author, date: wish.date, color: wish.color, kind: 'wish' },
        successPostcard
      );
    });

    // One listener only: scroll back to the tree, then let the new wish sparkle.
    const backToTree = $('.form-success a');
    backToTree?.addEventListener('click', () => {
      window.setTimeout(() => {
        if (typeof window.celebrateTree === 'function') window.celebrateTree();
      }, 460);
    });

  }

  /* ==========================================================================
     Gifts / little rituals
     ========================================================================== */
  const GIFT_STORAGE_KEY = 'noel.gifts.v1';
  const GIFTS = [
    {
      theme: 'berry',
      no: '01',
      tag: '给今晚的你',
      label: 'SLOW DOWN',
      title: '慢下来',
      text: '关掉一会儿消息提醒，给自己泡一杯热饮。今晚没有必须完成的事。',
    },
    {
      theme: 'gold',
      no: '02',
      tag: '给想念的人',
      label: 'SAY HELLO',
      title: '说想念',
      text: '给一个很久没联系的人发句问候。不用很长，一句“忽然想到你”就很好。',
    },
    {
      theme: 'pine',
      no: '03',
      tag: '给耳朵',
      label: 'PLAY A SONG',
      title: '听老歌',
      text: '放一首熟悉的圣诞歌，跟着哼两句。记忆会替你把房间布置得很暖。',
    },
    {
      theme: 'blue',
      no: '04',
      tag: '给今天',
      label: 'KEEP A LIGHT',
      title: '留一盏灯',
      text: '睡前为自己留一盏小灯，把今天好好收尾，再安心地睡一觉。',
    },
  ];

  function dateKey(date = new Date()) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function loadOpenedGifts() {
    const stored = storage.get(GIFT_STORAGE_KEY, null);
    if (!stored || stored.date !== dateKey() || !Array.isArray(stored.opened)) return new Set();
    return new Set(stored.opened.filter((index) => Number.isInteger(index) && index >= 0 && index < GIFTS.length));
  }

  function initGifts() {
    const grid = $('#gift-grid');
    if (!grid) return;
    const opened = loadOpenedGifts();
    const progress = $('#gift-progress');
    const resetButton = $('#gift-reset');

    grid.classList.add('reveal');
    grid.innerHTML = GIFTS.map((gift, index) => {
      const isOpen = opened.has(index);
      return `<button class="gift-card gift-card--${gift.theme}${isOpen ? ' is-open' : ''}" type="button" data-gift="${index}" aria-expanded="${isOpen}">
        <span class="gift-card__top">
          <span class="gift-card__no">${gift.no}</span>
          <span class="gift-card__tag">${gift.tag}</span>
        </span>
        <span class="gift-card__stage">
          <span class="gift-box" aria-hidden="true">
            <span class="gift-box__body"><span class="gift-box__v"></span><span class="gift-box__h"></span></span>
            <span class="gift-box__lid"></span>
            <span class="gift-box__bow"></span>
            <span class="gift-box__knot"></span>
          </span>
          <span class="gift-card__note" aria-hidden="true">
            <span class="gift-card__note-label">${gift.label} · FOR YOU</span>
            <span class="gift-card__note-title">${gift.title}</span>
            <span class="gift-card__note-text">${gift.text}</span>
          </span>
        </span>
        <span class="gift-card__hint">
          <span><span class="gift-card__hint-closed">点一下，拆开礼物</span><span class="gift-card__hint-open">再点一下，包回去</span></span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        </span>
      </button>`;
    }).join('');

    const labelFor = (index) => {
      const gift = GIFTS[index];
      if (opened.has(index)) {
        return `第 ${index + 1} 份礼物：${gift.title}。${gift.text} 点一下，把礼物包回去。`;
      }
      return `拆开第 ${index + 1} 份礼物：${gift.title}。`;
    };

    const cards = $$('.gift-card', grid);
    const updateState = () => {
      cards.forEach((card, index) => {
        const open = opened.has(index);
        card.classList.toggle('is-open', open);
        card.setAttribute('aria-expanded', String(open));
        card.setAttribute('aria-label', labelFor(index));
      });
      if (progress) progress.textContent = String(opened.size);
      if (resetButton) resetButton.hidden = opened.size === 0;
      storage.set(GIFT_STORAGE_KEY, { date: dateKey(), opened: Array.from(opened) });
    };

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const index = Number(card.dataset.gift);
        if (!Number.isInteger(index) || !GIFTS[index]) return;
        const willOpen = !opened.has(index);
        if (opened.has(index)) {
          opened.delete(index);
        } else {
          opened.add(index);
          SoundEngine.chime('gift');
        }
        updateState();
        if (willOpen && window.innerWidth <= 560) {
          const rect = card.getBoundingClientRect();
          const top = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
          window.scrollTo({
            top: Math.max(0, top),
            behavior: reducedMotion ? 'auto' : 'smooth',
          });
        }
      });
    });

    resetButton?.addEventListener('click', () => {
      opened.clear();
      updateState();
      cards[0]?.focus();
    });

    updateState();
    observeReveal(grid);
  }

  /* ==========================================================================
     Blessing draw
     ========================================================================== */
  const BLESSINGS = [
    '愿你今冬，有暖可依，有光可循，有人可想，也被人好好惦记。',
    '愿所有正在赶路的心事，都能在某个雪夜，平安抵达。',
    '愿你来年，眼里有星河，手里有热茶，脚下的路越走越亮。',
    '愿你被这个世界温柔以待，也始终保有温柔的勇气。',
    '愿冬夜不冷，愿旧事翻篇，愿你期待的好事，都如约而至。',
    '愿你的每一次抬头，都刚好看见星光。',
  ];

  function initBlessing() {
    const text = $('#fortune-text');
    const number = $('#fortune-no');
    const card = $('#fortune');
    const drawButton = $('#draw-blessing');
    const copyButton = $('#copy-blessing');
    const copyLabel = $('#copy-blessing-label');
    const postcardButton = $('#blessing-postcard');
    if (!text || !drawButton) return;

    const today = new Date();
    const dayOfYear = Math.floor(
      (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
        Date.UTC(today.getFullYear(), 0, 0)) / 86400000
    );
    let currentIndex = dayOfYear % BLESSINGS.length;
    let drawing = false;
    let copyResetTimer = null;

    const paint = (index) => {
      text.textContent = BLESSINGS[index];
      if (number) number.textContent = pad2(index + 1);
    };

    const applyDraw = () => {
      let next = currentIndex;
      if (BLESSINGS.length > 1) {
        while (next === currentIndex) next = randomInt(0, BLESSINGS.length - 1);
      }
      currentIndex = next;
      paint(currentIndex);
    };

    paint(currentIndex);

    drawButton.addEventListener('click', () => {
      if (drawing) return;
      SoundEngine.chime('blessing');
      if (reducedMotion) {
        applyDraw();
        return;
      }
      drawing = true;
      card?.classList.add('is-drawing');
      window.setTimeout(() => {
        applyDraw();
        card?.classList.remove('is-drawing');
        drawing = false;
      }, 240);
    });

    const setCopyLabel = (label) => {
      if (copyLabel) copyLabel.textContent = label;
    };

    copyButton?.addEventListener('click', async () => {
      const message = `${BLESSINGS[currentIndex]}\n—— 来自「松间星愿 NOËL」`;
      const copied = await copyText(message);
      SoundEngine.chime(copied ? 'wish' : 'lampOff');
      setCopyLabel(copied ? '已复制，去送给想念的人' : '复制失败，请手动选择');
      if (copyResetTimer) window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(() => setCopyLabel('复制这句祝福'), 2600);
    });

    postcardButton?.addEventListener('click', () => {
      if (drawing) return;
      postcardStudio?.open(
        {
          text: BLESSINGS[currentIndex],
          author: '松间星愿',
          date: todayStamp(),
          color: ['gold', 'pine', 'berry', 'blue'][currentIndex % 4],
          kind: 'blessing',
        },
        postcardButton
      );
    });
  }

  /* ==========================================================================
     Postcard studio — draw a keepsake wish card on canvas, save or share it
     ========================================================================== */
  function initPostcard() {
    const dialog = $('#postcard-dialog');
    const canvas = $('#postcard-canvas');
    const closeButton = $('#postcard-close');
    const downloadButton = $('#postcard-download');
    const shareButton = $('#postcard-share');
    const feedback = $('#postcard-feedback');
    const sourceText = $('#postcard-source-text');
    const sourceBy = $('#postcard-source-by');
    if (!dialog || !canvas || typeof dialog.showModal !== 'function') return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const WIDTH = canvas.width;
    const HEIGHT = canvas.height;
    const TREE_BOX = { x: 299, y: 196, width: 482, height: 556 };
    const TREE_VIEWBOX = { width: 640, height: 740 };
    const ORB_PALETTES = {
      pine: ['#c5f0d8', '#3d9a75', '#124d3b'],
      berry: ['#ffd1c4', '#dd5b4f', '#8c2931'],
      gold: ['#fff5d2', '#e9bb69', '#9f6e2d'],
      blue: ['#d9f0fb', '#76a9cc', '#2d5877'],
    };

    let active = null;
    let triggerElement = null;
    let treeImagePromise = null;
    let latestBlob = null;
    let sharing = false;

    const fontSerif = (weight, size) =>
      `${weight} ${size}px "Noel Serif SC", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif`;
    const fontSans = (weight, size) =>
      `${weight} ${size}px "Noel Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;

    function setFeedback(message) {
      if (feedback) feedback.textContent = message;
    }

    /* --- canvas primitives --- */
    function traceRoundedRect(ctx, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + height, r);
      ctx.arcTo(x + width, y + height, x, y + height, r);
      ctx.arcTo(x, y + height, x, y, r);
      ctx.arcTo(x, y, x + width, y, r);
      ctx.closePath();
    }

    function traceSparkle(ctx, x, y, outer, inner) {
      ctx.beginPath();
      for (let point = 0; point < 8; point += 1) {
        const radius = point % 2 === 0 ? outer : inner;
        const angle = -Math.PI / 2 + (point * Math.PI) / 4;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function drawTrackedText(ctx, text, centerX, y, tracking) {
      const characters = Array.from(text);
      const widths = characters.map((character) => ctx.measureText(character).width);
      const total = widths.reduce((sum, width) => sum + width, 0) +
        Math.max(0, characters.length - 1) * tracking;
      let cursor = centerX - total / 2;
      const previousAlign = ctx.textAlign;
      ctx.textAlign = 'left';
      characters.forEach((character, index) => {
        ctx.fillText(character, cursor, y);
        cursor += widths[index] + tracking;
      });
      ctx.textAlign = previousAlign;
      return total;
    }

    function wrapWish(ctx, text, maxWidth) {
      // Keep Latin words whole; CJK may wrap anywhere; closing punctuation stays on its line.
      const tokens = [];
      const pattern = /[A-Za-z0-9À-ÖØ-öø-ÿ'’_+-]+|\s+|[\s\S]/gu;
      let match;
      while ((match = pattern.exec(text)) !== null) tokens.push(match[0]);
      const closing = /^[，。、；：？！,.;:?!）】》」』”’…—～]$/;
      const lines = [];
      let current = '';
      const pushCurrent = () => {
        if (current.trim()) lines.push(current.trim());
        current = '';
      };
      tokens.forEach((token) => {
        if (/^\s+$/.test(token)) {
          if (current && !current.endsWith(' ')) current += ' ';
          return;
        }
        if (ctx.measureText(current + token).width <= maxWidth) {
          current += token;
          return;
        }
        if (!current) {
          // A single word wider than the line: break it by character.
          let chunk = '';
          Array.from(token).forEach((character) => {
            if (chunk && ctx.measureText(chunk + character).width > maxWidth) {
              lines.push(chunk);
              chunk = character;
            } else {
              chunk += character;
            }
          });
          current = chunk;
          return;
        }
        if (closing.test(token)) {
          current += token;
          return;
        }
        pushCurrent();
        current = token;
      });
      pushCurrent();
      return lines;
    }

    function chooseWishLayout(ctx, text) {
      const sizes = [82, 74, 66, 60, 54, 48, 44, 40];
      const maxWidth = 824;
      for (const size of sizes) {
        ctx.font = fontSerif(500, size);
        const lines = wrapWish(ctx, text, maxWidth);
        // Avoid a lonely one- or two-character last line when a slightly smaller size reads better.
        const balanced = lines.length === 1 ||
          ctx.measureText(lines[lines.length - 1]).width >= maxWidth * 0.32;
        if (lines.length <= 4 && balanced) {
          return { size, lines, lineHeight: Math.round(size * 1.66) };
        }
      }
      ctx.font = fontSerif(500, 40);
      return { size: 40, lines: wrapWish(ctx, text, 860), lineHeight: 64 };
    }

    /* --- postcard illustration --- */
    function drawBackdrop(ctx) {
      const base = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      base.addColorStop(0, '#051712');
      base.addColorStop(0.42, '#0b2b23');
      base.addColorStop(0.72, '#0c3329');
      base.addColorStop(1, '#04120f');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      let glow = ctx.createRadialGradient(540, 430, 40, 540, 430, 560);
      glow.addColorStop(0, 'rgba(240, 194, 116, 0.25)');
      glow.addColorStop(0.36, 'rgba(72, 143, 112, 0.16)');
      glow.addColorStop(1, 'rgba(8, 30, 24, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      glow = ctx.createRadialGradient(120, 1260, 20, 120, 1260, 520);
      glow.addColorStop(0, 'rgba(94, 174, 149, 0.16)');
      glow.addColorStop(1, 'rgba(8, 30, 24, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      glow = ctx.createRadialGradient(960, 240, 10, 960, 240, 430);
      glow.addColorStop(0, 'rgba(235, 178, 113, 0.12)');
      glow.addColorStop(1, 'rgba(8, 30, 24, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      for (let index = 0; index < 96; index += 1) {
        const x = 54 + seeded(index, 11) * (WIDTH - 108);
        const y = 54 + seeded(index, 29) * (HEIGHT - 108);
        const radius = 0.7 + seeded(index, 41) * 1.9;
        const alpha = 0.1 + seeded(index, 53) * 0.34;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 238, 201, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
      for (let index = 0; index < 15; index += 1) {
        const x = 76 + seeded(index, 71) * (WIDTH - 152);
        const y = 76 + seeded(index, 89) * (HEIGHT - 152);
        const radius = 4 + seeded(index, 97) * 8;
        ctx.save();
        ctx.globalAlpha = 0.22 + seeded(index, 103) * 0.42;
        ctx.fillStyle = index % 3 === 0 ? '#fff2cc' : '#efd08f';
        traceSparkle(ctx, x, y, radius, radius * 0.22);
        ctx.fill();
        ctx.restore();
      }

      traceRoundedRect(ctx, 38, 38, WIDTH - 76, HEIGHT - 76, 40);
      ctx.strokeStyle = 'rgba(244, 213, 156, 0.36)';
      ctx.lineWidth = 2;
      ctx.stroke();
      traceRoundedRect(ctx, 53, 53, WIDTH - 106, HEIGHT - 106, 29);
      ctx.strokeStyle = 'rgba(244, 213, 156, 0.13)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function drawBrand(ctx) {
      ctx.save();
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff6e0';
      ctx.font = fontSerif(600, 46);
      const width = drawTrackedText(ctx, 'NOËL', 540, 134, 11);
      ctx.fillStyle = '#e9c683';
      traceSparkle(ctx, 540 - width / 2 - 34, 118, 12, 3.1);
      ctx.fill();
      traceSparkle(ctx, 540 + width / 2 + 34, 118, 12, 3.1);
      ctx.fill();
      ctx.fillStyle = 'rgba(232, 189, 121, 0.9)';
      ctx.font = fontSans(500, 19);
      drawTrackedText(ctx, '松间星愿 · WISH POSTCARD', 540, 176, 5.2);
      ctx.restore();
    }

    function drawOrnamentRule(ctx, y, spread) {
      const left = ctx.createLinearGradient(540 - spread, 0, 540 - 22, 0);
      left.addColorStop(0, 'rgba(232, 189, 121, 0)');
      left.addColorStop(1, 'rgba(232, 189, 121, 0.58)');
      ctx.fillStyle = left;
      ctx.fillRect(540 - spread, y - 0.8, spread - 26, 1.6);
      const right = ctx.createLinearGradient(540 + 22, 0, 540 + spread, 0);
      right.addColorStop(0, 'rgba(232, 189, 121, 0.58)');
      right.addColorStop(1, 'rgba(232, 189, 121, 0)');
      ctx.fillStyle = right;
      ctx.fillRect(540 + 26, y - 0.8, spread - 26, 1.6);
      ctx.fillStyle = '#e9c683';
      traceSparkle(ctx, 540, y, 10, 2.7);
      ctx.fill();
    }

    function drawFallbackTree(ctx, box) {
      const centerX = box.x + box.width / 2;
      const tiers = [
        { apex: box.y + 58, base: box.y + 275, half: box.width * 0.265 },
        { apex: box.y + 176, base: box.y + 392, half: box.width * 0.345 },
        { apex: box.y + 288, base: box.y + 478, half: box.width * 0.405 },
        { apex: box.y + 380, base: box.y + 544, half: box.width * 0.44 },
      ];
      ctx.save();
      ctx.fillStyle = '#523922';
      ctx.fillRect(centerX - 21, box.y + 500, 42, 46);
      tiers.forEach((tier, index) => {
        const gradient = ctx.createLinearGradient(centerX - tier.half, tier.apex, centerX + tier.half, tier.base);
        gradient.addColorStop(0, index % 2 === 0 ? '#2d7658' : '#368263');
        gradient.addColorStop(1, '#0c3026');
        ctx.beginPath();
        ctx.moveTo(centerX, tier.apex);
        ctx.lineTo(centerX + tier.half, tier.base);
        ctx.quadraticCurveTo(centerX, tier.base + 16, centerX - tier.half, tier.base);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
      });
      ctx.fillStyle = '#ffe3a0';
      ctx.shadowColor = 'rgba(255, 218, 144, 0.8)';
      ctx.shadowBlur = 34;
      traceSparkle(ctx, centerX, box.y + 42, 46, 10);
      ctx.fill();
      ctx.restore();
    }

    function drawTree(ctx, box, image) {
      ctx.save();
      if (image) {
        ctx.drawImage(image, box.x, box.y, box.width, box.height);
      } else {
        drawFallbackTree(ctx, box);
      }
      ctx.restore();
    }

    function drawWish(ctx, data) {
      const layout = chooseWishLayout(ctx, data.text);
      const blockHeight = layout.lines.length * layout.lineHeight;
      const centerY = 984;
      const top = centerY - blockHeight / 2;
      ctx.save();
      ctx.font = fontSerif(500, layout.size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff8e9';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      layout.lines.forEach((line, index) => {
        const baseline = top + index * layout.lineHeight + layout.lineHeight / 2 + layout.size * 0.35;
        ctx.fillText(line, WIDTH / 2, baseline);
      });
      ctx.restore();
    }

    function drawSignature(ctx, data) {
      const palette = ORB_PALETTES[data.color] || ORB_PALETTES.gold;
      const y = 1228;
      const signature = `—— ${data.author}`;
      const dateLabel = data.date ? `  ·  ${data.date}` : '';
      let authorSize = 31;
      let authorWidth = 0;
      let dateWidth = 0;
      const measure = () => {
        ctx.font = fontSerif(500, authorSize);
        authorWidth = ctx.measureText(signature).width;
        ctx.font = fontSans(400, Math.max(20, authorSize - 7));
        dateWidth = dateLabel ? ctx.measureText(dateLabel).width : 0;
      };
      measure();
      let total = 26 + 15 + authorWidth + dateWidth;
      while (total > 836 && authorSize > 22) {
        authorSize -= 2;
        measure();
        total = 26 + 15 + authorWidth + dateWidth;
      }
      let x = (WIDTH - total) / 2;
      const orbRadius = 13;
      const orbX = x + orbRadius;
      const orbGradient = ctx.createRadialGradient(
        orbX - orbRadius * 0.34,
        y - orbRadius * 0.35,
        orbRadius * 0.08,
        orbX,
        y,
        orbRadius * 1.2
      );
      orbGradient.addColorStop(0, palette[0]);
      orbGradient.addColorStop(0.44, palette[1]);
      orbGradient.addColorStop(1, palette[2]);
      ctx.beginPath();
      ctx.arc(orbX, y, orbRadius, 0, Math.PI * 2);
      ctx.fillStyle = orbGradient;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(orbX - orbRadius * 0.32, y - orbRadius * 0.38, orbRadius * 0.32, orbRadius * 0.19, -0.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fill();
      x += orbRadius * 2 + 15;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = fontSerif(500, authorSize);
      ctx.fillStyle = 'rgba(250, 234, 201, 0.95)';
      ctx.fillText(signature, x, y + 1);
      x += authorWidth;
      if (dateLabel) {
        ctx.font = fontSans(400, Math.max(20, authorSize - 7));
        ctx.fillStyle = 'rgba(240, 219, 176, 0.62)';
        ctx.fillText(dateLabel, x, y + 2);
      }
    }

    function drawFooter(ctx) {
      ctx.save();
      const rule = ctx.createLinearGradient(150, 0, WIDTH - 150, 0);
      rule.addColorStop(0, 'rgba(238, 206, 148, 0)');
      rule.addColorStop(0.5, 'rgba(238, 206, 148, 0.34)');
      rule.addColorStop(1, 'rgba(238, 206, 148, 0)');
      ctx.fillStyle = rule;
      ctx.fillRect(150, 1290, WIDTH - 300, 1.4);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(246, 225, 187, 0.68)';
      ctx.font = fontSans(500, 20);
      drawTrackedText(ctx, '松间星愿 NOËL  ·  MERRY CHRISTMAS', WIDTH / 2, 1334, 3);
      ctx.fillStyle = 'rgba(246, 225, 187, 0.42)';
      ctx.font = fontSans(400, 17);
      drawTrackedText(ctx, 'matter000.github.io/christmas', WIDTH / 2, 1364, 1.4);
      ctx.restore();
    }

    function drawPostcard(ctx, data, image) {
      ctx.save();
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawBackdrop(ctx);
      drawBrand(ctx);
      drawTree(ctx, TREE_BOX, image);
      drawOrnamentRule(ctx, 800, 310);
      drawWish(ctx, data);
      drawSignature(ctx, data);
      drawFooter(ctx);
      ctx.restore();
    }

    /* --- tree snapshot & data --- */
    function loadTreeImage() {
      if (treeImagePromise) return treeImagePromise;
      treeImagePromise = new Promise((resolve) => {
        const source = document.getElementById('tree-svg');
        if (!source) {
          resolve(null);
          return;
        }
        let url = null;
        try {
          const clone = source.cloneNode(true);
          clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          clone.setAttribute('width', String(TREE_VIEWBOX.width));
          clone.setAttribute('height', String(TREE_VIEWBOX.height));
          clone.removeAttribute('class');
          clone.removeAttribute('role');
          clone.removeAttribute('aria-label');
          const markup = new XMLSerializer().serializeToString(clone);
          url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
          const image = new Image();
          image.decoding = 'async';
          image.onload = () => {
            if (url) URL.revokeObjectURL(url);
            resolve(image);
          };
          image.onerror = () => {
            if (url) URL.revokeObjectURL(url);
            resolve(null);
          };
          image.src = url;
        } catch (error) {
          if (url) URL.revokeObjectURL(url);
          resolve(null);
        }
      });
      return treeImagePromise;
    }

    function normalizeData(data) {
      const text = String(data && data.text ? data.text : '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80) || '愿你今冬，心里一直有光。';
      const author = String(data && data.author ? data.author : '匿名旅人')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 12) || '匿名旅人';
      const date = String(data && data.date ? data.date : '').trim().slice(0, 12) || todayStamp();
      const color = data && ORB_PALETTES[data.color] ? data.color : 'gold';
      return { text, author, date, color, kind: data && data.kind === 'blessing' ? 'blessing' : 'wish' };
    }

    async function ensurePostcardFonts(data) {
      if (!document.fonts || typeof document.fonts.load !== 'function') return;
      try {
        // Base faces are already cached for the page; this also pulls the lazy
        // common-Hanzi supplement as soon as a typed wish or name needs it.
        await Promise.all([
          document.fonts.load('500 60px "Noel Serif SC"', `${data.text} —— ${data.author}`),
          document.fonts.load('400 22px "Noel Sans SC"', data.date || '01.01'),
          document.fonts.load('400 19px "Noel Sans SC"', '松间星愿 NOËL · MERRY CHRISTMAS 0123456789'),
        ]);
        await document.fonts.ready;
      } catch (error) {
        // Font loading is an enhancement; system serif / sans still draw the card.
      }
    }

    async function renderPostcard(data) {
      await ensurePostcardFonts(data);
      const image = await loadTreeImage();
      if (!active || active !== data) return;
      drawPostcard(context, data, image);
      latestBlob = null;
    }

    /* --- dialog --- */
    async function open(data, trigger) {
      const postcard = normalizeData(data);
      active = postcard;
      triggerElement = trigger instanceof HTMLElement ? trigger : document.activeElement;
      latestBlob = null;
      setFeedback('');
      if (sourceText) sourceText.textContent = `“${postcard.text}”`;
      if (sourceBy) sourceBy.textContent = `—— ${postcard.author} · ${postcard.date}`;
      canvas.setAttribute('aria-label', `心愿明信片预览：${postcard.text}。署名：${postcard.author}。`);
      if (downloadButton) downloadButton.disabled = true;
      if (shareButton) shareButton.disabled = true;
      if (!dialog.open) {
        dialog.showModal();
        document.documentElement.classList.add('postcard-open');
      }
      await renderPostcard(postcard);
      if (!dialog.open || active !== postcard) return;
      if (downloadButton) downloadButton.disabled = false;
      if (shareButton) shareButton.disabled = false;
      closeButton?.focus({ preventScroll: true });
    }

    function closeDialog() {
      if (dialog.open) dialog.close();
    }

    closeButton?.addEventListener('click', closeDialog);
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeDialog();
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('postcard-open');
      active = null;
      latestBlob = null;
      sharing = false;
      setFeedback('');
      const previous = triggerElement;
      triggerElement = null;
      if (previous && previous.isConnected) previous.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) closeDialog();
    });
    // Keep Tab / Shift+Tab cycling through the dialog's own controls.
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', dialog)
        .filter((element) => !element.disabled && !element.hidden && element.getClientRects().length > 0);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;
      if (event.shiftKey) {
        if (current === first || !dialog.contains(current)) {
          event.preventDefault();
          last.focus();
        }
      } else if (current === last || !dialog.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    });

    const canvasBlob = () => new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      } catch (error) {
        resolve(null);
      }
    });

    downloadButton?.addEventListener('click', async () => {
      if (!active || downloadButton.disabled) return;
      const postcard = active;
      downloadButton.disabled = true;
      setFeedback('');
      try {
        const blob = latestBlob || await canvasBlob();
        if (!blob) throw new Error('Postcard PNG unavailable');
        latestBlob = blob;
        const safeName = postcard.author
          .replace(/[\\/:*?"<>|\s]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 16) || '旅人';
        const filename = `松间星愿-心愿明信片-${safeName}.png`;
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.rel = 'noopener';
        anchor.style.display = 'none';
        dialog.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        if (active === postcard) setFeedback('明信片已生成 PNG，正在保存到你的设备。');
        SoundEngine.chime('wish');
      } catch (error) {
        if (active === postcard) setFeedback('保存没有成功，可以长按或右键预览图试试。');
      } finally {
        if (dialog.open) {
          downloadButton.disabled = false;
          if (active === postcard && document.activeElement !== downloadButton) {
            downloadButton.focus({ preventScroll: true });
          }
        }
      }
    });

    shareButton?.addEventListener('click', async () => {
      if (!active || sharing) return;
      const postcard = active;
      const message = `「${postcard.text}」\n—— ${postcard.author} · ${postcard.date}，来自「松间星愿 NOËL」\n${SITE_URL}`;
      sharing = true;
      shareButton.disabled = true;
      setFeedback('');
      try {
        const blob = latestBlob || await canvasBlob();
        if (blob) latestBlob = blob;
        let fileForShare = null;
        try {
          if (blob && typeof File === 'function' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
            const candidate = new File([blob], '松间星愿-心愿明信片.png', { type: 'image/png' });
            if (navigator.canShare({ files: [candidate] })) fileForShare = candidate;
          }
        } catch (error) {
          fileForShare = null;
        }
        if (fileForShare) {
          try {
            await navigator.share({ title: '松间星愿 · 心愿明信片', text: message, files: [fileForShare] });
            if (active === postcard) setFeedback('明信片已经分享出去啦。');
            SoundEngine.chime('wish');
            return;
          } catch (error) {
            if (error && error.name === 'AbortError') return;
            // Other share errors fall through to copying the blessing text.
          }
        }
        const copied = await copyText(message);
        if (active === postcard) {
          setFeedback(copied ? '已复制祝福文案和网址，去粘贴给想念的人吧。' : '复制没有成功，可以保存图片后手动分享。');
        }
        if (copied) SoundEngine.chime('wish');
      } finally {
        sharing = false;
        if (dialog.open) {
          shareButton.disabled = false;
          if (active === postcard && document.activeElement !== shareButton) {
            shareButton.focus({ preventScroll: true });
          }
        }
      }
    });

    postcardStudio = { open };
  }

  /* ==========================================================================
     Hero scene interactions
     ========================================================================== */
  function initScene() {
    const scene = $('#scene');
    const svg = $('#tree-svg');
    if (!scene || !svg) return;

    buildTreeSvg(svg);
    populateBulbs(svg);

    const lampSwitch = $('#lamp-switch');
    const lampLabel = $('#lamp-label');
    const lightButton = $('#light-btn');
    const starButton = $('#star-hit');
    const sparkleHost = $('#scene-sparkles');
    let celebrationTimer = null;

    const setLights = (on, withChime = false) => {
      scene.classList.toggle('lights-off', !on);
      if (lampSwitch) {
        lampSwitch.setAttribute('aria-pressed', String(on));
        lampSwitch.setAttribute('aria-label', on ? '关闭圣诞树彩灯' : '打开圣诞树彩灯');
      }
      if (lampLabel) lampLabel.textContent = on ? '彩灯已点亮' : '点亮彩灯';
      if (withChime) SoundEngine.chime(on ? 'lampOn' : 'lampOff');
    };

    const spawnSparkles = (count = 20) => {
      if (!sparkleHost) return;
      const colors = ['#ffe7b0', '#f8d48b', '#fff8e7', '#ffb8a3', '#b8ecd2'];
      for (let index = 0; index < count; index += 1) {
        const sparkle = document.createElement('span');
        sparkle.className = 'spark';
        const x = 16 + Math.random() * 68;
        const y = 9 + Math.random() * 74;
        const angle = (Math.random() - 0.5) * 1.7;
        const distance = 34 + Math.random() * 105;
        sparkle.style.setProperty('--x', `${x.toFixed(1)}%`);
        sparkle.style.setProperty('--y', `${y.toFixed(1)}%`);
        sparkle.style.setProperty('--size', `${randomInt(7, 16)}px`);
        sparkle.style.setProperty('--dx', `${(Math.sin(angle) * distance).toFixed(1)}px`);
        sparkle.style.setProperty('--dy', `${(-Math.abs(Math.cos(angle)) * distance - 12).toFixed(1)}px`);
        sparkle.style.setProperty('--delay', `${randomInt(0, 180)}ms`);
        sparkle.style.setProperty('--spark-color', colors[randomInt(0, colors.length - 1)]);
        sparkleHost.appendChild(sparkle);
        sparkle.addEventListener('animationend', () => sparkle.remove(), { once: true });
        window.setTimeout(() => sparkle.remove(), 1800);
      }
    };

    const celebrate = () => {
      if (scene.classList.contains('lights-off')) setLights(true, false);
      scene.classList.remove('is-celebrating');
      void scene.offsetWidth;
      scene.classList.add('is-celebrating');
      if (celebrationTimer) window.clearTimeout(celebrationTimer);
      celebrationTimer = window.setTimeout(() => scene.classList.remove('is-celebrating'), 1150);
      spawnSparkles(20);
      SoundEngine.chime('star');
    };

    // Expose a tiny hook so the “back to the tree” link can reward the wish-maker.
    window.celebrateTree = celebrate;

    lampSwitch?.addEventListener('click', () => {
      const currentlyOff = scene.classList.contains('lights-off');
      setLights(currentlyOff, true);
    });

    lightButton?.addEventListener('click', celebrate);

    starButton?.addEventListener('click', celebrate);

    if (!reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const hero = scene.closest('.hero');
      let frame = 0;
      let targetX = 0;
      let targetY = 0;
      const apply = () => {
        frame = 0;
        scene.style.setProperty('--px', targetX.toFixed(3));
        scene.style.setProperty('--py', targetY.toFixed(3));
      };
      hero?.addEventListener('pointermove', (event) => {
        const rect = scene.getBoundingClientRect();
        targetX = clamp((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
        targetY = clamp((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
        if (!frame) frame = window.requestAnimationFrame(apply);
      });
      hero?.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
        if (!frame) frame = window.requestAnimationFrame(apply);
      });
    }
  }

  /* ==========================================================================
     Snowfall canvas
     ========================================================================== */
  function initSnow() {
    const canvas = $('#snow');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    let width = 0;
    let height = 0;
    let flakes = [];
    let frameId = null;
    let lastTime = 0;
    let sprite = null;

    const buildSprite = () => {
      sprite = document.createElement('canvas');
      const size = 48;
      sprite.width = size;
      sprite.height = size;
      const spriteContext = sprite.getContext('2d');
      if (!spriteContext) return;
      const gradient = spriteContext.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, 'rgba(255, 252, 244, 1)');
      gradient.addColorStop(0.22, 'rgba(255, 248, 234, 0.98)');
      gradient.addColorStop(0.46, 'rgba(255, 247, 230, 0.34)');
      gradient.addColorStop(1, 'rgba(255, 247, 230, 0)');
      spriteContext.fillStyle = gradient;
      spriteContext.fillRect(0, 0, size, size);
    };

    const buildFlakes = () => {
      const count = clamp(Math.round(width / 19), 34, 84);
      flakes = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.1 + Math.random() * 2.3,
        speedY: 0.24 + Math.random() * 0.7,
        speedX: -0.16 + Math.random() * 0.32,
        drift: Math.random() * Math.PI * 2,
        driftSpeed: 0.006 + Math.random() * 0.014,
        alpha: 0.22 + Math.random() * 0.56,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.0008 + Math.random() * 0.0012,
        layer: index % 5 === 0 ? 1 : 0.76,
      }));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildFlakes();
      if (reducedMotion) drawStill();
    };

    const drawFlake = (flake, time) => {
      if (!sprite) return;
      const twinkle = 0.8 + Math.sin(time * flake.twinkleSpeed + flake.phase) * 0.2;
      const drawSize = flake.radius * 5.2 * flake.layer;
      context.globalAlpha = flake.alpha * twinkle;
      context.drawImage(sprite, flake.x - drawSize / 2, flake.y - drawSize / 2, drawSize, drawSize);
    };

    const drawStill = () => {
      context.clearRect(0, 0, width, height);
      flakes.forEach((flake) => drawFlake(flake, 1000));
      context.globalAlpha = 1;
    };

    const tick = (time) => {
      frameId = null;
      if (document.hidden) return;
      if (!lastTime) lastTime = time;
      const delta = Math.min(34, time - lastTime) / 16.667;
      lastTime = time;
      context.clearRect(0, 0, width, height);
      flakes.forEach((flake) => {
        flake.drift += flake.driftSpeed * delta;
        flake.x += (flake.speedX + Math.sin(flake.drift) * 0.26) * delta * flake.layer;
        flake.y += flake.speedY * delta * flake.layer;
        if (flake.y > height + 12) {
          flake.y = -12;
          flake.x = Math.random() * width;
        }
        if (flake.x < -14) flake.x = width + 14;
        if (flake.x > width + 14) flake.x = -14;
        drawFlake(flake, time);
      });
      context.globalAlpha = 1;
      if (!document.hidden) frameId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (reducedMotion) {
        drawStill();
        return;
      }
      if (frameId === null) {
        lastTime = 0;
        frameId = window.requestAnimationFrame(tick);
      }
    };

    buildSprite();
    resize();
    start();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (reducedMotion) drawStill();
      }, 140);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (frameId !== null) {
          window.cancelAnimationFrame(frameId);
          frameId = null;
        }
      } else {
        start();
      }
    });
  }

  /* ==========================================================================
     Sound toggle UI & footer year
     ========================================================================== */
  function initSoundToggle() {
    const button = $('#sound-toggle');
    if (!button) return;
    if (!SoundEngine.supported) {
      button.hidden = true;
      return;
    }
    button.setAttribute('title', '雪夜铃音');
    button.addEventListener('click', async () => {
      const result = await SoundEngine.toggle();
      if (!result.ok) return;
      button.setAttribute('aria-pressed', String(result.playing));
      button.setAttribute('aria-label', result.playing ? '关闭雪夜铃音' : '开启雪夜铃音');
    });
  }

  function initFooter() {
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function initSiteShare() {
    const button = $('#share-site');
    const label = $('#share-site-label');
    if (!button) return;
    let resetTimer = null;
    const setLabel = (text) => {
      if (label) label.textContent = text;
    };
    button.addEventListener('click', async () => {
      const title = '松间星愿 NOËL｜把心愿挂上圣诞树';
      const message = `松间星愿 NOËL · 把心愿挂上圣诞树\n${SITE_URL}`;
      if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
        try {
          await navigator.share({ title, text: '把心愿挂上圣诞树，今夜星光分你一半。', url: SITE_URL });
          setLabel('已分享，谢谢你传递星光');
          SoundEngine.chime('wish');
          if (resetTimer) window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(() => setLabel('把冬夜分享给朋友'), 2800);
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      const copied = await copyText(message);
      setLabel(copied ? '冬夜链接已复制' : '复制失败，请手动复制网址');
      if (copied) SoundEngine.chime('wish');
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => setLabel('把冬夜分享给朋友'), 2800);
    });
  }

  /* ---------- Boot ---------- */
  function init() {
    initReveal();
    initHeader();
    initCountdown();
    initScene();
    initPostcard();
    initWishes();
    initGifts();
    initBlessing();
    initSnow();
    initSoundToggle();
    initFooter();
    initSiteShare();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
