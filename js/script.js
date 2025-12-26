document.addEventListener('DOMContentLoaded', function () {



    const themeToggle = document.querySelector('.theme-toggle');
    const storedTheme = localStorage.getItem('theme');

    if (storedTheme) {
        document.documentElement.setAttribute('data-theme', storedTheme);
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
        });
    }




    const navToggle = document.querySelector('.nav-toggle');
    const siteNav = document.querySelector('.site-nav');

    if (navToggle && siteNav) {
        navToggle.addEventListener('click', function () {
            const isOpen = siteNav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', isOpen);


            const icon = navToggle.querySelector('i');
            if (icon) {
                icon.className = isOpen ? 'fas fa-times' : 'fas fa-bars';
            }
        });


        document.addEventListener('click', function (e) {
            if (!navToggle.contains(e.target) && !siteNav.contains(e.target)) {
                siteNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                const icon = navToggle.querySelector('i');
                if (icon) icon.className = 'fas fa-bars';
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
    scrollBtn.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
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
    const filterableCards = document.querySelectorAll('.card[data-tags]');

    if (tagFilters.length > 0 && filterableCards.length > 0) {
        tagFilters.forEach(filter => {
            filter.addEventListener('click', function () {
                const selectedTag = this.getAttribute('data-tag');


                tagFilters.forEach(f => f.classList.remove('active'));
                this.classList.add('active');


                filterableCards.forEach(card => {
                    if (selectedTag === 'all') {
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


                const visibleCards = document.querySelectorAll('.card:not(.hidden)');
                visibleCards.forEach((card, index) => {
                    card.style.animationDelay = (index * 0.05) + 's';
                    card.style.animation = 'none';
                    card.offsetHeight; // Trigger reflow
                    card.style.animation = '';
                });
            });
        });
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

        // Detect language from code element class
        const codeEl = pre.querySelector('code');
        let language = '';
        if (codeEl && codeEl.className) {
            const match = codeEl.className.match(/language-(\w+)/);
            if (match) {
                language = match[1];
            }
        }
        // Also check highlight div
        const highlightDiv = pre.closest('.highlight');
        if (!language && highlightDiv) {
            const langClass = highlightDiv.className.match(/language-(\w+)/);
            if (langClass) language = langClass[1];
        }

        // Create header with language and copy button
        const header = document.createElement('div');
        header.className = 'code-block-header';

        const langLabel = document.createElement('span');
        langLabel.className = 'code-lang-label';
        langLabel.textContent = language || 'code';
        header.appendChild(langLabel);

        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.innerHTML = '<i class="far fa-copy"></i> Copy';
        copyBtn.type = 'button';
        header.appendChild(copyBtn);

        wrapper.insertBefore(header, pre);

        copyBtn.addEventListener('click', async function () {
            const code = pre.querySelector('code') || pre;
            try {
                await navigator.clipboard.writeText(code.textContent);
                copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
                copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.innerHTML = '<i class="far fa-copy"></i> Copy';
                    copyBtn.classList.remove('copied');
                }, 2000);
            } catch (err) {
                copyBtn.innerHTML = '<i class="fas fa-times"></i> Error';
            }
        });
    });

    // Subtle scroll animations (respects prefers-reduced-motion)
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

        // Add anchor links to headings
        const headings = articleContent.querySelectorAll('h2, h3');
        headings.forEach((heading, index) => {
            if (!heading.id) {
                heading.id = 'section-' + (index + 1);
            }
            const anchor = document.createElement('a');
            anchor.className = 'anchor-link';
            anchor.href = '#' + heading.id;
            anchor.innerHTML = '<i class="fas fa-link" aria-hidden="true"></i>';
            anchor.setAttribute('aria-label', 'Link to this section');
            heading.insertBefore(anchor, heading.firstChild);
        });
    }
});
