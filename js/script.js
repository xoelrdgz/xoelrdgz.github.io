document.addEventListener('DOMContentLoaded', function () {
    const themeToggle = document.querySelector('.theme-toggle');
    const storedTheme = localStorage.getItem('theme');

    // Dynamic favicon based on theme
    function updateFavicon(theme) {
        const favicon = document.querySelector('link[rel="icon"]');
        if (favicon) {
            // Use light favicon (bright icon) for dark theme, dark favicon for light theme
            const faviconPath = theme === 'light'
                ? '/assets/favicon-dark.svg'
                : '/assets/favicon-light.svg';

            // Only update if alternate favicon exists (fallback to default)
            const img = new Image();
            img.onload = () => { favicon.href = faviconPath; };
            img.onerror = () => { /* Keep default favicon */ };
            img.src = faviconPath;
        }
    }

    if (storedTheme) {
        document.documentElement.setAttribute('data-theme', storedTheme);
        updateFavicon(storedTheme);
    } else {
        updateFavicon('dark'); // Default theme
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';

            if (newTheme === 'dark') {
                document.documentElement.removeAttribute('data-theme');
            } else {
                document.documentElement.setAttribute('data-theme', newTheme);
            }

            localStorage.setItem('theme', newTheme);
            updateFavicon(newTheme);
        });
    }

    const navToggle = document.querySelector('.nav-toggle');
    const siteNav = document.querySelector('.site-nav');

    if (navToggle && siteNav) {
        navToggle.addEventListener('click', function () {
            const isOpen = siteNav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', isOpen);

            const icon = navToggle.querySelector('.icon');
            if (icon) {
                icon.outerHTML = isOpen
                    ? '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
                    : '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
            }
        });

        document.addEventListener('click', function (e) {
            if (!navToggle.contains(e.target) && !siteNav.contains(e.target)) {
                siteNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                const icon = navToggle.querySelector('.icon');
                if (icon) icon.outerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
            }
        });
    }

    const homeNavItems = document.querySelectorAll('.home-nav-item');
    const homeSections = document.querySelectorAll('.home-section');

    if (homeNavItems.length > 0 && homeSections.length > 0) {
        function showSection(targetId) {
            homeSections.forEach(section => {
                section.classList.remove('active');
                section.setAttribute('aria-hidden', 'true');
            });

            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.add('active');
                targetSection.setAttribute('aria-hidden', 'false');
            }

            homeNavItems.forEach(navItem => {
                const isActive = navItem.getAttribute('data-target') === targetId;
                navItem.classList.toggle('active', isActive);
                navItem.setAttribute('aria-selected', isActive);
            });
        }

        function handleHashChange() {
            const hash = window.location.hash.slice(1);
            if (hash && document.getElementById(hash)) {
                showSection(hash);
            } else {
                showSection('about');
            }
        }

        homeNavItems.forEach(item => {
            item.addEventListener('click', function () {
                const targetId = this.getAttribute('data-target');
                window.location.hash = targetId;
            });

            item.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.click();
                }
            });
        });

        window.addEventListener('hashchange', handleHashChange);
        handleHashChange();
    }

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href').slice(1);
            const targetElement = document.getElementById(targetId);

            if (targetElement && !this.closest('.home-nav')) {
                e.preventDefault();
                const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    const scrollBtn = document.createElement('button');
    scrollBtn.className = 'scroll-top';
    scrollBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    scrollBtn.setAttribute('aria-label', 'Scroll to top');
    scrollBtn.setAttribute('type', 'button');
    document.body.appendChild(scrollBtn);

    function toggleScrollButton() {
        scrollBtn.classList.toggle('visible', window.scrollY > 500);
    }

    window.addEventListener('scroll', toggleScrollButton, { passive: true });

    scrollBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const tocContainer = document.querySelector('.toc');
    const contentContainer = document.querySelector('.blog-content, .guide-content, .project-content');

    if (tocContainer && contentContainer) {
        const headings = contentContainer.querySelectorAll('h2');

        if (headings.length > 2) {
            const tocList = document.createElement('ol');

            headings.forEach((heading, index) => {
                if (!heading.id) {
                    heading.id = 'section-' + (index + 1);
                }

                const listItem = document.createElement('li');
                const link = document.createElement('a');
                link.href = '#' + heading.id;
                link.textContent = heading.textContent;
                listItem.appendChild(link);
                tocList.appendChild(listItem);
            });

            tocContainer.appendChild(tocList);
        } else {
            tocContainer.style.display = 'none';
        }
    }

    const tagFilters = document.querySelectorAll('.tag-filter');
    const filterableCards = document.querySelectorAll('.project-card[data-tags], .guide-card[data-tags]');

    if (tagFilters.length > 0 && filterableCards.length > 0) {
        function applyFilter(selectedTag) {
            tagFilters.forEach(f => {
                f.classList.toggle('active', f.getAttribute('data-tag') === selectedTag || (selectedTag === '' && f.getAttribute('data-tag') === 'all'));
            });

            filterableCards.forEach(card => {
                if (selectedTag === 'all' || selectedTag === '') {
                    card.classList.remove('hidden');
                } else {
                    const cardTags = card.getAttribute('data-tags').split(',');
                    if (cardTags.includes(selectedTag)) {
                        card.classList.remove('hidden');
                    } else {
                        card.classList.add('hidden');
                    }
                }
            });

            const visibleCards = document.querySelectorAll('.project-card:not(.hidden), .guide-card:not(.hidden)');
            visibleCards.forEach((card, index) => {
                card.style.animationDelay = (index * 0.05) + 's';
                card.classList.remove('card-animate');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        card.classList.add('card-animate');
                    });
                });
            });
        }

        tagFilters.forEach(filter => {
            filter.addEventListener('click', function () {
                const selectedTag = this.getAttribute('data-tag');
                window.location.hash = selectedTag === 'all' ? '' : selectedTag;
                applyFilter(selectedTag);
            });
        });

        document.querySelectorAll('.tag[data-filter-tag], .topic-link[data-filter-tag]').forEach(tag => {
            tag.addEventListener('click', function (e) {
                e.preventDefault();
                const selectedTag = this.getAttribute('data-filter-tag');
                window.location.hash = selectedTag;
                applyFilter(selectedTag);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });

        function applyHashFilter() {
            const hash = window.location.hash.slice(1);
            if (hash) {
                applyFilter(hash);
            }
        }

        applyHashFilter();
        window.addEventListener('hashchange', applyHashFilter);
    }

    if ('loading' in HTMLImageElement.prototype) {
        const images = document.querySelectorAll('img[loading="lazy"]');
        images.forEach(img => {
            if (img.dataset.src) {
                img.src = img.dataset.src;
            }
        });
    } else {
        const lazyImages = document.querySelectorAll('img[loading="lazy"]');

        if (lazyImages.length > 0 && 'IntersectionObserver' in window) {
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        if (img.dataset.src) {
                            img.src = img.dataset.src;
                        }
                        observer.unobserve(img);
                    }
                });
            });

            lazyImages.forEach(img => imageObserver.observe(img));
        }
    }

    const codeBlocks = document.querySelectorAll('.blog-content pre, .guide-content pre, .project-content pre');

    codeBlocks.forEach(pre => {
        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const codeEl = pre.querySelector('code');
        let language = '';
        if (codeEl && codeEl.className) {
            const match = codeEl.className.match(/language-(\w+)/);
            if (match) {
                language = match[1];
            }
        }

        const highlightDiv = pre.closest('.highlight');
        if (!language && highlightDiv) {
            const langClass = highlightDiv.className.match(/language-(\w+)/);
            if (langClass) {
                language = langClass[1];
            } else {
                const parentFig = highlightDiv.closest('figure');
                if (parentFig && parentFig.className) {
                    const figLang = parentFig.className.match(/highlight-(\w+)|language-(\w+)/);
                    if (figLang) language = figLang[1] || figLang[2];
                }
            }
        }

        if (!language && highlightDiv) {
            const commonLangs = ['bash', 'shell', 'python', 'ruby', 'javascript', 'java', 'c', 'cpp', 'rust', 'go', 'yaml', 'json', 'xml', 'html', 'css', 'sql', 'nmap'];
            for (const lang of commonLangs) {
                if (highlightDiv.className.includes(lang)) {
                    language = lang;
                    break;
                }
            }
        }

        wrapper.setAttribute('data-lang', language || 'text');

        const terminalLangs = ['console', 'terminal', 'shell', 'sh', 'text', 'plaintext', 'bash', ''];
        let displayLang = language || 'terminal';
        const langLower = language.toLowerCase();

        if (terminalLangs.includes(langLower) || !language) {
            wrapper.classList.add('terminal-block');
            if (!['bash', 'sh', 'shell'].includes(langLower)) {
                displayLang = 'terminal';
            }
        }

        const header = document.createElement('div');
        header.className = 'code-block-header';

        const langLabel = document.createElement('span');
        langLabel.className = 'code-lang-label';
        langLabel.textContent = displayLang;
        header.appendChild(langLabel);

        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy';
        copyBtn.type = 'button';
        header.appendChild(copyBtn);

        wrapper.insertBefore(header, pre);

        copyBtn.addEventListener('click', async function () {
            const code = pre.querySelector('code') || pre;
            try {
                await navigator.clipboard.writeText(code.textContent);
                copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Copied!';
                copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy';
                    copyBtn.classList.remove('copied');
                }, 2000);
            } catch (err) {
                copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Error';
            }
        });
    });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion) {
        const animatedElements = document.querySelectorAll('.project-card, .guide-card, .blog-card, .skill-category, .contact-button');

        if (animatedElements.length > 0 && 'IntersectionObserver' in window) {
            animatedElements.forEach(el => el.classList.add('animate-on-scroll'));

            const scrollObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animated');
                        scrollObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

            animatedElements.forEach(el => scrollObserver.observe(el));
        }
    }

    const articleContent = document.querySelector('.blog-content, .guide-content, .project-content');

    if (articleContent) {
        const progressBar = document.createElement('div');
        progressBar.className = 'reading-progress';
        document.body.appendChild(progressBar);

        function updateProgress() {
            const scrollTop = window.scrollY;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = (scrollTop / docHeight) * 100;
            progressBar.style.width = Math.min(progress, 100) + '%';
        }

        window.addEventListener('scroll', updateProgress, { passive: true });
        updateProgress();
    }

    const tocNav = document.querySelector('.toc');
    const contentArea = document.querySelector('.blog-content, .guide-content, .project-content');

    if (tocNav && contentArea) {
        const existingUl = tocNav.querySelector('.toc-list');
        const existingOl = tocNav.querySelector('ol');
        if (existingUl) existingUl.remove();
        if (existingOl) existingOl.remove();

        const headings = contentArea.querySelectorAll('h2, h3');

        if (headings.length > 2) {
            const tocList = document.createElement('ul');
            tocList.className = 'toc-list';

            let h2Count = 0;
            let h3Count = 0;

            headings.forEach((heading, index) => {
                if (!heading.id) {
                    heading.id = 'heading-' + index;
                }

                const li = document.createElement('li');
                const link = document.createElement('a');
                link.href = '#' + heading.id;
                link.className = 'toc-link';

                if (heading.tagName === 'H2') {
                    h2Count++;
                    h3Count = 0;
                    li.className = 'toc-item';
                    link.innerHTML = `<span class="toc-number">${h2Count}.</span> ${heading.textContent}`;
                } else {
                    h3Count++;
                    li.className = 'toc-item toc-h3';
                    link.innerHTML = `<span class="toc-number">${h2Count}.${h3Count}</span> ${heading.textContent}`;
                }

                li.appendChild(link);
                tocList.appendChild(li);
            });

            tocNav.appendChild(tocList);
        } else {
            tocNav.style.display = 'none';
        }
    }

    const articleHeader = document.querySelector('.page-header');
    const pageTitle = document.querySelector('.page-header h1');

    if (articleHeader && pageTitle && (document.querySelector('.blog-content') || document.querySelector('.guide-content') || document.querySelector('.project-content'))) {
        const shareContainer = document.createElement('div');
        shareContainer.className = 'share-buttons';

        const pageUrl = encodeURIComponent(window.location.href);
        const title = encodeURIComponent(pageTitle.textContent);

        shareContainer.innerHTML = `
            <span class="share-label">Share:</span>
            <a href="https://twitter.com/intent/tweet?url=${pageUrl}&text=${title}" target="_blank" rel="noopener noreferrer" class="share-btn" aria-label="Share on X">
                <svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}" target="_blank" rel="noopener noreferrer" class="share-btn" aria-label="Share on LinkedIn">
                <svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            </a>
            <button class="share-btn copy-link-btn" aria-label="Copy link">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </button>
        `;

        articleHeader.appendChild(shareContainer);

        const copyLinkBtn = shareContainer.querySelector('.copy-link-btn');
        copyLinkBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(window.location.href);
                copyLinkBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
                setTimeout(() => {
                    copyLinkBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
                }, 2000);
            } catch (err) {
                console.error('Failed to copy link');
            }
        });
    }

    const images = document.querySelectorAll('.blog-content img, .guide-content img, .project-content img');
    images.forEach(img => {
        if (!img.hasAttribute('loading')) {
            img.setAttribute('loading', 'lazy');
        }
    });
});
