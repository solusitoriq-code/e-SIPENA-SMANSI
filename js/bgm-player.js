/**
 * Pengelola Musik Latar (BGM) Etalase Antologi — e-SIPENA SMAN 1 Sidayu
 * Memutar bgm-e-sipena.mpeg otomatis pada tab Etalase Antologi saat tidak ada modal terbuka,
 * menghentikan pemutaran saat pindah tab atau membuka modal, dan menghubungkan tombol suara Top HUD.
 */

import { APP_CONFIG } from './config.js';
import { createIcon, showToast } from './ui-utils.js';

const BGM_DEFAULT_VOLUME = 0.45;

let bgmAudio = null;
let bgmUserPaused = false;
let awaitingGesture = false;
let gestureListenersBound = false;
let lifecycleBound = false;
let audioToggleBound = false;
let playSeq = 0;

function isEtalaseTabActive() {
  if (typeof document === 'undefined') return false;
  const panel = document.getElementById('panel-rak');
  return Boolean(panel && panel.classList.contains('is-active') && !panel.hidden);
}

function isAnyModalOpen() {
  if (typeof document === 'undefined') return false;
  const backdrop = document.getElementById('modal-backdrop');
  return Boolean(backdrop && !backdrop.hidden);
}

/**
 * Memeriksa apakah musik latar diperbolehkan diputar (tab Etalase Antologi aktif & tanpa modal).
 * @returns {boolean}
 */
export function canPlayBgm() {
  return isEtalaseTabActive() && !isAnyModalOpen();
}

/**
 * Memeriksa apakah musik latar sedang diputar.
 * @returns {boolean}
 */
export function isBgmPlaying() {
  return Boolean(bgmAudio && !bgmAudio.paused && !bgmAudio.ended);
}

function emitBgmState() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('esipena:bgm-state-changed', {
      detail: {
        playing: isBgmPlaying(),
        allowed: canPlayBgm(),
        userPaused: bgmUserPaused,
        awaitingGesture
      }
    })
  );
}

function handleUserGestureUnlock(event) {
  const target = event?.target instanceof Element ? event.target : null;
  if (target?.closest('#btn-audio-toggle')) return;

  if (event?.type === 'keydown') {
    const key = event.key;
    if (key === 'Tab' || key === 'Escape' || key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta') {
      return;
    }
    if ((key === 'Enter' || key === ' ') && target?.closest('button, a, [role="button"]')) {
      return;
    }
  }

  if (!awaitingGesture || bgmUserPaused || !canPlayBgm() || document.hidden) return;
  playBgm({ byUser: false });
}

function armGestureUnlock() {
  if (gestureListenersBound || typeof document === 'undefined') return;
  gestureListenersBound = true;
  document.addEventListener('click', handleUserGestureUnlock);
  document.addEventListener('keydown', handleUserGestureUnlock);
}

function disarmGestureUnlock() {
  if (!gestureListenersBound || typeof document === 'undefined') return;
  gestureListenersBound = false;
  document.removeEventListener('click', handleUserGestureUnlock);
  document.removeEventListener('keydown', handleUserGestureUnlock);
}

function ensureBgmAudio() {
  if (bgmAudio || typeof Audio === 'undefined') return bgmAudio;
  const src = String(APP_CONFIG.BGM_ETALASE_URL || '').trim();
  if (!src) return null;

  const audio = new Audio(src);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = BGM_DEFAULT_VOLUME;

  const notify = () => emitBgmState();
  audio.addEventListener('play', () => {
    if (!canPlayBgm() || bgmUserPaused || document.hidden) {
      audio.pause();
      notify();
      return;
    }
    notify();
  });
  audio.addEventListener('playing', () => {
    awaitingGesture = false;
    disarmGestureUnlock();
    notify();
  });
  audio.addEventListener('pause', notify);
  audio.addEventListener('ended', notify);
  audio.addEventListener('error', notify);

  bgmAudio = audio;
  return bgmAudio;
}

/**
 * Memutar musik latar jika kondisi tab & modal mengizinkan.
 * @param {{ byUser?: boolean }} [options]
 * @returns {boolean}
 */
export function playBgm({ byUser = false } = {}) {
  const hidden = typeof document !== 'undefined' && document.hidden;
  if (!canPlayBgm() || hidden) {
    pauseBgm({ byUser: false });
    return false;
  }

  if (byUser) {
    bgmUserPaused = false;
  } else if (bgmUserPaused) {
    return false;
  }

  const audio = ensureBgmAudio();
  if (!audio) return false;

  if (!audio.paused && !audio.ended) {
    awaitingGesture = false;
    disarmGestureUnlock();
    emitBgmState();
    return true;
  }

  const seq = ++playSeq;
  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (seq !== playSeq || !canPlayBgm() || bgmUserPaused || (typeof document !== 'undefined' && document.hidden)) {
            audio.pause();
            emitBgmState();
            return;
          }
          awaitingGesture = false;
          disarmGestureUnlock();
          emitBgmState();
        })
        .catch((err) => {
          if (seq !== playSeq) return;
          if (err?.name === 'NotAllowedError' && !bgmUserPaused && canPlayBgm()) {
            awaitingGesture = true;
            armGestureUnlock();
          }
          emitBgmState();
        });
    }
    emitBgmState();
    return true;
  } catch (err) {
    if (err?.name === 'NotAllowedError' && !bgmUserPaused && canPlayBgm()) {
      awaitingGesture = true;
      armGestureUnlock();
    }
    emitBgmState();
    return false;
  }
}

/**
 * Menghentikan pemutaran musik latar.
 * @param {{ byUser?: boolean }} [options]
 */
export function pauseBgm({ byUser = false } = {}) {
  playSeq += 1;
  if (byUser) {
    bgmUserPaused = true;
    awaitingGesture = false;
    disarmGestureUnlock();
  }
  if (bgmAudio && !bgmAudio.paused) {
    try {
      bgmAudio.pause();
    } catch {
      // Abaikan galat jeda audio
    }
  }
  emitBgmState();
}

/**
 * Menyelaraskan pemutaran musik latar terhadap kondisi tab, modal, dan visibilitas halaman.
 */
export function syncBgmPlayback() {
  if (!canPlayBgm() || (typeof document !== 'undefined' && document.hidden)) {
    pauseBgm({ byUser: false });
    return;
  }
  if (!bgmUserPaused) {
    playBgm({ byUser: false });
  } else {
    emitBgmState();
  }
}

/**
 * Mengubah status putar/jeda musik latar melalui tombol suara Top HUD.
 * @returns {{ handled: boolean, playing: boolean, reason?: string }}
 */
export function toggleBgm() {
  if (!canPlayBgm()) {
    pauseBgm({ byUser: false });
    return {
      handled: false,
      playing: false,
      reason: isAnyModalOpen() ? 'modal-open' : 'wrong-tab'
    };
  }

  if (isBgmPlaying()) {
    pauseBgm({ byUser: true });
    return { handled: true, playing: false };
  }

  const started = playBgm({ byUser: true });
  return { handled: started, playing: started };
}

/**
 * Menyelaraskan ikon, label, dan status tombol suara (#btn-audio-toggle) pada Top HUD.
 */
export function updateAudioButtonUi() {
  const btn = document.getElementById('btn-audio-toggle');
  if (!btn) return;
  const allowed = canPlayBgm();
  const playing = allowed && isBgmPlaying();
  const label = !allowed
    ? (isAnyModalOpen()
      ? 'Musik latar dijeda saat jendela terbuka'
      : 'Musik latar hanya aktif di tab Etalase Antologi')
    : playing
      ? 'Jeda musik latar'
      : 'Putar musik latar';

  btn.classList.toggle('is-bgm-locked', !allowed);
  btn.setAttribute('aria-disabled', allowed ? 'false' : 'true');
  btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
  btn.innerHTML = createIcon(playing ? 'volume' : 'mute');
}

/**
 * Menghubungkan tombol suara Top HUD dengan kontrol play/pause BGM.
 */
export function bindAudioToggleButton() {
  if (audioToggleBound) {
    updateAudioButtonUi();
    return;
  }
  audioToggleBound = true;
  if (typeof window !== 'undefined') {
    window.addEventListener('esipena:bgm-state-changed', updateAudioButtonUi);
  }
  document.getElementById('btn-audio-toggle')?.addEventListener('click', () => {
    const res = toggleBgm();
    updateAudioButtonUi();
    if (!res.handled) {
      showToast(
        res.reason === 'modal-open'
          ? 'Tutup jendela aktif untuk memutar musik latar.'
          : 'Musik latar hanya dapat diputar di tab Etalase Antologi.'
      );
      return;
    }
    showToast(res.playing ? 'Musik latar diputar.' : 'Musik latar dijeda.');
  });
  updateAudioButtonUi();
}

/**
 * Menginisialisasi kontrol siklus hidup BGM terhadap perpindahan tab dan buka/tutup modal.
 * @param {{ autoplay?: boolean }} [options]
 */
export function initBgmPlayer({ autoplay = true } = {}) {
  if (!lifecycleBound && typeof window !== 'undefined') {
    lifecycleBound = true;
    window.addEventListener('esipena:tab-changed', syncBgmPlayback);
    window.addEventListener('esipena:modal-changed', syncBgmPlayback);
    document.addEventListener('visibilitychange', syncBgmPlayback);
  }
  bindAudioToggleButton();
  if (autoplay) {
    syncBgmPlayback();
  } else {
    pauseBgm({ byUser: false });
  }
}
