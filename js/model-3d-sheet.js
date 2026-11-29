/**
 * Pembangun Tampilan & Kontrol Menu Mobile Pameran 3D/AR — e-SIPENA SMAN 1 Sidayu
 * Menangani HTML modal 3D/AR, mode layar penuh HP (iPhone SE portrait/landscape),
 * bottom/side sheet ramah pengguna, gestur swipe tutup menu, dan sinkronisasi slot kontrol.
 */

import { playSfx } from './audio.js';
import {
  getModel3dLang,
  getModel3dStrings,
  normalizeModel3dLang,
  resolveLocalizedModel,
  resolveModelOrientation
} from './model-3d-i18n.js';
import { createIcon, escapeHtml, renderFormattedLiteraryHtml, toggleBrowserFullscreen } from './ui-utils.js';

const FALLBACK_POSTER = 'assets/images/logo-smansi.webp';
export const MOBILE_3D_MQ = '(max-width: 599px), (orientation: landscape) and (max-height: 500px)';

function supportsMobileFullscreenBtn() {
  if (typeof document === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return Boolean(!isIos && document.fullscreenEnabled && document.documentElement?.requestFullscreen);
}

/**
 * Menyusun markup modal 3D & AR (mendukung Split-View desktop/TV dan Fullscreen Mobile Sheet).
 * @param {{ activeModel: Record<string, any>, currentIdx: number, totalCount: number, isMobileNow: boolean, lang?: 'id' | 'en' }} params
 * @returns {string}
 */
export function buildModel3dModalHtml({ activeModel, currentIdx, totalCount, isMobileNow, lang = getModel3dLang() }) {
  const activeLang = normalizeModel3dLang(lang);
  const t = getModel3dStrings(activeLang);
  const loc = resolveLocalizedModel(activeModel, activeLang);
  const hasPrev = totalCount > 1 && currentIdx > 0;
  const hasNext = totalCount > 1 && currentIdx < totalCount - 1;
  const posterUrl = escapeHtml(activeModel.placeholder_url || FALLBACK_POSTER);
  const modelSrc = escapeHtml(activeModel.model_path || '');
  const modelOrientation = escapeHtml(resolveModelOrientation(activeModel));
  const canMobileFs = supportsMobileFullscreenBtn();
  const colLabel = totalCount > 1 ? `${t.collectionWord} ${currentIdx + 1} / ${totalCount}` : t.collectionBadgeDefault;

  return `
    <div class="model3d-modal-layout" id="model3d-modal-layout">
      <div class="model3d-stage-col">
        <div class="model3d-viewer-wrap">
          <model-viewer
            id="active-model-viewer"
            src="${modelSrc}"
            poster="${posterUrl}"
            alt="${escapeHtml(t.altModel(loc.title))}"
            orientation="${modelOrientation}"
            camera-orbit="0deg 75deg auto"
            camera-controls
            touch-action="${isMobileNow ? 'none' : 'pan-y'}"
            min-camera-orbit="auto 0deg auto"
            max-camera-orbit="auto 180deg auto"
            auto-rotate
            auto-rotate-delay="1200"
            shadow-intensity="1"
            exposure="1.05"
            interaction-prompt="none"
            ar
            ar-modes="webxr scene-viewer quick-look"
            ar-scale="auto"
            loading="eager"
            reveal="auto"
          >
            <button type="button" slot="ar-button" id="btn-m3d-ar-trigger" class="primary-btn inline-action-btn model3d-ar-btn">
              ${createIcon('cube')}
              <span id="btn-m3d-ar-label">${escapeHtml(t.viewInAr)}</span>
            </button>
          </model-viewer>
          <div id="model3d-mobile-tip" class="model3d-mobile-gesture-tip" aria-hidden="true">${escapeHtml(t.mobileGestureTip)}</div>
          <div class="model3d-mobile-dock">
            <button type="button" class="model3d-dock-btn model3d-menu-toggle-btn" id="btn-m3d-menu" aria-expanded="false" aria-controls="model3d-info-drawer" aria-label="${escapeHtml(t.menuBtnAria)}">
              ${createIcon('menu')}<span>${escapeHtml(t.menuBtn)}</span>
            </button>
            <button type="button" class="model3d-dock-icon-btn" id="btn-m3d-quick-audio" aria-label="${escapeHtml(t.quickAudioStartAria)}" aria-pressed="false">
              ${createIcon('volume')}
            </button>
            <button type="button" class="model3d-dock-icon-btn model3d-dock-lang-btn${activeLang === 'en' ? ' is-en' : ''}" id="btn-m3d-quick-lang" aria-label="${escapeHtml(t.quickLangAria)}" aria-pressed="${activeLang === 'en' ? 'true' : 'false'}">
              ${escapeHtml(activeLang.toUpperCase())}
            </button>
          </div>
          <div id="model3d-load-overlay" class="model3d-load-overlay" aria-live="polite">
            <div class="model3d-load-card">
              <strong id="model3d-load-label">${escapeHtml(t.loadPreparing)}</strong>
              <div class="model3d-progress-track">
                <div id="model3d-progress-fill" class="model3d-progress-fill"></div>
              </div>
            </div>
          </div>
        </div>

        <div id="model3d-stage-controls-slot">
          <div id="model3d-controls-block" class="model3d-controls-block">
            <div class="model3d-controls" id="model3d-controls-toolbar" role="toolbar" aria-label="${escapeHtml(t.controlsToolbarAria)}">
              <button type="button" class="secondary-btn inline-action-btn" id="btn-m3d-rot-left" aria-label="${escapeHtml(t.rotateLeftAria)}">
                ${createIcon('rotateLeft')}<span>${escapeHtml(t.rotateLeft)}</span>
              </button>
              <button type="button" class="secondary-btn inline-action-btn" id="btn-m3d-rot-right" aria-label="${escapeHtml(t.rotateRightAria)}">
                ${createIcon('rotateRight')}<span>${escapeHtml(t.rotateRight)}</span>
              </button>
              <button type="button" class="secondary-btn inline-action-btn is-active" id="btn-m3d-autorotate" aria-pressed="true">
                ${createIcon('play')}<span>${escapeHtml(t.autoRotate)}</span>
              </button>
              <button type="button" class="secondary-btn inline-action-btn" id="btn-m3d-reset">
                ${createIcon('reset')}<span>${escapeHtml(t.resetView)}</span>
              </button>
            </div>
            <p class="model3d-hint" id="model3d-controls-hint">${escapeHtml(t.controlsHint)}</p>
          </div>
        </div>
      </div>

      <div id="model3d-sheet-backdrop" class="model3d-sheet-backdrop" hidden></div>
      <aside id="model3d-info-drawer" class="model3d-info-col" aria-label="${escapeHtml(t.drawerAria)}">
        <div class="model3d-sheet-head" id="model3d-sheet-head">
          <span class="model3d-sheet-handle" aria-hidden="true"></span>
          <div class="model3d-sheet-head-row">
            <span class="model3d-sheet-kicker" id="model3d-sheet-kicker">${escapeHtml(t.sheetKicker)}</span>
            <button type="button" class="icon-btn model3d-sheet-close-btn" id="btn-m3d-menu-close" aria-label="${escapeHtml(t.closeMenuAria)}">
              ${createIcon('close')}
            </button>
          </div>
        </div>

        <div class="model3d-sheet-scroll">
          <div class="model3d-info-badges">
            <span class="panel-badge" id="model3d-cat-badge">${escapeHtml(loc.category)}</span>
            <span class="status-tag is-lolos" id="model3d-col-badge">${escapeHtml(colLabel)}</span>
          </div>
          <h3 class="model3d-info-title" id="model3d-info-title">${escapeHtml(loc.title)}</h3>

          <div class="model3d-tts-bar">
            <button type="button" class="primary-btn inline-action-btn" id="btn-model-tts"${isMobileNow ? '' : ' data-autofocus'}>
              ${createIcon('volume')}<span>${escapeHtml(t.listenIntro)}</span>
            </button>
            <div class="filter-group model3d-lang-switch" id="model3d-modal-lang-switch" role="group" aria-label="${escapeHtml(t.langSwitchAria)}">
              <button type="button" class="filter-chip${activeLang === 'id' ? ' is-active' : ''}" data-m3d-modal-lang="id" aria-pressed="${activeLang === 'id' ? 'true' : 'false'}" aria-label="Bahasa Indonesia">${t.langIdLabel}</button>
              <button type="button" class="filter-chip${activeLang === 'en' ? ' is-active' : ''}" data-m3d-modal-lang="en" aria-pressed="${activeLang === 'en' ? 'true' : 'false'}" aria-label="English">${t.langEnLabel}</button>
            </div>
            <span id="model3d-tts-status" class="model3d-tts-status" hidden>${escapeHtml(t.playingAudio)}</span>
          </div>

          <div id="model3d-menu-controls-slot"></div>

          <div class="model3d-intro-scroll">
            <p id="model3d-en-fallback-note" class="model3d-lang-notice"${loc.isUsingFallback ? '' : ' hidden'}>${escapeHtml(t.enMissingNotice)}</p>
            <article class="literary-reader-paper model3d-intro-paper" id="model3d-intro-paper">
              ${renderFormattedLiteraryHtml(loc.introduction || '', t.introEmptyFallback)}
            </article>
          </div>

          ${canMobileFs
      ? `<div class="model3d-mobile-fs-row">
                <button type="button" class="secondary-btn inline-action-btn" id="btn-m3d-mobile-fs">
                  ${createIcon(document.fullscreenElement ? 'minimize' : 'maximize')}<span>${escapeHtml(document.fullscreenElement ? t.fsExit : t.fsEnter)}</span>
                </button>
              </div>`
      : ''}
        </div>

        ${totalCount > 1
      ? `<div class="model3d-nav-footer">
                <button type="button" class="secondary-btn" id="btn-m3d-prev" ${hasPrev ? '' : 'disabled'}>&lsaquo; ${escapeHtml(t.prevBtn)}</button>
                <span class="page-indicator" id="model3d-nav-indicator">${escapeHtml(colLabel)}</span>
                <button type="button" class="secondary-btn" id="btn-m3d-next" ${hasNext ? '' : 'disabled'}>${escapeHtml(t.nextBtn)} &rsaquo;</button>
              </div>`
      : ''}
      </aside>
    </div>
  `;
}

/**
 * Memperbarui seluruh teks dan atribut modal 3D/AR saat bahasa ID/EN diganti tanpa memuat ulang objek 3D.
 * @param {HTMLElement} bodyEl
 * @param {{ activeModel: Record<string, any>, currentIdx: number, totalCount: number, lang: 'id' | 'en', loadState?: string, loadPct?: number }} params
 */
export function applyModel3dLanguageUi(bodyEl, { activeModel, currentIdx, totalCount, lang, loadState = 'loading', loadPct = 0 }) {
  const activeLang = normalizeModel3dLang(lang);
  const t = getModel3dStrings(activeLang);
  const loc = resolveLocalizedModel(activeModel, activeLang);
  const colLabel = totalCount > 1 ? `${t.collectionWord} ${currentIdx + 1} / ${totalCount}` : t.collectionBadgeDefault;

  const modalTitle = document.getElementById('modal-title');
  if (modalTitle) modalTitle.textContent = loc.title;

  const langSwitchEl = bodyEl.querySelector('#model3d-modal-lang-switch');
  if (langSwitchEl) {
    langSwitchEl.setAttribute('aria-label', t.langSwitchAria);
    langSwitchEl.querySelectorAll('[data-m3d-modal-lang]').forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const isMatch = btn.dataset.m3dModalLang === activeLang;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  const quickLangBtn = bodyEl.querySelector('#btn-m3d-quick-lang');
  if (quickLangBtn instanceof HTMLElement) {
    quickLangBtn.textContent = activeLang.toUpperCase();
    quickLangBtn.classList.toggle('is-en', activeLang === 'en');
    quickLangBtn.setAttribute('aria-pressed', activeLang === 'en' ? 'true' : 'false');
    quickLangBtn.setAttribute('aria-label', t.quickLangAria);
  }

  bodyEl.querySelector('#active-model-viewer')?.setAttribute('alt', t.altModel(loc.title));
  const setText = (selector, text) => {
    const el = bodyEl.querySelector(selector);
    if (el) el.textContent = text;
  };
  const setAttr = (selector, attr, val) => bodyEl.querySelector(selector)?.setAttribute(attr, val);

  setText('#btn-m3d-ar-label', t.viewInAr);
  setText('#model3d-mobile-tip', t.mobileGestureTip);
  setAttr('#btn-m3d-menu', 'aria-label', t.menuBtnAria);
  setText('#btn-m3d-menu span', t.menuBtn);
  setAttr('#model3d-controls-toolbar', 'aria-label', t.controlsToolbarAria);
  setAttr('#btn-m3d-rot-left', 'aria-label', t.rotateLeftAria);
  setText('#btn-m3d-rot-left span', t.rotateLeft);
  setAttr('#btn-m3d-rot-right', 'aria-label', t.rotateRightAria);
  setText('#btn-m3d-rot-right span', t.rotateRight);
  setText('#btn-m3d-autorotate span', t.autoRotate);
  setText('#btn-m3d-reset span', t.resetView);
  setText('#model3d-controls-hint', t.controlsHint);
  setAttr('#model3d-info-drawer', 'aria-label', t.drawerAria);
  setText('#model3d-sheet-kicker', t.sheetKicker);
  setAttr('#btn-m3d-menu-close', 'aria-label', t.closeMenuAria);
  setText('#model3d-cat-badge', loc.category);
  setText('#model3d-col-badge', colLabel);
  setText('#model3d-info-title', loc.title);

  const fallbackEl = bodyEl.querySelector('#model3d-en-fallback-note');
  if (fallbackEl instanceof HTMLElement) {
    fallbackEl.hidden = !loc.isUsingFallback;
    fallbackEl.textContent = t.enMissingNotice;
  }

  const introPaper = bodyEl.querySelector('#model3d-intro-paper');
  if (introPaper) introPaper.innerHTML = renderFormattedLiteraryHtml(loc.introduction || '', t.introEmptyFallback);

  const loadLabel = bodyEl.querySelector('#model3d-load-label');
  if (loadLabel) {
    if (loadState === 'cdn-error') loadLabel.textContent = t.loadInternetHint;
    else if (loadState === 'error') loadLabel.textContent = t.loadError;
    else if (loadState === 'progress' && loadPct > 0) loadLabel.textContent = t.loadProgress(loadPct);
    else loadLabel.textContent = t.loadPreparing;
  }

  const mobileFsLabel = bodyEl.querySelector('#btn-m3d-mobile-fs span');
  if (mobileFsLabel) mobileFsLabel.textContent = document.fullscreenElement ? t.fsExit : t.fsEnter;

  const prevBtn = bodyEl.querySelector('#btn-m3d-prev');
  if (prevBtn) prevBtn.innerHTML = `&lsaquo; ${escapeHtml(t.prevBtn)}`;
  setText('#model3d-nav-indicator', colLabel);
  const nextBtn = bodyEl.querySelector('#btn-m3d-next');
  if (nextBtn) nextBtn.innerHTML = `${escapeHtml(t.nextBtn)} &rsaquo;`;
}

/**
 * Menghubungkan kontrol menu mobile (bottom/side sheet), rotasi layar, dan cleanup listener.
 * @param {HTMLElement} bodyEl
 * @param {MediaQueryList | null} mql
 * @returns {() => void}
 */
export function bindModel3dResponsiveUi(bodyEl, mql) {
  const cleanups = [];
  const layoutEl = bodyEl.querySelector('#model3d-modal-layout');
  const viewer = bodyEl.querySelector('#active-model-viewer');
  const mobileTip = bodyEl.querySelector('#model3d-mobile-tip');
  const menuBtn = bodyEl.querySelector('#btn-m3d-menu');
  const menuCloseBtn = bodyEl.querySelector('#btn-m3d-menu-close');
  const sheetBackdrop = bodyEl.querySelector('#model3d-sheet-backdrop');
  const infoDrawer = bodyEl.querySelector('#model3d-info-drawer');
  const sheetHead = bodyEl.querySelector('#model3d-sheet-head');
  const controlsBlock = bodyEl.querySelector('#model3d-controls-block');
  const stageSlot = bodyEl.querySelector('#model3d-stage-controls-slot');
  const menuSlot = bodyEl.querySelector('#model3d-menu-controls-slot');

  let menuOpen = false;
  const setMenuOpen = (nextOpen, { restoreFocus = false } = {}) => {
    const mobileActive = Boolean(mql?.matches);
    menuOpen = mobileActive ? Boolean(nextOpen) : false;
    layoutEl?.classList.toggle('is-mobile-menu-open', menuOpen);
    if (sheetBackdrop instanceof HTMLElement) sheetBackdrop.hidden = !menuOpen;
    menuBtn?.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
    infoDrawer?.setAttribute('aria-hidden', mobileActive && !menuOpen ? 'true' : 'false');
    if (menuOpen && menuCloseBtn instanceof HTMLElement) menuCloseBtn.focus();
    else if (!menuOpen && restoreFocus && menuBtn instanceof HTMLElement) menuBtn.focus();
  };

  const syncLayout = () => {
    const mobileActive = Boolean(mql?.matches);
    if (controlsBlock && stageSlot && menuSlot) {
      const targetSlot = mobileActive ? menuSlot : stageSlot;
      if (controlsBlock.parentElement !== targetSlot) targetSlot.appendChild(controlsBlock);
    }
    viewer?.setAttribute('touch-action', mobileActive ? 'none' : 'pan-y');
    if (!mobileActive) {
      menuOpen = false;
      layoutEl?.classList.remove('is-mobile-menu-open');
      if (sheetBackdrop instanceof HTMLElement) sheetBackdrop.hidden = true;
      menuBtn?.setAttribute('aria-expanded', 'false');
      infoDrawer?.setAttribute('aria-hidden', 'false');
    } else {
      infoDrawer?.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
    }
  };

  syncLayout();
  if (mql?.matches && menuBtn instanceof HTMLElement) {
    window.requestAnimationFrame(() => { if (menuBtn.isConnected) menuBtn.focus(); });
  }

  if (mql) {
    mql.addEventListener('change', syncLayout);
    cleanups.push(() => mql.removeEventListener('change', syncLayout));
  }

  const onEscapeKey = (event) => {
    if (event.key === 'Escape' && menuOpen) {
      event.preventDefault();
      event.stopPropagation();
      playSfx('click');
      setMenuOpen(false, { restoreFocus: true });
    }
  };
  document.addEventListener('keydown', onEscapeKey, true);
  cleanups.push(() => document.removeEventListener('keydown', onEscapeKey, true));

  menuBtn?.addEventListener('click', () => { playSfx('click'); setMenuOpen(true); });
  menuCloseBtn?.addEventListener('click', () => { playSfx('click'); setMenuOpen(false, { restoreFocus: true }); });
  sheetBackdrop?.addEventListener('click', () => { playSfx('click'); setMenuOpen(false, { restoreFocus: true }); });

  if (sheetHead) {
    let swipeStart = null;
    sheetHead.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    sheetHead.addEventListener('touchend', (e) => {
      if (!swipeStart || !e.changedTouches.length) return;
      const t = e.changedTouches[0];
      const dy = t.clientY - swipeStart.y;
      const dx = t.clientX - swipeStart.x;
      swipeStart = null;
      const isLandscape = window.matchMedia?.('(orientation: landscape) and (max-height: 500px)').matches;
      if ((!isLandscape && dy >= 44) || (isLandscape && dx >= 44)) {
        playSfx('click');
        setMenuOpen(false, { restoreFocus: true });
      }
    }, { passive: true });
  }

  if (mobileTip instanceof HTMLElement) {
    const hideTip = () => mobileTip.classList.add('is-hidden');
    const tipTimer = window.setTimeout(hideTip, 4500);
    cleanups.push(() => window.clearTimeout(tipTimer));
    viewer?.addEventListener('pointerdown', hideTip, { once: true });
    viewer?.addEventListener('touchstart', hideTip, { once: true, passive: true });
  }

  const mobileFsBtn = bodyEl.querySelector('#btn-m3d-mobile-fs');
  if (mobileFsBtn) {
    const syncFsLabel = () => {
      const t = getModel3dStrings(getModel3dLang());
      const isFs = Boolean(document.fullscreenElement);
      mobileFsBtn.innerHTML = `${createIcon(isFs ? 'minimize' : 'maximize')}<span>${escapeHtml(isFs ? t.fsExit : t.fsEnter)}</span>`;
    };
    mobileFsBtn.addEventListener('click', async () => {
      playSfx('click');
      await toggleBrowserFullscreen();
      syncFsLabel();
    });
    document.addEventListener('fullscreenchange', syncFsLabel);
    cleanups.push(() => document.removeEventListener('fullscreenchange', syncFsLabel));
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
