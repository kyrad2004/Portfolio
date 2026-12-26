/* Portfolio motion layer — no dependencies, no build step.
   Loaded with `defer` on every page. Everything degrades to a plain,
   fully-visible page if this file never runs. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------------------------------------------------------
       Reveal elements as they scroll into view.
       Targets are tagged here rather than in the HTML so the markup
       stays clean and no-JS visitors never see hidden content.
       --------------------------------------------------------------- */
    function setupReveal() {
        var groups = [
            '.project-grid .project-card',
            '.skills-section .cells .cell',
            '.skills-section .certification',
            '.experience-section .entry',
            '.goals-section h2',
            '.goal-list .goal',
            '.intro-section .text h2',
            '.intro-section .text p',
            '.intro-section .text .links',
            '.intro-section .headshot',
            '.project-detail-hero',
            '.project-detail .description',
            '.project-detail .project-actions',
            '.project-detail .demo-section',
            '.skills-section > h2',
            '.skills-section > .text',
            '.project-section > h2',
            '.experience-section > h2'
        ];

        var targets = [];
        groups.forEach(function (selector) {
            var found = document.querySelectorAll(selector);
            // Stagger each group independently so rows cascade rather than
            // every card on the page sharing one delay ramp.
            Array.prototype.forEach.call(found, function (el, i) {
                el.style.setProperty('--reveal-delay', Math.min(i, 6) * 0.07 + 's');
                el.setAttribute('data-reveal', '');
                targets.push(el);
            });
        });

        if (!targets.length) return;

        if (reduceMotion || !('IntersectionObserver' in window)) {
            targets.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

        targets.forEach(function (el) { observer.observe(el); });

        // The negative bottom rootMargin above means an element sitting in the
        // last 10% of a page that can't scroll any further never intersects,
        // and would stay invisible for good. Once we're at the bottom of the
        // page, reveal whatever is left.
        function revealRemainder() {
            var atBottom = window.innerHeight + window.scrollY >=
                           document.documentElement.scrollHeight - 2;
            if (!atBottom) return;
            targets.forEach(function (el) {
                if (el.classList.contains('is-visible')) return;
                el.classList.add('is-visible');
                observer.unobserve(el);
            });
        }

        window.addEventListener('scroll', revealRemainder, { passive: true });
        window.addEventListener('resize', revealRemainder);
        revealRemainder();
    }

    /* ---------------------------------------------------------------
       Cover: drift the image slower than the page and fade the overlay
       out as it scrolls away.
       --------------------------------------------------------------- */
    function setupCoverParallax() {
        var cover = document.querySelector('.cover');
        var media = document.querySelector('.cover-media');
        if (!cover || !media || reduceMotion) return;

        var content = cover.querySelector('.cover-content');
        var cue = cover.querySelector('.scroll-cue');
        var ticking = false;

        // The cue fades in via a CSS animation, and a running animation
        // outranks inline styles — so hand control back once it finishes,
        // otherwise the scroll fade below would never apply.
        if (cue) {
            cue.addEventListener('animationend', function (e) {
                if (e.target !== cue) return;   // the chevron's own loop bubbles up
                cue.style.animation = 'none';
                update();
            });
        }

        function update() {
            ticking = false;
            var height = cover.offsetHeight || 1;
            var y = Math.min(window.scrollY, height);

            media.style.transform = 'translate3d(0, ' + (y * 0.32).toFixed(1) + 'px, 0)';

            var fade = Math.max(0, 1 - y / (height * 0.6));
            if (content) content.style.opacity = fade.toFixed(3);
            if (cue) cue.style.opacity = Math.max(0, 1 - y / (height * 0.25)).toFixed(3);
        }

        window.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        window.addEventListener('resize', update);
        update();
    }

    /* ---------------------------------------------------------------
       Home page: the nav floats over the cover, then turns solid once
       the cover has scrolled past.
       --------------------------------------------------------------- */
    function setupNavOverlay() {
        if (!document.body.classList.contains('has-cover')) return;

        var nav = document.querySelector('.topnav');
        var cover = document.querySelector('.cover');
        if (!nav || !cover) return;

        var ticking = false;

        function update() {
            ticking = false;
            var trigger = cover.offsetHeight - nav.offsetHeight;
            nav.classList.toggle('is-stuck', window.scrollY > trigger);
        }

        window.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        window.addEventListener('resize', update);
        update();
    }


    /* ---------------------------------------------------------------
       Hobbies strip: the row scrolls natively, so these only nudge it
       and reflect whether there is anywhere left to go.
       --------------------------------------------------------------- */
    function setupHobbyStrip() {
        var section = document.querySelector('.hobbies');
        if (!section) return;

        var strip = section.querySelector('.hobby-strip');
        var prev = section.querySelector('.hobby-prev');
        var next = section.querySelector('.hobby-next');
        if (!strip || !prev || !next) return;

        function step() {
            var card = strip.querySelector('li');
            if (!card) return strip.clientWidth;
            var gap = parseFloat(getComputedStyle(strip).columnGap || getComputedStyle(strip).gap) || 0;
            return card.getBoundingClientRect().width + gap;
        }

        var ticking = false;

        function update() {
            ticking = false;
            var max = strip.scrollWidth - strip.clientWidth;
            section.classList.toggle('has-overflow', max > 1);
            // 2px of slack: fractional scroll positions never land exactly on 0 or max
            prev.disabled = strip.scrollLeft <= 2;
            next.disabled = strip.scrollLeft >= max - 2;
        }

        function scrollBy(dir) {
            strip.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
        }

        prev.addEventListener('click', function () { scrollBy(-1); });
        next.addEventListener('click', function () { scrollBy(1); });

        strip.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        window.addEventListener('resize', update);
        update();
    }


    /* ---------------------------------------------------------------
       Goals: write the done/total count from the list itself, so it
       cannot drift when the list is edited by hand.
       --------------------------------------------------------------- */
    function setupGoalCount() {
        var out = document.querySelector('[data-goal-count]');
        if (!out) return;

        var total = document.querySelectorAll('.goal-list .goal').length;
        if (!total) return;

        var done = document.querySelectorAll('.goal-list .goal.is-done').length;
        out.textContent = done + ' of ' + total + ' done';
    }

    setupGoalCount();
    setupReveal();
    setupCoverParallax();
    setupNavOverlay();
    setupHobbyStrip();
})();
