/**
 * The Logos — Cinematic Editorial Motion Engine
 * Features:
 * 1. Pointer-tracking spotlight borders & surface glow (--mx, --my)
 * 2. 3D tilt + glare sheen on the masthead showcase card (--gx, --gy) + ambient parallax
 * 3. Subtle magnetic pull on primary CTAs
 * 4. Sliding gold active indicator on homepage category tabs
 * 5. Live count-up animation for archive statistics ([data-count])
 * 6. GSAP + ScrollTrigger staggered reveals (never hides content in CSS; soft-nav safe)
 */
(function () {
    'use strict';

    const reducedMotion = () =>
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = () =>
        window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let cleanups = [];
    let activeTriggers = [];

    function on(target, type, handler, options) {
        target.addEventListener(type, handler, options);
        cleanups.push(() => target.removeEventListener(type, handler, options));
    }

    function teardown() {
        cleanups.forEach((fn) => {
            try { fn(); } catch (_) {}
        });
        cleanups = [];
        activeTriggers.forEach((t) => {
            try { t.kill(); } catch (_) {}
        });
        activeTriggers = [];
        if (window.gsap) {
            try {
                window.gsap.killTweensOf(
                    '.j-masthead__copy > *, .j-masthead-card, .j-feature, .j-post-card, .j-path-card, .j-project-card, .j-subscribe, .archive-card, .related-post-card'
                );
            } catch (_) {}
        }
    }

    /* 1. Pointer-tracking spotlight glow */
    function initSpotlights() {
        if (!finePointer()) return;
        const selector =
            '.j-feature, .j-post-card, .j-path-card, .j-project-card, .j-subscribe, .archive-card, .related-post-card, .nav-item, .ai-summary-box';
        document.querySelectorAll(selector).forEach((el) => {
            const onMove = (e) => {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                const rect = el.getBoundingClientRect();
                el.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
                el.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
            };
            on(el, 'pointermove', onMove, { passive: true });
        });
    }

    /* 2. 3D tilt + glare on .j-masthead-card + ambient orb parallax */
    function initTiltCard() {
        if (reducedMotion() || !finePointer()) return;

        const card = document.querySelector('.j-masthead-card');
        if (card) {
            const maxDeg = 6;
            let rafId = null;
            let targetRx = 0;
            let targetRy = 0;

            const applyTilt = () => {
                card.style.transform =
                    `perspective(900px) rotateX(${targetRx.toFixed(2)}deg) rotateY(${targetRy.toFixed(2)}deg) translateY(-2px)`;
                rafId = null;
            };

            on(card, 'pointermove', (e) => {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                const rect = card.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;
                targetRy = (px - 0.5) * 2 * maxDeg;
                targetRx = (0.5 - py) * 2 * maxDeg;
                card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
                card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
                card.classList.add('is-tilting');
                if (!rafId) rafId = requestAnimationFrame(applyTilt);
            }, { passive: true });

            on(card, 'pointerleave', () => {
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
                card.classList.remove('is-tilting');
                card.style.transform = '';
            });
        }

        const masthead = document.querySelector('.j-masthead');
        const ambient = document.querySelector('.j-masthead__ambient');
        if (masthead && ambient) {
            on(masthead, 'pointermove', (e) => {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                const rect = masthead.getBoundingClientRect();
                const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
                const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
                ambient.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            }, { passive: true });

            on(masthead, 'pointerleave', () => {
                ambient.style.transform = '';
            });
        }
    }

    /* 3. Subtle magnetic pull on primary CTAs */
    function initMagneticButtons() {
        if (reducedMotion() || !finePointer()) return;
        const buttons = document.querySelectorAll('.j-cta-primary, .j-btn--primary, #subscribe-btn, .article-audio-cta');
        buttons.forEach((btn) => {
            on(btn, 'pointermove', (e) => {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                const rect = btn.getBoundingClientRect();
                const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
                const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
                btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            }, { passive: true });

            on(btn, 'pointerleave', () => {
                btn.style.transform = '';
            });
        });
    }

    /* 4. Sliding category tab indicator (.j-tab-indicator inside .j-tabs) */
    function initSlidingTabs() {
        const tabsWrap = document.querySelector('.j-tabs');
        if (!tabsWrap) return;
        const indicator = tabsWrap.querySelector('.j-tab-indicator');
        if (!indicator) return;

        function positionIndicator(instant) {
            const active = tabsWrap.querySelector('.j-tab.is-active');
            if (!active) {
                indicator.style.opacity = '0';
                return;
            }
            if (instant) {
                const prev = indicator.style.transition;
                indicator.style.transition = 'none';
                indicator.style.width = active.offsetWidth + 'px';
                indicator.style.height = active.offsetHeight + 'px';
                indicator.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
                indicator.style.opacity = '1';
                // force reflow then restore
                void indicator.offsetWidth;
                indicator.style.transition = prev;
            } else {
                indicator.style.width = active.offsetWidth + 'px';
                indicator.style.height = active.offsetHeight + 'px';
                indicator.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
                indicator.style.opacity = '1';
            }
        }

        positionIndicator(true);
        requestAnimationFrame(() => positionIndicator(true));
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => positionIndicator(true));
        }

        const onTabChanged = () => positionIndicator(false);
        const onResize = () => positionIndicator(true);
        on(window, 'home-tab-changed', onTabChanged);
        on(window, 'resize', onResize, { passive: true });
    }

    /* 5. Live count-up animation for [data-count] stats */
    function initCountUps() {
        const nodes = Array.from(document.querySelectorAll('[data-count]'));
        if (!nodes.length) return;
        if (reducedMotion() || !('IntersectionObserver' in window)) return;

        const runCounter = (el) => {
            if (el.dataset.counted === 'true') return;
            el.dataset.counted = 'true';
            const target = parseInt(el.dataset.count || '0', 10);
            if (!Number.isFinite(target) || target <= 0) return;
            const duration = 900;
            const startTime = performance.now();

            const step = (now) => {
                const t = Math.min(1, (now - startTime) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                el.textContent = String(Math.round(eased * target));
                if (t < 1) requestAnimationFrame(step);
                else el.textContent = String(target);
            };
            requestAnimationFrame(step);
        };

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        runCounter(entry.target);
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.3 }
        );

        nodes.forEach((el) => observer.observe(el));
        cleanups.push(() => observer.disconnect());
    }

    /* 6. GSAP + ScrollTrigger reveals (opacity always defaults to 1 if GSAP unavailable) */
    function initScrollReveals() {
        if (reducedMotion() || !window.gsap) return;
        const gsap = window.gsap;
        const hasST = typeof window.ScrollTrigger !== 'undefined';
        if (hasST) {
            gsap.registerPlugin(window.ScrollTrigger);
        }

        // Masthead hero entrance
        const heroItems = document.querySelectorAll('.j-masthead__copy > *');
        if (heroItems.length) {
            gsap.from(heroItems, {
                opacity: 0,
                y: 18,
                duration: 0.65,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
            });
        }

        const heroCard = document.querySelector('.j-masthead-card');
        if (heroCard) {
            gsap.from(heroCard, {
                opacity: 0,
                y: 22,
                scale: 0.96,
                duration: 0.78,
                delay: 0.12,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
            });
        }

        if (!hasST) return;

        const addGroupReveal = (selector, opts) => {
            const items = Array.from(document.querySelectorAll(selector));
            if (!items.length) return;
            const triggerEl = opts.trigger ? document.querySelector(opts.trigger) : items[0];
            if (!triggerEl) return;

            const tween = gsap.from(items, {
                opacity: 0,
                y: opts.y ?? 22,
                duration: opts.duration ?? 0.56,
                stagger: opts.stagger ?? 0.065,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: triggerEl,
                    start: 'top 90%',
                    once: true,
                },
            });
            if (tween.scrollTrigger) activeTriggers.push(tween.scrollTrigger);
        };

        addGroupReveal('#feature', { trigger: '#feature', y: 20, duration: 0.6, stagger: 0 });
        addGroupReveal('#recent .j-post-card:not([hidden])', { trigger: '#home-post-grid', stagger: 0.06 });
        addGroupReveal('#paths .j-path-card', { trigger: '#paths', stagger: 0.09 });
        addGroupReveal('#projects .j-project-card', { trigger: '#projects', stagger: 0.09 });
        addGroupReveal('#subscribe', { trigger: '#subscribe', y: 18, duration: 0.55, stagger: 0 });
        addGroupReveal('.related-post-card', { trigger: '.related-posts', stagger: 0.08 });

        // First visible batch of archive cards so long archives feel brisk and lively
        const archiveCards = Array.from(document.querySelectorAll('.archive-card:not([hidden])')).slice(0, 8);
        if (archiveCards.length) {
            gsap.from(archiveCards, {
                opacity: 0,
                y: 16,
                duration: 0.45,
                stagger: 0.045,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
            });
        }
    }

    function initAll() {
        teardown();
        initSpotlights();
        initTiltCard();
        initMagneticButtons();
        initSlidingTabs();
        initCountUps();
        initScrollReveals();
    }

    window.addEventListener('beforeSoftNavigate', teardown);
    window.addEventListener('pageReady', initAll);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll, { once: true });
    } else {
        initAll();
    }
})();
