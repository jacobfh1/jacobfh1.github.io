const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preferredTheme;

try {
    preferredTheme = localStorage.getItem('theme');
} catch {}

function applyTheme() {
    const theme = preferredTheme || (systemTheme.matches ? 'dark' : 'light');
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#191a19' : '#fafaf8';
    document.querySelector('.toggle')?.setAttribute('aria-pressed', theme === 'dark');
}

applyTheme();
systemTheme.addEventListener('change', applyTheme);

// Motion is opt-in: without this class (no JS, or a very old browser) every
// element is shown as is. The CSS also skips it for reduced-motion visitors.
if ('IntersectionObserver' in window) document.documentElement.classList.add('motion');

document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.topbar');
    const toggle = document.querySelector('.toggle');
    const menu = document.querySelector('.menu');
    const sections = [...document.querySelectorAll('main > section[id], footer')];

    toggle.hidden = false;
    applyTheme();
    toggle.addEventListener('click', () => {
        preferredTheme = document.documentElement.style.colorScheme === 'dark' ? 'light' : 'dark';
        applyTheme();
        try {
            localStorage.setItem('theme', preferredTheme);
        } catch {}
    });

    menu.hidden = false;
    header.classList.add('menu-ready');

    function setMenu(open) {
        header.querySelector('.topbar-inner').classList.toggle('expanded', open);
        menu.setAttribute('aria-expanded', open);
    }

    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
    document.addEventListener('click', event => {
        if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('focusin', event => {
        if (!header.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            menu.focus();
        }
    });
    window.matchMedia('(max-width: 1050px)').addEventListener('change', () => setMenu(false));

    let activeLink;
    function markSection() {
        const boundary = header.offsetHeight + 80;
        const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        const current = sections.findLast(section => section.getBoundingClientRect().top <= boundary);
        let target = current?.id ?? 'about';
        if (atEnd) {
            // A short final section can share the last screen with the contact links.
            const destination = document.querySelector(':target');
            const section = destination?.closest('main > section[id]');
            target = section && destination.getBoundingClientRect().top >= header.offsetHeight - 2
                ? section.id : 'contact';
        }
        const link = header.querySelector(`a[href="#${target}"]`);
        if (link === activeLink) return;
        activeLink?.removeAttribute('aria-current');
        link?.setAttribute('aria-current', 'location');
        activeLink = link;
    }

    markSection();
    window.addEventListener('hashchange', markSection);
    window.addEventListener('scroll', markSection, { passive: true });
    window.addEventListener('resize', markSection);
});

// The static page shows all three explanations until the diagram is ready.
document.addEventListener('DOMContentLoaded', () => {
    const figure = document.querySelector('.focus-areas');
    const buttons = [...figure.querySelectorAll('.discipline')];
    function choose(active) {
        if (active.getAttribute('aria-pressed') === 'true') return;
        buttons.forEach(button => {
            const selected = button === active;
            const detail = document.getElementById(button.getAttribute('aria-controls'));
            button.setAttribute('aria-pressed', String(selected));
            detail.classList.toggle('selected', selected);
        });
    }

    buttons.forEach((button, index) => {
        button.disabled = false;
        button.addEventListener('click', () => choose(button));
        button.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') choose(button);
        });
        button.addEventListener('focus', () => choose(button));
        button.addEventListener('keydown', event => {
            const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            buttons[(index + direction + buttons.length) % buttons.length].focus();
        });
    });
    choose(buttons[0]);
    figure.classList.add('interactive');
    figure.querySelector('.venn-hint').hidden = false;
});

// Reveal sections, cards and list items as they scroll into view.
document.addEventListener('DOMContentLoaded', () => {
    if (!document.documentElement.classList.contains('motion')) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    function countUp(card) {
        if (calm.matches) return;
        card.querySelectorAll('.traits b, .disc-legend b').forEach(el => {
            const target = parseInt(el.textContent, 10);
            const start = performance.now();
            const step = now => {
                const t = Math.min((now - start) / 1200, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + '%';
                if (t < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            if (entry.target.classList.contains('card')) countUp(entry.target);
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

    const groups = [
        document.querySelectorAll('.block > :not(.profiles)'),
        document.querySelectorAll('.card'),
        document.querySelectorAll('.list li'),
        document.querySelectorAll('.event-photo'),
    ];
    groups.forEach(group => group.forEach(el => {
        const siblings = [...el.parentElement.children];
        el.style.setProperty('--i', Math.min(siblings.indexOf(el), 3));
        el.classList.add('reveal');
        observer.observe(el);
    }));
});
