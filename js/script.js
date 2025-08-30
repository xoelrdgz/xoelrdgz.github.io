document.addEventListener('DOMContentLoaded', function() {
    // Navigation functionality
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.section');
    const welcomeMessage = document.querySelector('.welcome-message');

    // Function to show a section and hide others
    function showSection(targetId) {
        // Hide welcome message if a section is shown
        if (welcomeMessage) {
            welcomeMessage.style.display = 'none';
        }

        // Hide all sections
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.classList.add('active');
            targetSection.scrollIntoView({ behavior: 'smooth' });
        }
    }

    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            showSection(targetId);

            // Update active nav item
            navItems.forEach(navItem => {
                navItem.classList.remove('active');
            });
            this.classList.add('active');
        });
    });

    // Initially, no section is active, so the welcome message is shown
    // If you want to default to the 'about' section, you can call showSection('about') here
    // and set the first nav item as active.
    if (navItems.length > 0) {
        // For example, to default to 'about':
        // navItems[0].classList.add('active');
        // showSection('about');
    }
});