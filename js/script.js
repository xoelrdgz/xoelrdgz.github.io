document.addEventListener('DOMContentLoaded', function () {
    const root = document.documentElement;
    const themeToggle = document.querySelector('.theme-toggle');
    const navToggle = document.querySelector('.nav-toggle');
    const siteNav = document.querySelector('.site-nav');

    function updateFavicon(theme) {
        const favicon = document.querySelector('link[rel="icon"]');
        if (!favicon) return;

        const faviconPath = theme === 'light'
            ? '/assets/favicon-dark.svg'
            : '/assets/favicon-light.svg';

        favicon.href = faviconPath;
    }

    const storedTheme = localStorage.getItem('theme') || 'dark';
    root.setAttribute('data-theme', storedTheme);
    updateFavicon(storedTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            const currentTheme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            root.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateFavicon(newTheme);
        });
    }

    if (navToggle && siteNav) {
        navToggle.addEventListener('click', function () {
            const isOpen = siteNav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
        });

        document.addEventListener('click', function (event) {
            if (!navToggle.contains(event.target) && !siteNav.contains(event.target)) {
                siteNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (event) {
            const targetId = this.getAttribute('href').slice(1);
            const targetElement = document.getElementById(targetId);

            if (!targetElement) return;

            event.preventDefault();

            const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
            const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight - 24;

            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });

            if (siteNav) {
                siteNav.classList.remove('open');
            }

            if (navToggle) {
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    });

    const scrollBtn = document.createElement('button');
    scrollBtn.className = 'scroll-top';
    scrollBtn.type = 'button';
    scrollBtn.setAttribute('aria-label', 'Scroll to top');
    scrollBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(scrollBtn);

    function toggleScrollButton() {
        scrollBtn.classList.toggle('visible', window.scrollY > 520);
    }

    scrollBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', toggleScrollButton, { passive: true });
    toggleScrollButton();

    const tagFilters = document.querySelectorAll('.tag-filter');
    const filterableCards = document.querySelectorAll('.listing-card[data-tags]');

    if (tagFilters.length > 0 && filterableCards.length > 0) {
        function applyFilter(selectedTag) {
            const normalizedTag = !selectedTag || selectedTag === 'all' ? 'all' : selectedTag;

            tagFilters.forEach(filter => {
                const filterTag = filter.getAttribute('data-tag');
                filter.classList.toggle('active', filterTag === normalizedTag || (normalizedTag === 'all' && filterTag === 'all'));
            });

            filterableCards.forEach(card => {
                if (normalizedTag === 'all') {
                    card.classList.remove('hidden');
                    return;
                }

                const cardTags = card.getAttribute('data-tags').split(',');
                card.classList.toggle('hidden', !cardTags.includes(normalizedTag));
            });
        }

        tagFilters.forEach(filter => {
            filter.addEventListener('click', function () {
                const selectedTag = this.getAttribute('data-tag');
                window.location.hash = selectedTag === 'all' ? '' : selectedTag;
                applyFilter(selectedTag);
            });
        });

        document.querySelectorAll('[data-filter-tag]').forEach(tag => {
            tag.addEventListener('click', function (event) {
                event.preventDefault();
                const selectedTag = this.getAttribute('data-filter-tag');
                window.location.hash = selectedTag;
                applyFilter(selectedTag);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });

        function applyHashFilter() {
            const hash = window.location.hash.slice(1);
            applyFilter(hash || 'all');
        }

        window.addEventListener('hashchange', applyHashFilter);
        applyHashFilter();
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const animatedElements = document.querySelectorAll('.editorial-card, .research-card, .credential-card, .listing-card, .journal-entry, .contact-button');

        animatedElements.forEach(element => element.classList.add('animate-on-scroll'));

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animated');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        animatedElements.forEach(element => observer.observe(element));
    }

    if ('loading' in HTMLImageElement.prototype) {
        document.querySelectorAll('img[loading="lazy"]').forEach(img => {
            if (img.dataset.src) {
                img.src = img.dataset.src;
            }
        });
    }

    const contentArea = document.querySelector('.article-content');

    if (contentArea) {
        const progressBar = document.createElement('div');
        progressBar.className = 'reading-progress';
        document.body.appendChild(progressBar);

        function updateProgress() {
            const scrollTop = window.scrollY;
            const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
            progressBar.style.width = Math.min(progress, 100) + '%';
        }

        window.addEventListener('scroll', updateProgress, { passive: true });
        updateProgress();

        const codeBlocks = contentArea.querySelectorAll('pre');

        codeBlocks.forEach(pre => {
            if (pre.parentElement && pre.parentElement.classList.contains('code-block-wrapper')) {
                return;
            }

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
            if (!language && highlightDiv && highlightDiv.className) {
                const langClass = highlightDiv.className.match(/language-(\w+)|highlight-(\w+)/);
                if (langClass) {
                    language = langClass[1] || langClass[2];
                }
            }

            const terminalLangs = ['console', 'terminal', 'shell', 'sh', 'text', 'plaintext', 'bash', ''];
            const lowerLanguage = language.toLowerCase();
            const displayLanguage = lowerLanguage || 'terminal';

            if (terminalLangs.includes(lowerLanguage) || !language) {
                wrapper.classList.add('terminal-block');
            }

            const header = document.createElement('div');
            header.className = 'code-block-header';

            const langLabel = document.createElement('span');
            langLabel.className = 'code-lang-label';
            langLabel.textContent = displayLanguage;

            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-btn';
            copyBtn.type = 'button';
            copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy';

            copyBtn.addEventListener('click', async function () {
                try {
                    await navigator.clipboard.writeText((codeEl || pre).textContent);
                    copyBtn.classList.add('copied');
                    copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Copied';
                    window.setTimeout(() => {
                        copyBtn.classList.remove('copied');
                        copyBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy';
                    }, 1800);
                } catch (error) {
                    copyBtn.innerHTML = 'Error';
                }
            });

            header.appendChild(langLabel);
            header.appendChild(copyBtn);
            wrapper.insertBefore(header, pre);
        });

        const toc = document.querySelector('.toc');

        if (toc) {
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

                    const item = document.createElement('li');
                    const link = document.createElement('a');
                    link.href = '#' + heading.id;
                    link.className = 'toc-link';

                    if (heading.tagName === 'H2') {
                        h2Count += 1;
                        h3Count = 0;
                        item.className = 'toc-item';
                        link.innerHTML = '<span class="toc-number">' + h2Count + '.</span>' + heading.textContent;
                    } else {
                        h3Count += 1;
                        item.className = 'toc-item toc-h3';
                        link.innerHTML = '<span class="toc-number">' + h2Count + '.' + h3Count + '</span>' + heading.textContent;
                    }

                    item.appendChild(link);
                    tocList.appendChild(item);
                });

                toc.appendChild(tocList);
            } else {
                const tocCard = toc.closest('.article-sidebar-card');
                if (tocCard) {
                    tocCard.style.display = 'none';
                }
            }
        }

        const pageTitle = document.querySelector('.page-header h1');
        const pageHeader = document.querySelector('.page-header');

        if (pageTitle && pageHeader) {
            const shareContainer = document.createElement('div');
            shareContainer.className = 'share-buttons';

            const pageUrl = encodeURIComponent(window.location.href);
            const title = encodeURIComponent(pageTitle.textContent);

            shareContainer.innerHTML = `
                <span class="share-label">Share</span>
                <a href="https://twitter.com/intent/tweet?url=${pageUrl}&text=${title}" target="_blank" rel="noopener noreferrer" class="share-btn" aria-label="Share on X">
                    <svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}" target="_blank" rel="noopener noreferrer" class="share-btn" aria-label="Share on LinkedIn">
                    <svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                </a>
                <button class="share-btn copy-link-btn" type="button" aria-label="Copy link">
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                </button>
            `;

            pageHeader.appendChild(shareContainer);

            const copyLinkBtn = shareContainer.querySelector('.copy-link-btn');
            copyLinkBtn.addEventListener('click', async function () {
                try {
                    await navigator.clipboard.writeText(window.location.href);
                    copyLinkBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
                    window.setTimeout(() => {
                        copyLinkBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
                    }, 1500);
                } catch (error) {
                    copyLinkBtn.textContent = 'X';
                }
            });
        }

        contentArea.querySelectorAll('img').forEach(img => {
            if (!img.hasAttribute('loading')) {
                img.setAttribute('loading', 'lazy');
            }
        });
    }

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(function () {
            return null;
        });
    }
});
