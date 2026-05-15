document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // ----------------------------
    // Theme toggle
    // ----------------------------
    const themeBtn = document.querySelector('.theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') || 'dark';
            const next = current === 'dark' ? 'light' : 'dark';
            const apply = () => {
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
            };
            if (document.startViewTransition) {
                document.startViewTransition(apply);
            } else {
                apply();
            }
        });
    }

    // ----------------------------
    // Mobile nav toggle
    // ----------------------------
    const navToggle = document.querySelector('.nav-toggle');
    const siteNav = document.querySelector('.site-nav');
    if (navToggle && siteNav) {
        navToggle.setAttribute('aria-controls', 'site-nav');
        siteNav.id = 'site-nav';
        navToggle.addEventListener('click', () => {
            const isOpen = siteNav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', isOpen);
        });
        document.addEventListener('click', (e) => {
            if (!navToggle.contains(e.target) && !siteNav.contains(e.target)) {
                siteNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && siteNav.classList.contains('open')) {
                siteNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.focus();
            }
        });
    }

    // ----------------------------
    // Scroll to top (rAF-throttled)
    // ----------------------------
    const scrollBtn = document.querySelector('.scroll-top');
    if (scrollBtn) {
        let scrollTicking = false;
        window.addEventListener('scroll', () => {
            if (!scrollTicking) {
                requestAnimationFrame(() => {
                    scrollBtn.classList.toggle('visible', window.scrollY > 400);
                    scrollTicking = false;
                });
                scrollTicking = true;
            }
        }, { passive: true });
        scrollBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // ----------------------------
    // Reading progress bar (JS fallback for browsers without animation-timeline)
    // ----------------------------
    const progressBar = document.querySelector('.reading-progress');
    if (progressBar && !CSS.supports('animation-timeline', 'scroll()')) {
        let progressTicking = false;
        window.addEventListener('scroll', () => {
            if (!progressTicking) {
                requestAnimationFrame(() => {
                    const h = document.documentElement.scrollHeight - window.innerHeight;
                    progressBar.style.width = h > 0 ? (window.scrollY / h * 100) + '%' : '0%';
                    progressTicking = false;
                });
                progressTicking = true;
            }
        }, { passive: true });
    }

    // ----------------------------
    // Reveal on scroll (staggered)
    // ----------------------------
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length && 'IntersectionObserver' in window) {
        const obs = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
        revealEls.forEach((el) => obs.observe(el));
    }

    // ----------------------------
    // Active section indicator
    // ----------------------------
    const sections = document.querySelectorAll('.home-section[id]');
    const navLinks = document.querySelectorAll('.site-nav .nav-link');
    if (sections.length && navLinks.length) {
        const sectionObs = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const id = entry.target.id;
                    navLinks.forEach((link) => {
                        const href = link.getAttribute('href');
                        if (href && href.includes('#' + id)) {
                            link.classList.add('scrolled');
                        } else {
                            link.classList.remove('scrolled');
                        }
                    });
                }
            });
        }, { threshold: 0.3, rootMargin: '-20% 0px -60% 0px' });
        sections.forEach((s) => sectionObs.observe(s));
    }

    // Highlight active home section for subtle section-number accent
    const homeSections = document.querySelectorAll('.home-section');
    if (homeSections.length) {
        const setActiveSection = (activeSection) => {
            homeSections.forEach((section) => {
                section.classList.toggle('is-active', section === activeSection);
            });
        };

        setActiveSection(homeSections[0]);

        const homeSectionObs = new IntersectionObserver((entries) => {
            let best = null;
            let bestRatio = 0;

            entries.forEach((entry) => {
                if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
                    best = entry.target;
                    bestRatio = entry.intersectionRatio;
                }
            });

            if (best) setActiveSection(best);
        }, { threshold: [0.2, 0.45, 0.7], rootMargin: '-30% 0px -45% 0px' });

        homeSections.forEach((section) => homeSectionObs.observe(section));
    }

    // ----------------------------
    // Tag filtering (projects/writeups)
    // ----------------------------
    const filterBtns = document.querySelectorAll('.tag-filter');
    const filterItems = document.querySelectorAll('.listing-card');
    if (filterBtns.length && filterItems.length) {
        // aria-live region for screen readers
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.className = 'sr-only';
        filterItems[0].parentElement.parentElement.appendChild(liveRegion);

        const emptyState = document.querySelector('.filter-empty-state');

        const runFilter = (tag) => {
            filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.tag === tag));
            let visible = 0;
            filterItems.forEach((item) => {
                if (tag === 'all') {
                    item.style.display = '';
                    visible++;
                } else {
                    const tags = (item.dataset.tags || '').split(',');
                    const show = tags.includes(tag);
                    item.style.display = show ? '' : 'none';
                    if (show) visible++;
                }
            });
            liveRegion.textContent = visible + ' result' + (visible !== 1 ? 's' : '') + ' shown';
            if (emptyState) {
                emptyState.classList.toggle('visible', visible === 0);
            }
        };
        filterBtns.forEach((btn) => {
            if (btn.hasAttribute('data-expand-filters')) return;
            btn.addEventListener('click', () => {
                if (btn.classList.contains('active')) return;
                runFilter(btn.dataset.tag);
            });
        });
        document.querySelectorAll('.chip-link[data-filter-tag]').forEach((chip) => {
            chip.addEventListener('click', (e) => {
                e.preventDefault();
                runFilter(chip.dataset.filterTag);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });

        // Expand/collapse overflow tags
        document.querySelectorAll('[data-expand-filters]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const filters = btn.closest('.tag-filters');
                if (!filters) return;

                const isExpanded = filters.classList.toggle('expanded');
                btn.setAttribute('aria-expanded', String(isExpanded));
                const moreLabel = btn.dataset.labelMore || 'More';
                const lessLabel = btn.dataset.labelLess || 'Less';
                btn.textContent = isExpanded ? `${lessLabel} ▾` : `${moreLabel} ▸`;

                const targetId = btn.getAttribute('aria-controls');
                if (targetId) {
                    const overflow = document.getElementById(targetId);
                    if (overflow) overflow.setAttribute('aria-hidden', String(!isExpanded));
                }
            });
        });

        // Reset filter from empty state
        document.querySelectorAll('[data-filter-reset]').forEach((control) => {
            control.addEventListener('click', () => {
                runFilter('all');
            });
        });
    }

    // ----------------------------
    // ToC generation
    // ----------------------------
    const toc = document.querySelector('.toc');
    const articleContent = document.querySelector('.article-content');
    if (toc && articleContent) {
        const headings = articleContent.querySelectorAll('h2, h3');
        if (headings.length) {
            const list = document.createElement('ol');
            list.className = 'toc-list';
            let num = 0;
            headings.forEach((h) => {
                if (!h.id) {
                    h.id = h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                }
                const level = h.tagName.toLowerCase();
                if (level === 'h2') num++;
                const li = document.createElement('li');
                li.className = 'toc-item toc-' + level;
                const a = document.createElement('a');
                a.className = 'toc-link';
                a.href = '#' + h.id;
                if (level === 'h2') {
                    a.innerHTML = '<span class="toc-number">' + String(num).padStart(2, '0') + '</span>' + h.textContent;
                } else {
                    a.textContent = h.textContent;
                }
                li.appendChild(a);
                list.appendChild(li);
            });
            toc.appendChild(list);

            // Active TOC tracking
            const tocLinks = toc.querySelectorAll('.toc-link');
            const headingIds = Array.from(headings).map((h) => h.id);
            const visibleHeadings = new Set();

            const tocObs = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibleHeadings.add(entry.target.id);
                    } else {
                        visibleHeadings.delete(entry.target.id);
                    }
                });

                // Pick the first visible heading in document order
                let activeId = null;
                for (const id of headingIds) {
                    if (visibleHeadings.has(id)) {
                        activeId = id;
                        break;
                    }
                }

                // If no heading is visible, find the last one that was scrolled past
                if (!activeId) {
                    const scrollY = window.scrollY + 100;
                    for (let i = headingIds.length - 1; i >= 0; i--) {
                        const el = document.getElementById(headingIds[i]);
                        if (el && el.offsetTop <= scrollY) {
                            activeId = headingIds[i];
                            break;
                        }
                    }
                }

                if (activeId) {
                    tocLinks.forEach((l) => l.classList.remove('active'));
                    const activeLink = toc.querySelector('.toc-link[href="#' + activeId + '"]');
                    if (activeLink) {
                        activeLink.classList.add('active');
                    }
                }
            }, { rootMargin: '-80px 0px -60% 0px' });
            headings.forEach((h) => tocObs.observe(h));
        } else {
            toc.parentElement.style.display = 'none';
        }
    }

    // ----------------------------
    // Code block enhancements
    // ----------------------------
    const copyCodeToClipboard = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);

        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);

        if (!copied) {
            throw new Error('Fallback copy failed');
        }
    };

    document.querySelectorAll('.article-content pre, .blog-content pre, .guide-content pre, .project-content pre').forEach((pre) => {
        if (pre.closest('.code-block-wrapper')) return;

        const code = pre.querySelector('code');
        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';

        const header = document.createElement('div');
        header.className = 'code-block-header';

        let lang = '';
        if (code) {
            const cls = Array.from(code.classList).find((c) => c.startsWith('language-'));
            if (cls) lang = cls.replace('language-', '');
        }

        const label = document.createElement('span');
        label.className = 'code-lang-label';
        label.textContent = lang || '';

        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.type = 'button';
        copyBtn.innerHTML = 'Copy';
        copyBtn.setAttribute('aria-label', 'Copy code block');

        copyBtn.addEventListener('click', async () => {
            const text = code ? code.textContent : pre.textContent;
            try {
                await copyCodeToClipboard(text);
                copyBtn.textContent = 'Copied';
                copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.textContent = 'Copy';
                    copyBtn.classList.remove('copied');
                }, 1500);
            } catch (error) {
                console.error('Copy failed:', error);
                copyBtn.textContent = 'Copy failed';
                setTimeout(() => {
                    copyBtn.textContent = 'Copy';
                }, 1800);
            }
        });

        header.appendChild(label);
        header.appendChild(copyBtn);

        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(header);
        wrapper.appendChild(pre);
    });
    // ----------------------------
    // Table overflow wrappers
    // ----------------------------
    document.querySelectorAll('.article-content table').forEach((table) => {
        if (table.parentElement.classList.contains('table-wrapper')) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'table-wrapper';
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

});
