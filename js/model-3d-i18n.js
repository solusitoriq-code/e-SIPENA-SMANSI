/**
 * Kamus & Pengelola Bahasa Pameran 3D / AR Gresik (Indonesia & English) — e-SIPENA SMAN 1 Sidayu
 * Menyediakan kamus label UI, penyimpanan preferensi bahasa, dan resolver konten/audio model 3D.
 */

import { SafeStorage } from './data-service.js';

const MODEL_3D_LANG_KEY = 'esipena_ar_lang';

const DEFAULT_AUDIO_BY_MODEL = {
  'assets/3d_models/damar-kurung-3d.glb': {
    id: 'assets/audios/damar-kurung-audio.mpeg',
    en: 'assets/audios/damar-kurung-en-audio.mpeg'
  },
  'assets/3d_models/jubung-3d.glb': {
    id: 'assets/audios/jubung-audio.mpeg',
    en: 'assets/audios/jubung-en-audio.mpeg'
  },
  'assets/3d_models/pudak-3d.glb': {
    id: 'assets/audios/pudak-audio.mpeg',
    en: 'assets/audios/pudak-en-audio.mpeg'
  }
};

const DEFAULT_ORIENTATION_BY_MODEL = {
  'assets/3d_models/damar-kurung-3d.glb': '0deg 0deg -145deg',
  'assets/3d_models/jubung-3d.glb': '0deg 0deg -95deg',
  'assets/3d_models/pudak-3d.glb': '0deg 0deg -98deg'
};

export const MODEL_3D_I18N = Object.freeze({
  id: {
    panelTitle: 'Pameran 3D Gresik',
    langSwitchAria: 'Pilih bahasa Pameran 3D dan AR',
    langIdLabel: 'ID',
    langEnLabel: 'EN',
    emptyTitle: 'Koleksi Pameran 3D Gresik Belum Tersedia',
    emptyDesc: 'Koleksi objek budaya 3D dan teks perkenalan dapat dikelola kurator melalui Ruang Pengelola.',
    collectionBadgeDefault: 'Koleksi 3D & AR',
    collectionCount: (count) => `${count} Koleksi`,
    collectionWord: 'Koleksi',
    viewCardBtn: 'Lihat 3D & AR',
    viewInAr: 'Tampilkan di AR',
    mobileGestureTip: 'Geser untuk putar 3D · Cubit untuk zoom',
    menuBtn: 'Menu',
    menuBtnAria: 'Buka menu informasi, audio, dan kontrol 3D',
    quickAudioStartAria: 'Putar audio perkenalan',
    quickAudioStopAria: 'Hentikan audio perkenalan',
    quickLangAria: 'Bahasa Indonesia aktif. Ketuk untuk ganti ke English',
    loadPreparing: 'Menyiapkan objek 3D...',
    loadProgress: (pct) => `Memuat objek 3D... ${pct}%`,
    loadInternetHint: 'Penampil 3D membutuhkan koneksi internet saat pertama kali dimuat.',
    loadError: 'Gagal memuat berkas 3D lokal. Periksa kembali ketersediaan aset.',
    controlsToolbarAria: 'Kontrol sudut objek 3D',
    rotateLeft: 'Putar Kiri',
    rotateLeftAria: 'Putar objek ke kiri',
    rotateRight: 'Putar Kanan',
    rotateRightAria: 'Putar objek ke kanan',
    autoRotate: 'Putar Otomatis',
    resetView: 'Reset Sudut',
    controlsHint: 'Seret objek untuk memutar 360°, cubit atau gulir untuk memperbesar, atau gunakan tombol kontrol.',
    drawerAria: 'Menu informasi dan kontrol objek 3D',
    sheetKicker: 'Menu & Informasi Koleksi',
    closeMenuAria: 'Tutup menu',
    playAudio: 'Putar Audio',
    stopAudio: 'Hentikan Audio',
    listenIntro: 'Dengar Perkenalan',
    playingAudio: 'Sedang memutar audio perkenalan...',
    playingAudioClock: (clock) => `Memutar audio (${clock})`,
    audioFileError: 'Gagal memutar berkas audio model 3D.',
    audioUnsupported: 'Audio perkenalan tidak tersedia di perangkat ini.',
    introEmptyFallback: 'Teks perkenalan model belum tersedia.',
    enMissingNotice: '',
    fsEnter: 'Layar Penuh Browser',
    fsExit: 'Keluar Layar Penuh',
    prevBtn: 'Sebelumnya',
    nextBtn: 'Berikutnya',
    altModel: (title) => `Model 3D ${title}`,
    previewAlt: (title) => `Pratinjau ${title}`
  },
  en: {
    panelTitle: 'Gresik 3D Exhibition',
    langSwitchAria: 'Select 3D and AR exhibition language',
    langIdLabel: 'ID',
    langEnLabel: 'EN',
    emptyTitle: 'Gresik 3D Exhibition Unavailable',
    emptyDesc: '3D cultural objects and introduction texts can be managed by curators in the Manager Workspace.',
    collectionBadgeDefault: '3D & AR Collection',
    collectionCount: (count) => `${count} ${count === 1 ? 'Collection' : 'Collections'}`,
    collectionWord: 'Collection',
    viewCardBtn: 'View 3D & AR',
    viewInAr: 'View in AR',
    mobileGestureTip: 'Drag to rotate 3D · Pinch to zoom',
    menuBtn: 'Menu',
    menuBtnAria: 'Open info, audio, and 3D controls menu',
    quickAudioStartAria: 'Play introduction audio',
    quickAudioStopAria: 'Stop introduction audio',
    quickLangAria: 'English active. Tap to switch to Indonesian',
    loadPreparing: 'Preparing 3D object...',
    loadProgress: (pct) => `Loading 3D object... ${pct}%`,
    loadInternetHint: 'The 3D viewer requires an internet connection on first load.',
    loadError: 'Failed to load local 3D file. Please check asset availability.',
    controlsToolbarAria: '3D object angle controls',
    rotateLeft: 'Rotate Left',
    rotateLeftAria: 'Rotate object left',
    rotateRight: 'Rotate Right',
    rotateRightAria: 'Rotate object right',
    autoRotate: 'Auto-Rotate',
    resetView: 'Reset View',
    controlsHint: 'Drag the object to rotate 360°, pinch or scroll to zoom, or use the control buttons.',
    drawerAria: '3D object information and controls menu',
    sheetKicker: 'Menu & Collection Info',
    closeMenuAria: 'Close menu',
    playAudio: 'Play Audio',
    stopAudio: 'Stop Audio',
    listenIntro: 'Listen to Intro',
    playingAudio: 'Playing introduction audio...',
    playingAudioClock: (clock) => `Playing audio (${clock})`,
    audioFileError: 'Failed to play 3D model audio file.',
    audioUnsupported: 'Introduction audio is unavailable on this device.',
    introEmptyFallback: 'Introduction text is not available yet.',
    enMissingNotice: 'English text has not been added for this collection in Ruang Pengelola; displaying Indonesian version.',
    fsEnter: 'Browser Fullscreen',
    fsExit: 'Exit Fullscreen',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    altModel: (title) => `3D Model ${title}`,
    previewAlt: (title) => `Preview ${title}`
  }
});

/**
 * Menormalkan kode bahasa AR menjadi 'id' atau 'en'.
 * @param {string} [lang]
 * @returns {'id' | 'en'}
 */
export function normalizeModel3dLang(lang) {
  return String(lang || '').trim().toLowerCase() === 'en' ? 'en' : 'id';
}

/**
 * Mengambil bahasa aktif Pameran 3D & AR dari SafeStorage.
 * @returns {'id' | 'en'}
 */
export function getModel3dLang() {
  return normalizeModel3dLang(SafeStorage.getItem(MODEL_3D_LANG_KEY));
}

/**
 * Menyimpan bahasa aktif Pameran 3D & AR ke SafeStorage dan menyiarkan event pembaruan.
 * @param {string} nextLang
 * @returns {'id' | 'en'}
 */
export function setModel3dLang(nextLang) {
  const normalized = normalizeModel3dLang(nextLang);
  SafeStorage.setItem(MODEL_3D_LANG_KEY, normalized);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('esipena:m3d-lang-changed', { detail: { lang: normalized } }));
  }
  return normalized;
}

/**
 * Mengambil objek teks antarmuka Pameran 3D & AR sesuai bahasa aktif.
 * @param {string} [lang]
 * @returns {typeof MODEL_3D_I18N.id}
 */
export function getModel3dStrings(lang = getModel3dLang()) {
  return MODEL_3D_I18N[normalizeModel3dLang(lang)];
}

function resolveIndonesianAudioPath(model) {
  if (model && model.audio_path !== undefined) {
    return String(model.audio_path || '').trim();
  }
  const map = DEFAULT_AUDIO_BY_MODEL[String(model?.model_path || '').trim()];
  return map?.id || '';
}

/**
 * Mengembalikan nilai atribut orientation (roll pitch yaw) agar sisi depan model 3D
 * menghadap langsung ke arah penonton saat awal dimuat.
 * @param {Record<string, any>} model
 * @returns {string}
 */
export function resolveModelOrientation(model) {
  const explicit = String(model?.orientation || '').trim();
  if (explicit) return explicit;
  return DEFAULT_ORIENTATION_BY_MODEL[String(model?.model_path || '').trim()] || '0deg 0deg 0deg';
}

/**
 * Menyelesaikan judul, kategori, narasi, berkas audio, dan kode bahasa TTS sesuai bahasa aktif.
 * @param {Record<string, any>} model
 * @param {'id' | 'en'} [lang]
 */
export function resolveLocalizedModel(model, lang = getModel3dLang()) {
  const activeLang = normalizeModel3dLang(lang);
  const titleId = String(model?.title || '').trim();
  const catId = String(model?.category || '').trim();
  const introId = String(model?.introduction || '').trim();
  const audioId = resolveIndonesianAudioPath(model);

  const titleEn = String(model?.title_en || '').trim();
  const catEn = String(model?.category_en || '').trim();
  const introEn = String(model?.introduction_en || '').trim();
  const defaultEnMap = DEFAULT_AUDIO_BY_MODEL[String(model?.model_path || '').trim()];
  const audioEn = model && model.audio_path_en !== undefined
    ? String(model.audio_path_en || '').trim()
    : (defaultEnMap?.en || '');

  if (activeLang === 'en') {
    const hasEnIntro = Boolean(introEn);
    const hasEnAudio = Boolean(audioEn);
    const title = titleEn || titleId || 'Gresik 3D Collection';
    const category = catEn || catId || 'Gresik Culture';
    const introduction = introEn || introId;
    const isUsingFallback = !hasEnIntro;
    const speechLang = hasEnIntro ? 'en-US' : 'id-ID';
    const speechScript = hasEnIntro
      ? `${titleEn || title}. ${introEn}`
      : (introId ? `${titleId}. ${introId}` : titleId);
    const audioPath = hasEnAudio ? audioEn : (hasEnIntro ? '' : audioId);

    return {
      lang: activeLang,
      title,
      category,
      introduction,
      audioPath,
      speechLang,
      speechScript,
      hasEnContent: Boolean(titleEn && introEn),
      isUsingFallback
    };
  }

  return {
    lang: 'id',
    title: titleId || 'Pameran 3D Gresik',
    category: catId || 'Budaya Gresik',
    introduction: introId,
    audioPath: audioId,
    speechLang: 'id-ID',
    speechScript: introId ? `${titleId}. ${introId}` : titleId,
    hasEnContent: Boolean(titleEn && introEn),
    isUsingFallback: false
  };
}
