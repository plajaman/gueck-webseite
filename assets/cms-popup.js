(() => {
    'use strict';
    let automaticClaimed = false;

    for (const popup of document.querySelectorAll('[data-cms-popup]')) {
        const dialog = popup.querySelector('dialog');
        if (typeof dialog?.showModal !== 'function') continue;

        const trigger = popup.querySelector('[data-popup-open]');
        const remember = dialog.querySelector('[data-popup-remember]');
        const preference = dialog.dataset.popupPreference;
        const key = preference ? 'goetten.popup.dismissed.' + preference : null;
        function isDismissed() {
            try { return key && localStorage.getItem(key) === '1'; }
            catch { return false; }
        }
        if (remember) {
            remember.checked = Boolean(isDismissed());
            remember.addEventListener('change', () => {
                if (!key) return;
                try {
                    if (remember.checked) localStorage.setItem(key, '1');
                    else localStorage.removeItem(key);
                } catch { /* Browser storage can be disabled. */ }
            });
        }
        let timer;
        const canOpen = () => !dialog.open && getComputedStyle(popup).display !== 'none'
            && !document.querySelector('dialog[open]');

        if (trigger) {
            trigger.hidden = false;
            trigger.addEventListener('click', () => {
                clearTimeout(timer);
                if (canOpen()) {
                    dialog.showModal();
                    automaticClaimed = true;
                }
            });
        }

        dialog.addEventListener('click', event => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right
                || event.clientY < bounds.top || event.clientY > bounds.bottom) {
                dialog.close();
            }
        });

        if (dialog.hasAttribute('data-popup-delay')) {
            timer = setTimeout(() => {
                const active = document.activeElement;
                if (automaticClaimed || isDismissed() || document.hidden || active?.closest('form, [contenteditable="true"]')
                    || !canOpen()) return;
                dialog.showModal();
                automaticClaimed = true;
            }, Number(dialog.dataset.popupDelay) * 1000);
        }
    }
})();
