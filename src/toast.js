const TOAST_ICONS = {
  success: `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  error: `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  warning: `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  info: `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
};

export function createToastManager(containerEl) {
  const activeTimers = new Map();

  function dismissToast(toastEl) {
    if (!toastEl || toastEl.dataset.closing === 'true') return;
    toastEl.dataset.closing = 'true';

    const timer = activeTimers.get(toastEl);
    if (timer) {
      window.clearTimeout(timer.id);
      activeTimers.delete(toastEl);
    }

    toastEl.classList.add('is-exiting');
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-reduced-motion') === 'true';

    if (reduced) {
      toastEl.remove();
      return;
    }

    const onEnd = () => {
      toastEl.remove();
    };
    toastEl.addEventListener('animationend', onEnd, { once: true });
    // Safety fallback if animationend doesn't fire
    window.setTimeout(() => {
      if (toastEl.isConnected) toastEl.remove();
    }, 260);
  }

  function showToast({
    type = 'info',
    title,
    message = '',
    duration = 4500,
    actionLabel = '',
    onAction = null,
  }) {
    // Limit visible stack to 4 notifications
    while (containerEl.children.length >= 4) {
      dismissToast(containerEl.firstElementChild);
    }

    const toastEl = document.createElement('div');
    toastEl.className = `toast toast--${type}`;
    toastEl.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const iconMarkup = TOAST_ICONS[type] || TOAST_ICONS.info;
    toastEl.innerHTML = `${iconMarkup}`;

    const bodyEl = document.createElement('div');
    bodyEl.className = 'toast-body';

    const titleEl = document.createElement('strong');
    titleEl.className = 'toast-title';
    titleEl.textContent = title;
    bodyEl.appendChild(titleEl);

    if (message) {
      const msgEl = document.createElement('p');
      msgEl.className = 'toast-message';
      msgEl.textContent = message;
      bodyEl.appendChild(msgEl);
    }

    const controlsEl = document.createElement('div');
    controlsEl.className = 'toast-controls';

    if (actionLabel && typeof onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-action-btn';
      actionBtn.textContent = actionLabel;
      actionBtn.addEventListener('click', () => {
        onAction();
        dismissToast(toastEl);
      });
      controlsEl.appendChild(actionBtn);
    }

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'toast-dismiss-btn';
    dismissBtn.setAttribute('aria-label', 'Dismiss notification');
    dismissBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
    dismissBtn.addEventListener('click', () => dismissToast(toastEl));
    controlsEl.appendChild(dismissBtn);

    const progressEl = document.createElement('div');
    progressEl.className = 'toast-progress';
    progressEl.setAttribute('aria-hidden', 'true');
    progressEl.style.animationDuration = `${duration}ms`;

    toastEl.appendChild(bodyEl);
    toastEl.appendChild(controlsEl);
    toastEl.appendChild(progressEl);

    let remaining = duration;
    let startedAt = Date.now();

    function scheduleAutoDismiss() {
      startedAt = Date.now();
      const id = window.setTimeout(() => dismissToast(toastEl), remaining);
      activeTimers.set(toastEl, { id });
    }

    function pauseAutoDismiss() {
      const entry = activeTimers.get(toastEl);
      if (entry) {
        window.clearTimeout(entry.id);
        activeTimers.delete(toastEl);
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
      }
    }

    toastEl.addEventListener('mouseenter', pauseAutoDismiss);
    toastEl.addEventListener('mouseleave', scheduleAutoDismiss);
    toastEl.addEventListener('focusin', pauseAutoDismiss);
    toastEl.addEventListener('focusout', scheduleAutoDismiss);

    containerEl.appendChild(toastEl);
    scheduleAutoDismiss();
    return toastEl;
  }

  // Allow dismissing latest toast with Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && containerEl.lastElementChild) {
      dismissToast(containerEl.lastElementChild);
    }
  });

  return { showToast, dismissToast };
}
