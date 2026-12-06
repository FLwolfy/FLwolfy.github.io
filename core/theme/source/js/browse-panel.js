(() => {
    const trigger = document.getElementById('browse-toggle');
    const panel = document.getElementById('browse-panel');
    if (!trigger || !panel) return;
    const overlay = panel.parentElement;
    if (document.documentElement.classList.contains('wheel-preview-document')) return;
    const background = [];

    function isolate(branch) {
        for (const child of branch.children) {
            if (child === trigger || child === overlay) continue;
            if (child.contains(trigger) || child.contains(overlay)) isolate(child);
            else if (!child.inert) {
                child.inert = true;
                background.push(child);
            }
        }
    }

    function toggle(open) {
        overlay.toggleAttribute('data-open', open);
        trigger.setAttribute('aria-expanded', String(open));
        panel.inert = !open;
        if (open) {
            panel.setAttribute('data-visited', '');
            isolate(document.body);
            panel.focus({ preventScroll: true });
        } else {
            for (const child of background.splice(0)) child.inert = false;
            trigger.focus({ preventScroll: true });
        }
        panel.dispatchEvent(new Event(open ? 'browse-panel-open' : 'browse-panel-close'));
    }

    trigger.hidden = false;
    trigger.addEventListener('click', () => toggle(!overlay.hasAttribute('data-open')));
    document.addEventListener('click', event => {
        if (overlay.hasAttribute('data-open') && !panel.contains(event.target) && !trigger.contains(event.target)) toggle(false);
    });
    window.addEventListener('keydown', event => {
        if (!overlay.hasAttribute('data-open') || event.defaultPrevented) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            toggle(false);
        } else if (event.key === 'Tab') {
            const visible = [...panel.querySelectorAll('a[href], button, input, select, textarea, iframe, [tabindex]')]
                .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') &&
                    !el.closest('[inert]') && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
            const index = visible.indexOf(document.activeElement);
            if (index < 0 || (event.shiftKey ? index === 0 : index === visible.length - 1)) {
                event.preventDefault();
                (visible[event.shiftKey ? visible.length - 1 : 0] || panel).focus();
            }
        }
    });
})();
