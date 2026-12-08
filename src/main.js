import {
  formatCurrentDate,
  generateShortCommit,
  loadReleases,
  resetReleases,
  saveReleases,
} from './data.js';
import { createToastManager } from './toast.js';
import { FIELD_ORDER, validateField, validateReleaseForm } from './validation.js';

const CATEGORY_ICONS = {
  Feature: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  Improvement: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
  Fix: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  Breaking: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
};

const VALID_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const INVALID_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;

const state = {
  releases: loadReleases(),
  categoryFilter: 'all',
  channelFilter: 'all',
  searchQuery: '',
  isLoading: false,
  isSubmitting: false,
  newlyAddedId: null,
  touched: new Set(),
};

// DOM References
const elements = {
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  openSidebarBtn: document.getElementById('open-sidebar-btn'),
  closeSidebarBtn: document.getElementById('close-sidebar-btn'),
  navButtons: Array.from(document.querySelectorAll('.nav-item[data-view]')),
  filterTabs: Array.from(document.querySelectorAll('.filter-tab[data-filter]')),
  channelFilter: document.getElementById('channel-filter'),
  searchInput: document.getElementById('search-input'),
  breadcrumbCurrent: document.getElementById('breadcrumb-current'),
  simulateLoadingBtn: document.getElementById('simulate-loading-btn'),
  focusComposerBtn: document.getElementById('focus-composer-btn'),
  clearFiltersBtn: document.getElementById('clear-filters-btn'),
  resetDemoBtn: document.getElementById('reset-demo-btn'),
  reducedMotionToggle: document.getElementById('reduced-motion-toggle'),

  // Metrics & Counts
  kpiTotal: document.getElementById('kpi-total'),
  kpiProduction: document.getElementById('kpi-production'),
  kpiUpvotes: document.getElementById('kpi-upvotes'),
  kpiLatest: document.getElementById('kpi-latest'),
  navCountAll: document.getElementById('nav-count-all'),
  navCountFeature: document.getElementById('nav-count-feature'),
  navCountImprovement: document.getElementById('nav-count-improvement'),
  navCountFix: document.getElementById('nav-count-fix'),
  navCountBreaking: document.getElementById('nav-count-breaking'),
  channelCountProd: document.getElementById('channel-count-prod'),
  channelCountStaging: document.getElementById('channel-count-staging'),
  channelCountBeta: document.getElementById('channel-count-beta'),

  // Feed Containers
  feedSkeleton: document.getElementById('feed-skeleton'),
  feedStatus: document.getElementById('feed-status'),
  releaseList: document.getElementById('release-list'),
  emptyState: document.getElementById('empty-state'),

  // Composer Form
  form: document.getElementById('release-form'),
  formAlert: document.getElementById('form-alert'),
  formAlertText: document.getElementById('form-alert-text'),
  submitBtn: document.getElementById('submit-btn'),
  submitBtnLabel: document.querySelector('#submit-btn .btn-label'),
  resetFormBtn: document.getElementById('reset-form-btn'),
  countTitle: document.getElementById('count-title'),
  countSummary: document.getElementById('count-summary'),

  fields: {
    title: document.getElementById('input-title'),
    version: document.getElementById('input-version'),
    channel: document.getElementById('input-channel'),
    category: document.getElementById('input-category'),
    author: document.getElementById('input-author'),
    summary: document.getElementById('input-summary'),
  },
  errors: {
    title: document.getElementById('error-title'),
    version: document.getElementById('error-version'),
    channel: document.getElementById('error-channel'),
    category: document.getElementById('error-category'),
    author: document.getElementById('error-author'),
    summary: document.getElementById('error-summary'),
  },
};

const toast = createToastManager(document.getElementById('toast-region'));

// ==========================================================================
// Metrics, Filtering & Feed Rendering
// ==========================================================================

function getFilteredReleases() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.releases.filter((item) => {
    const matchesCategory =
      state.categoryFilter === 'all' || item.category === state.categoryFilter;
    const matchesChannel =
      state.channelFilter === 'all' || item.channel === state.channelFilter;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.version.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q);
    return matchesCategory && matchesChannel && matchesSearch;
  });
}

function updateMetrics() {
  const all = state.releases;
  const prodCount = all.filter((r) => r.channel === 'Production').length;
  const stagingCount = all.filter((r) => r.channel === 'Staging').length;
  const betaCount = all.filter((r) => r.channel === 'Beta').length;
  const totalUpvotes = all.reduce((sum, r) => sum + (r.upvotes || 0), 0);

  elements.kpiTotal.textContent = String(all.length);
  elements.kpiProduction.textContent = String(prodCount);
  elements.kpiUpvotes.textContent = String(totalUpvotes);
  elements.kpiLatest.textContent = all.length > 0 ? all[0].version : '—';

  elements.navCountAll.textContent = String(all.length);
  elements.navCountFeature.textContent = String(
    all.filter((r) => r.category === 'Feature').length
  );
  elements.navCountImprovement.textContent = String(
    all.filter((r) => r.category === 'Improvement').length
  );
  elements.navCountFix.textContent = String(all.filter((r) => r.category === 'Fix').length);
  elements.navCountBreaking.textContent = String(
    all.filter((r) => r.category === 'Breaking').length
  );

  elements.channelCountProd.textContent = String(prodCount);
  elements.channelCountStaging.textContent = String(stagingCount);
  elements.channelCountBeta.textContent = String(betaCount);
}

function createReleaseCard(release) {
  const article = document.createElement('article');
  article.className = 'release-card';
  article.dataset.id = release.id;

  if (state.newlyAddedId === release.id) {
    article.classList.add('is-entering');
  }

  // Meta row
  const metaRow = document.createElement('div');
  metaRow.className = 'card-meta-row';

  const metaText = document.createElement('div');
  metaText.className = 'card-meta-text';

  const versionEl = document.createElement('span');
  versionEl.className = 'card-version tabular-nums';
  versionEl.textContent = release.version;

  const sep1 = document.createElement('span');
  sep1.setAttribute('aria-hidden', 'true');
  sep1.textContent = '·';

  const channelEl = document.createElement('span');
  channelEl.textContent = release.channel;

  const sep2 = document.createElement('span');
  sep2.setAttribute('aria-hidden', 'true');
  sep2.textContent = '·';

  const dateEl = document.createElement('time');
  dateEl.textContent = release.date;

  const sep3 = document.createElement('span');
  sep3.setAttribute('aria-hidden', 'true');
  sep3.textContent = '·';

  const authorEl = document.createElement('span');
  authorEl.textContent = release.author;

  metaText.append(versionEl, sep1, channelEl, sep2, dateEl, sep3, authorEl);

  const statusEl = document.createElement('span');
  statusEl.className = `card-status card-status--${release.category.toLowerCase()}`;
  statusEl.innerHTML = CATEGORY_ICONS[release.category] || '';
  const statusLabel = document.createElement('span');
  statusLabel.textContent = release.category;
  statusEl.appendChild(statusLabel);

  metaRow.append(metaText, statusEl);

  // Title & Summary
  const titleEl = document.createElement('h3');
  titleEl.className = 'card-title';
  titleEl.textContent = release.title;

  const summaryEl = document.createElement('p');
  summaryEl.className = 'card-summary';
  summaryEl.textContent = release.summary;

  // Collapsible Technical Details
  const detailsId = `details-${release.id}`;
  const detailsEl = document.createElement('div');
  detailsEl.className = 'card-details';
  detailsEl.id = detailsId;
  detailsEl.hidden = true;

  const row1 = document.createElement('div');
  row1.className = 'detail-kv';
  row1.innerHTML = `<span class="detail-label">Commit Hash</span>`;
  const commitVal = document.createElement('code');
  commitVal.className = 'mono';
  commitVal.textContent = release.commit;
  row1.appendChild(commitVal);

  const row2 = document.createElement('div');
  row2.className = 'detail-kv';
  row2.innerHTML = `<span class="detail-label">Rollout Coverage</span>`;
  const rolloutVal = document.createElement('span');
  rolloutVal.textContent = release.rollout;
  row2.appendChild(rolloutVal);

  detailsEl.append(row1, row2);

  // Card Actions
  const actionsRow = document.createElement('div');
  actionsRow.className = 'card-actions';

  const leftGroup = document.createElement('div');
  leftGroup.className = 'card-action-group';

  const upvoteBtn = document.createElement('button');
  upvoteBtn.type = 'button';
  upvoteBtn.className = `card-action-btn${release.upvoted ? ' is-upvoted' : ''}`;
  upvoteBtn.setAttribute('aria-pressed', String(Boolean(release.upvoted)));
  upvoteBtn.setAttribute(
    'aria-label',
    `Acknowledge ${release.version}, current count ${release.upvotes}`
  );
  upvoteBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg><span>Acknowledge</span><span class="upvote-count tabular-nums">${release.upvotes}</span>`;
  upvoteBtn.addEventListener('click', () => handleToggleUpvote(release.id, upvoteBtn));

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'card-action-btn';
  expandBtn.setAttribute('aria-expanded', 'false');
  expandBtn.setAttribute('aria-controls', detailsId);
  expandBtn.innerHTML = `<span>Details</span><svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  expandBtn.addEventListener('click', () => {
    const isExpanded = expandBtn.getAttribute('aria-expanded') === 'true';
    expandBtn.setAttribute('aria-expanded', String(!isExpanded));
    detailsEl.hidden = isExpanded;
  });

  leftGroup.append(upvoteBtn, expandBtn);

  const rightGroup = document.createElement('div');
  rightGroup.className = 'card-action-group';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'card-action-btn';
  copyBtn.setAttribute('aria-label', `Copy summary for ${release.version}`);
  copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>Copy</span>`;
  copyBtn.addEventListener('click', () => handleCopyRelease(release));

  const archiveBtn = document.createElement('button');
  archiveBtn.type = 'button';
  archiveBtn.className = 'card-action-btn card-action-btn--danger';
  archiveBtn.setAttribute('aria-label', `Archive ${release.version}`);
  archiveBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg><span>Archive</span>`;
  archiveBtn.addEventListener('click', () => handleArchiveRelease(release.id, article));

  rightGroup.append(copyBtn, archiveBtn);
  actionsRow.append(leftGroup, rightGroup);

  article.append(metaRow, titleEl, summaryEl, detailsEl, actionsRow);
  return article;
}

function renderFeed() {
  updateMetrics();

  if (state.isLoading) {
    elements.feedSkeleton.hidden = false;
    elements.releaseList.hidden = true;
    elements.emptyState.hidden = true;
    elements.feedStatus.textContent = 'Loading release notes...';
    return;
  }

  elements.feedSkeleton.hidden = true;
  const filtered = getFilteredReleases();

  if (filtered.length === 0) {
    elements.releaseList.innerHTML = '';
    elements.releaseList.hidden = true;
    elements.emptyState.hidden = false;
    elements.feedStatus.textContent = 'No matching release notes found.';
    return;
  }

  elements.emptyState.hidden = true;
  elements.releaseList.hidden = false;
  elements.releaseList.innerHTML = '';

  const fragment = document.createDocumentFragment();
  for (const release of filtered) {
    fragment.appendChild(createReleaseCard(release));
  }
  elements.releaseList.appendChild(fragment);
  elements.feedStatus.textContent = `Showing ${filtered.length} release ${
    filtered.length === 1 ? 'note' : 'notes'
  }.`;

  if (state.newlyAddedId) {
    state.newlyAddedId = null;
  }
}

// ==========================================================================
// Card & Toolbar Interactions
// ==========================================================================

function handleToggleUpvote(id, btnEl) {
  const target = state.releases.find((r) => r.id === id);
  if (!target) return;

  target.upvoted = !target.upvoted;
  target.upvotes = Math.max(0, (target.upvotes || 0) + (target.upvoted ? 1 : -1));
  saveReleases(state.releases);
  updateMetrics();

  btnEl.classList.toggle('is-upvoted', target.upvoted);
  btnEl.setAttribute('aria-pressed', String(target.upvoted));
  btnEl.setAttribute(
    'aria-label',
    `Acknowledge ${target.version}, current count ${target.upvotes}`
  );
  const countSpan = btnEl.querySelector('.upvote-count');
  if (countSpan) {
    countSpan.textContent = String(target.upvotes);
  }
  btnEl.classList.remove('is-bumped');
  void btnEl.offsetWidth;
  btnEl.classList.add('is-bumped');
}

async function handleCopyRelease(release) {
  const text = `${release.version} (${release.channel}) — ${release.title}\n${release.summary}`;
  try {
    await navigator.clipboard.writeText(text);
    toast.showToast({
      type: 'info',
      title: 'Release note copied',
      message: `${release.version} summary copied to your clipboard.`,
    });
  } catch {
    toast.showToast({
      type: 'warning',
      title: 'Clipboard unavailable',
      message: 'Copy permission was blocked by the browser.',
    });
  }
}

function handleArchiveRelease(id, cardEl) {
  const index = state.releases.findIndex((r) => r.id === id);
  if (index === -1) return;

  const [removed] = state.releases.splice(index, 1);
  saveReleases(state.releases);

  const reduced =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.getAttribute('data-reduced-motion') === 'true';

  const finalizeRender = () => {
    renderFeed();
    toast.showToast({
      type: 'info',
      title: `Archived ${removed.version}`,
      message: 'The release entry has been removed from the feed.',
      actionLabel: 'Undo',
      onAction: () => {
        state.releases.splice(Math.min(index, state.releases.length), 0, removed);
        state.newlyAddedId = removed.id;
        saveReleases(state.releases);
        renderFeed();
        toast.showToast({
          type: 'success',
          title: `Restored ${removed.version}`,
          message: 'Release note returned to the active feed.',
        });
      },
    });
  };

  if (reduced || !cardEl) {
    finalizeRender();
    return;
  }

  cardEl.classList.add('is-removing');
  cardEl.addEventListener('animationend', finalizeRender, { once: true });
  window.setTimeout(() => {
    if (cardEl.isConnected) finalizeRender();
  }, 240);
}

function setCategoryFilter(filterValue) {
  state.categoryFilter = filterValue;

  elements.filterTabs.forEach((tab) => {
    const active = tab.dataset.filter === filterValue;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  elements.navButtons.forEach((btn) => {
    const active = btn.dataset.view === filterValue;
    btn.classList.toggle('is-active', active);
  });

  const labelMap = {
    all: 'All Releases',
    Feature: 'Feature Drops',
    Improvement: 'Improvements',
    Fix: 'Bug & Hotfix Log',
    Breaking: 'Breaking Changes',
  };
  elements.breadcrumbCurrent.textContent = labelMap[filterValue] || 'All Releases';
  renderFeed();
}

function triggerSkeletonReload() {
  if (state.isLoading) return;
  state.isLoading = true;
  elements.simulateLoadingBtn.disabled = true;
  renderFeed();

  window.setTimeout(() => {
    state.isLoading = false;
    elements.simulateLoadingBtn.disabled = false;
    renderFeed();
    toast.showToast({
      type: 'success',
      title: 'Feed refreshed',
      message: `Synchronized ${state.releases.length} release entries.`,
    });
  }, 850);
}

// ==========================================================================
// Validation & Composer Submission
// ==========================================================================

function getFormValues() {
  return {
    title: elements.fields.title.value,
    version: elements.fields.version.value,
    channel: elements.fields.channel.value,
    category: elements.fields.category.value,
    author: elements.fields.author.value,
    summary: elements.fields.summary.value,
  };
}

function updateCharacterCounters() {
  const titleLen = elements.fields.title.value.trim().length;
  elements.countTitle.textContent = `${titleLen} / 80`;
  elements.countTitle.classList.toggle('is-over', titleLen > 80);

  const summaryLen = elements.fields.summary.value.trim().length;
  elements.countSummary.textContent = `${summaryLen} / 320`;
  elements.countSummary.classList.toggle('is-over', summaryLen > 320);
}

function setFieldUIState(fieldName, errorMessage, { shake = false } = {}) {
  const inputEl = elements.fields[fieldName];
  const errorEl = elements.errors[fieldName];
  if (!inputEl || !errorEl) return;

  const iconWrap = inputEl.parentElement?.querySelector('.input-status-icon');
  const isTouched = state.touched.has(fieldName);

  if (errorMessage) {
    inputEl.classList.add('is-invalid');
    inputEl.classList.remove('is-valid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = errorMessage;
    errorEl.hidden = false;

    if (iconWrap) {
      iconWrap.innerHTML = INVALID_ICON;
    }

    if (shake) {
      inputEl.classList.remove('is-shaking');
      void inputEl.offsetWidth;
      inputEl.classList.add('is-shaking');
    }
  } else {
    inputEl.classList.remove('is-invalid', 'is-shaking');
    inputEl.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.hidden = true;

    if (isTouched && inputEl.value.trim().length > 0) {
      inputEl.classList.add('is-valid');
      if (iconWrap) {
        iconWrap.innerHTML = VALID_ICON;
      }
    } else {
      inputEl.classList.remove('is-valid');
      if (iconWrap) {
        iconWrap.innerHTML = '';
      }
    }
  }
}

function validateSingleField(fieldName, options = {}) {
  const error = validateField(fieldName, elements.fields[fieldName].value, {
    existingVersions: state.releases.map((r) => r.version),
  });
  setFieldUIState(fieldName, error, options);
  return error;
}

function hideFormAlert() {
  elements.formAlert.hidden = true;
  elements.formAlertText.textContent = '';
}

function resetComposerForm() {
  elements.form.reset();
  state.touched.clear();
  hideFormAlert();
  for (const field of FIELD_ORDER) {
    setFieldUIState(field, '');
  }
  updateCharacterCounters();
}

function setSubmitLoading(loading) {
  state.isSubmitting = loading;
  elements.submitBtn.disabled = loading;
  elements.submitBtn.classList.toggle('is-loading', loading);
  elements.submitBtn.setAttribute('aria-busy', String(loading));
  elements.submitBtnLabel.textContent = loading
    ? 'Publishing...'
    : 'Publish Release Note';
}

function handleFormSubmit(event) {
  event.preventDefault();
  if (state.isSubmitting) return;

  for (const field of FIELD_ORDER) {
    state.touched.add(field);
  }

  const values = getFormValues();
  const result = validateReleaseForm(values, {
    existingVersions: state.releases.map((r) => r.version),
  });

  if (!result.isValid) {
    const errorCount = Object.keys(result.errors).length;

    for (const field of FIELD_ORDER) {
      const msg = result.errors[field] || '';
      setFieldUIState(field, msg, { shake: Boolean(msg) });
    }

    elements.formAlertText.textContent = `Please fix ${errorCount} validation ${
      errorCount === 1 ? 'issue' : 'issues'
    } highlighted below before publishing.`;
    elements.formAlert.hidden = false;

    if (result.firstInvalidField && elements.fields[result.firstInvalidField]) {
      elements.fields[result.firstInvalidField].focus();
    }

    toast.showToast({
      type: 'error',
      title: 'Validation check failed',
      message: `Review ${errorCount} highlighted ${
        errorCount === 1 ? 'field' : 'fields'
      } in the release composer.`,
    });
    return;
  }

  hideFormAlert();
  setSubmitLoading(true);

  // Simulated async publish latency to demonstrate button loading state
  window.setTimeout(() => {
    const newRelease = {
      id: `rel-${Date.now()}`,
      version: values.version.trim(),
      title: values.title.trim(),
      category: values.category,
      channel: values.channel,
      author: values.author.trim(),
      date: formatCurrentDate(),
      commit: generateShortCommit(),
      rollout:
        values.channel === 'Production'
          ? '100% of regions'
          : `${values.channel} cluster`,
      summary: values.summary.trim(),
      upvotes: 1,
      upvoted: true,
    };

    state.releases.unshift(newRelease);
    state.newlyAddedId = newRelease.id;
    saveReleases(state.releases);

    // Ensure newly published item is visible in feed
    if (
      (state.categoryFilter !== 'all' && state.categoryFilter !== newRelease.category) ||
      (state.channelFilter !== 'all' && state.channelFilter !== newRelease.channel)
    ) {
      state.categoryFilter = 'all';
      state.channelFilter = 'all';
      elements.channelFilter.value = 'all';
      setCategoryFilter('all');
    } else {
      renderFeed();
    }

    setSubmitLoading(false);
    resetComposerForm();

    toast.showToast({
      type: 'success',
      title: `Published ${newRelease.version}`,
      message: `${newRelease.title} is now live in ${newRelease.channel}.`,
    });
  }, 900);
}

// ==========================================================================
// Sidebar Drawer & Accessibility Controls
// ==========================================================================

function toggleMobileSidebar(open) {
  elements.sidebar.classList.toggle('is-open', open);
  elements.sidebarBackdrop.hidden = !open;
  elements.openSidebarBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    elements.closeSidebarBtn.focus();
  }
}

function initEventListeners() {
  // Navigation & Filters
  elements.navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setCategoryFilter(btn.dataset.view || 'all');
      if (window.innerWidth <= 860) {
        toggleMobileSidebar(false);
      }
    });
  });

  elements.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setCategoryFilter(tab.dataset.filter || 'all');
    });
  });

  elements.channelFilter.addEventListener('change', (e) => {
    state.channelFilter = e.target.value;
    renderFeed();
  });

  elements.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderFeed();
  });

  // Keyboard "/" shortcut to focus search
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === '/' && !isTyping) {
      e.preventDefault();
      elements.searchInput.focus();
    }
  });

  elements.clearFiltersBtn.addEventListener('click', () => {
    state.searchQuery = '';
    state.channelFilter = 'all';
    elements.searchInput.value = '';
    elements.channelFilter.value = 'all';
    setCategoryFilter('all');
  });

  elements.simulateLoadingBtn.addEventListener('click', triggerSkeletonReload);

  elements.focusComposerBtn.addEventListener('click', () => {
    elements.fields.title.focus();
    elements.fields.title.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  elements.resetDemoBtn.addEventListener('click', () => {
    state.releases = resetReleases();
    state.searchQuery = '';
    state.channelFilter = 'all';
    elements.searchInput.value = '';
    elements.channelFilter.value = 'all';
    setCategoryFilter('all');
    toast.showToast({
      type: 'info',
      title: 'Sample data restored',
      message: 'Loaded default release notes into the feed.',
    });
  });

  // Reduced Motion Preview Toggle
  elements.reducedMotionToggle.addEventListener('click', () => {
    const current =
      elements.reducedMotionToggle.getAttribute('aria-checked') === 'true';
    const next = !current;
    elements.reducedMotionToggle.setAttribute('aria-checked', String(next));
    document.documentElement.setAttribute('data-reduced-motion', String(next));
    toast.showToast({
      type: 'info',
      title: next ? 'Reduced motion enabled' : 'Standard motion restored',
      message: next
        ? 'Animations and transform micro-effects are now suppressed.'
        : 'Smooth CSS micro-interactions are active.',
    });
  });

  // Mobile Drawer
  elements.openSidebarBtn.addEventListener('click', () => toggleMobileSidebar(true));
  elements.closeSidebarBtn.addEventListener('click', () => toggleMobileSidebar(false));
  elements.sidebarBackdrop.addEventListener('click', () => toggleMobileSidebar(false));

  // Form Validation Listeners
  for (const field of FIELD_ORDER) {
    const input = elements.fields[field];
    if (!input) continue;

    input.addEventListener('blur', () => {
      state.touched.add(field);
      validateSingleField(field);
    });

    const eventType = input.tagName === 'SELECT' ? 'change' : 'input';
    input.addEventListener(eventType, () => {
      updateCharacterCounters();
      if (state.touched.has(field) || input.classList.contains('is-invalid')) {
        validateSingleField(field);
        if (!elements.formAlert.hidden) {
          const check = validateReleaseForm(getFormValues(), {
            existingVersions: state.releases.map((r) => r.version),
          });
          if (check.isValid) hideFormAlert();
        }
      }
    });
  }

  elements.form.addEventListener('submit', handleFormSubmit);
  elements.resetFormBtn.addEventListener('click', () => {
    resetComposerForm();
    toast.showToast({
      type: 'info',
      title: 'Form cleared',
      message: 'Composer fields and validation errors were reset.',
    });
  });
}

// ==========================================================================
// Bootstrap
// ==========================================================================

updateCharacterCounters();
initEventListeners();
renderFeed();
