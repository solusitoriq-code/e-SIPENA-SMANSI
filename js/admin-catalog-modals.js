/**
 * Modal Editor Model 3D Gresik (Fitur 5) — e-SIPENA SMAN 1 Sidayu
 * Mendukung sunting judul, kategori, teks perkenalan & audio dwibahasa (ID & EN),
 * serta pilih aset lokal 3D/placeholder.
 */

import {
  isAudioTrackPlaying,
  isSpeechSupported,
  isSpeaking,
  playAudioTrack,
  playSfx,
  speak,
  stopAudioTrack,
  stopSpeech
} from './audio.js';
import {
  adminCreateModel3d,
  adminDeleteModel3d,
  adminSaveModel3d
} from './data-service.js';
import { closeModal, createIcon, escapeHtml, openModal, showToast } from './ui-utils.js';

const LOCAL_3D_MODEL_OPTIONS = [
  { path: 'assets/3d_models/damar-kurung-3d.glb', label: 'damar-kurung-3d.glb (Damar Kurung)' },
  { path: 'assets/3d_models/jubung-3d.glb', label: 'jubung-3d.glb (Jubung Gresik)' },
  { path: 'assets/3d_models/pudak-3d.glb', label: 'pudak-3d.glb (Pudak Gresik)' }
];

const LOCAL_PLACEHOLDER_OPTIONS = [
  { path: 'assets/placeholders/damar_kurung__placeholder.jpeg', label: 'damar_kurung__placeholder.jpeg' },
  { path: 'assets/placeholders/jubung__placeholder.jpeg', label: 'jubung__placeholder.jpeg' },
  { path: 'assets/placeholders/pudak_placeholder.png', label: 'pudak_placeholder.png' }
];

const LOCAL_AUDIO_OPTIONS = [
  { path: 'assets/audios/damar-kurung-audio.mpeg', label: 'damar-kurung-audio.mpeg (Damar Kurung ID)' },
  { path: 'assets/audios/jubung-audio.mpeg', label: 'jubung-audio.mpeg (Jubung Gresik ID)' },
  { path: 'assets/audios/pudak-audio.mpeg', label: 'pudak-audio.mpeg (Pudak Gresik ID)' },
  { path: '', label: 'Tanpa berkas audio (otomatis suara teks ID)' }
];

const LOCAL_EN_AUDIO_OPTIONS = [
  { path: '', label: 'Tanpa berkas audio (otomatis suara teks EN)' },
  { path: 'assets/audios/damar-kurung-en-audio.mpeg', label: 'damar-kurung-en-audio.mpeg (Damar Kurung EN)' },
  { path: 'assets/audios/jubung-en-audio.mpeg', label: 'jubung-en-audio.mpeg (Jubung Gresik EN)' },
  { path: 'assets/audios/pudak-en-audio.mpeg', label: 'pudak-en-audio.mpeg (Pudak Gresik EN)' }
];

async function syncPortalAfterSave(onUpdated) {
  if (typeof window.ESIPENA_APP?.refreshData === 'function') {
    await window.ESIPENA_APP.refreshData();
  }
  await onUpdated?.();
}

function buildOptionsHtml(options, selectedValue) {
  const cleanSelected = String(selectedValue || '').trim();
  const hasMatch = options.some((opt) => opt.path === cleanSelected);
  const fullList = cleanSelected && !hasMatch
    ? [{ path: cleanSelected, label: cleanSelected }, ...options]
    : options;
  return fullList
    .map((opt) => `<option value="${escapeHtml(opt.path)}"${opt.path === cleanSelected ? ' selected' : ''}>${escapeHtml(opt.label)}</option>`)
    .join('');
}

function bindAdminAudioTester({ buttonEl, audioInputEl, titleInputEl, introInputEl, speechLang, idleLabel, onResetAll }) {
  if (!(buttonEl instanceof HTMLElement)) return;
  const setLabel = (active) => {
    buttonEl.innerHTML = `${createIcon(active ? 'mute' : 'volume')}<span>${active ? 'Hentikan Uji' : idleLabel}</span>`;
  };
  buttonEl.addEventListener('click', () => {
    const wasPlayingThis = buttonEl.dataset.testing === '1';
    if (isAudioTrackPlaying() || isSpeaking()) {
      stopSpeech();
      stopAudioTrack();
      onResetAll();
      if (wasPlayingThis) return;
    }
    const chosenAudio = String(audioInputEl?.value || '').trim();
    if (chosenAudio) {
      buttonEl.dataset.testing = '1';
      setLabel(true);
      const ok = playAudioTrack(chosenAudio, {
        onEnd: () => { if (buttonEl.isConnected) { buttonEl.dataset.testing = '0'; setLabel(false); } },
        onError: () => {
          if (buttonEl.isConnected) { buttonEl.dataset.testing = '0'; setLabel(false); }
          showToast('Gagal memutar berkas audio terpilih.', 'error');
        }
      });
      if (!ok) { buttonEl.dataset.testing = '0'; setLabel(false); }
      return;
    }
    if (!isSpeechSupported()) {
      showToast('Peramban ini belum mendukung Web Speech API.', 'error');
      return;
    }
    const titleVal = String(titleInputEl?.value || '').trim();
    const introVal = String(introInputEl?.value || '').trim();
    if (!titleVal && !introVal) {
      showToast('Isi judul atau teks perkenalan terlebih dahulu untuk uji suara.', 'info');
      return;
    }
    buttonEl.dataset.testing = '1';
    setLabel(true);
    speak(introVal ? `${titleVal}. ${introVal}` : titleVal, {
      lang: speechLang,
      onEnd: () => { if (buttonEl.isConnected) { buttonEl.dataset.testing = '0'; setLabel(false); } },
      onError: () => { if (buttonEl.isConnected) { buttonEl.dataset.testing = '0'; setLabel(false); } }
    });
  });
}

/**
 * Membuka modal untuk menambah atau menyunting Konten Dwibahasa (ID & EN) Model 3D Gresik.
 * @param {Record<string, any> | null} model
 * @param {() => Promise<void> | void} onUpdated
 * @param {{ nextSortOrder?: number }} [options]
 */
export function openModel3dEditorModal(model, onUpdated, { nextSortOrder = 4 } = {}) {
  const isNew = !model;
  const activeModelPath = model?.model_path || LOCAL_3D_MODEL_OPTIONS[0].path;
  const activePosterPath = model?.placeholder_url || LOCAL_PLACEHOLDER_OPTIONS[0].path;
  const activeAudioPath = model?.audio_path !== undefined
    ? String(model.audio_path || '')
    : LOCAL_AUDIO_OPTIONS[0].path;
  const activeAudioPathEn = String(model?.audio_path_en || '');

  const bodyEl = openModal({
    title: isNew ? 'Tambah Koleksi Model 3D Gresik' : `Sunting Model 3D: ${model.title}`,
    wide: true,
    onClose: () => stopSpeech(),
    html: `
      <form id="admin-model3d-form" class="admin-modal-form">
        <div class="admin-form-grid">
          <label class="form-field">
            <span>Berkas 3D Lokal (assets/3d_models)</span>
            <select id="adm-m3d-path">
              ${buildOptionsHtml(LOCAL_3D_MODEL_OPTIONS, activeModelPath)}
            </select>
          </label>
          <label class="form-field">
            <span>Gambar Placeholder (assets/placeholders)</span>
            <select id="adm-m3d-poster">
              ${buildOptionsHtml(LOCAL_PLACEHOLDER_OPTIONS, activePosterPath)}
            </select>
          </label>
          <label class="form-field">
            <span>Urutan Tampil</span>
            <input id="adm-m3d-order" type="number" min="1" max="999" value="${escapeHtml(model?.sort_order ?? nextSortOrder)}">
          </label>
        </div>

        <section class="admin-lang-block" aria-label="Konten Bahasa Indonesia">
          <div class="admin-lang-block-head">
            <strong>Bahasa Indonesia (Utama)</strong>
            <span class="panel-badge">ID</span>
          </div>
          <div class="admin-form-grid">
            <label class="form-field form-field-span2">
              <span>Judul Model 3D (ID) *</span>
              <input id="adm-m3d-title" type="text" value="${escapeHtml(model?.title || '')}" placeholder="Contoh: Damar Kurung Khas Gresik" required>
            </label>
            <label class="form-field">
              <span>Kategori Budaya (ID)</span>
              <input id="adm-m3d-cat" type="text" value="${escapeHtml(model?.category || 'Budaya Gresik')}" placeholder="Seni &amp; Tradisi / Kuliner Khas">
            </label>
            <label class="form-field">
              <span>Berkas Audio Narasi (ID)</span>
              <select id="adm-m3d-audio">
                ${buildOptionsHtml(LOCAL_AUDIO_OPTIONS, activeAudioPath)}
              </select>
            </label>
            <div class="form-field form-field-span2">
              <div class="admin-tts-field-head">
                <label for="adm-m3d-intro"><span>Teks Perkenalan (ID) *</span></label>
                <button type="button" class="secondary-btn inline-action-btn" id="btn-adm-m3d-tts">
                  ${createIcon('volume')}<span>Uji Audio ID</span>
                </button>
              </div>
              <textarea id="adm-m3d-intro" rows="4" placeholder="Tuliskan penjelasan model dalam Bahasa Indonesia..." required>${escapeHtml(model?.introduction || '')}</textarea>
              <div class="admin-field-foot">
                <small>Klik Uji Audio ID untuk memeriksa berkas audio terpilih (atau suara teks jika berkas kosong).</small>
                <span id="adm-m3d-count" class="char-counter">${String(model?.introduction || '').length} karakter</span>
              </div>
            </div>
          </div>
        </section>

        <section class="admin-lang-block is-en" aria-label="Konten Bahasa Inggris">
          <div class="admin-lang-block-head">
            <strong>English (Mode AR Dwibahasa)</strong>
            <span class="panel-badge">EN</span>
          </div>
          <div class="admin-form-grid">
            <label class="form-field form-field-span2">
              <span>Judul Model 3D (English)</span>
              <input id="adm-m3d-title-en" type="text" value="${escapeHtml(model?.title_en || '')}" placeholder="Example: Damar Kurung Traditional Lantern of Gresik">
            </label>
            <label class="form-field">
              <span>Kategori Budaya (English)</span>
              <input id="adm-m3d-cat-en" type="text" value="${escapeHtml(model?.category_en || '')}" placeholder="Arts &amp; Traditions / Traditional Culinary">
            </label>
            <label class="form-field">
              <span>Berkas Audio Narasi (English)</span>
              <select id="adm-m3d-audio-en">
                ${buildOptionsHtml(LOCAL_EN_AUDIO_OPTIONS, activeAudioPathEn)}
              </select>
            </label>
            <div class="form-field form-field-span2">
              <div class="admin-tts-field-head">
                <label for="adm-m3d-intro-en"><span>Teks Perkenalan (English)</span></label>
                <button type="button" class="secondary-btn inline-action-btn" id="btn-adm-m3d-tts-en">
                  ${createIcon('volume')}<span>Uji Audio EN</span>
                </button>
              </div>
              <textarea id="adm-m3d-intro-en" rows="4" placeholder="Write the English introduction text for the 3D &amp; AR viewer...">${escapeHtml(model?.introduction_en || '')}</textarea>
              <div class="admin-field-foot">
                <small>Pilih berkas audio EN dari assets/audios atau pilih opsi TTS untuk suara teks English otomatis.</small>
                <span id="adm-m3d-count-en" class="char-counter">${String(model?.introduction_en || '').length} karakter</span>
              </div>
            </div>
          </div>
        </section>

        <div class="inline-check-pair">
          <label class="checkbox-consent">
            <input id="adm-m3d-active" type="checkbox" ${model?.is_active !== false ? 'checked' : ''}>
            <span>Tampilkan di menu Pameran 3D Gresik</span>
          </label>
        </div>
        <div class="admin-modal-actions admin-modal-actions-split">
          ${!isNew ? '<button type="button" id="btn-delete-model3d" class="danger-btn">Hapus Model</button>' : '<span></span>'}
          <button type="submit" id="btn-save-model3d" class="primary-btn">${isNew ? 'Tambahkan Model 3D' : 'Simpan Perubahan'}</button>
        </div>
      </form>
    `
  });

  if (!bodyEl) return;

  const titleInput = bodyEl.querySelector('#adm-m3d-title');
  const introInput = bodyEl.querySelector('#adm-m3d-intro');
  const audioSelect = bodyEl.querySelector('#adm-m3d-audio');
  const countEl = bodyEl.querySelector('#adm-m3d-count');
  const ttsBtnId = bodyEl.querySelector('#btn-adm-m3d-tts');

  const titleEnInput = bodyEl.querySelector('#adm-m3d-title-en');
  const introEnInput = bodyEl.querySelector('#adm-m3d-intro-en');
  const audioEnInput = bodyEl.querySelector('#adm-m3d-audio-en');
  const countEnEl = bodyEl.querySelector('#adm-m3d-count-en');
  const ttsBtnEn = bodyEl.querySelector('#btn-adm-m3d-tts-en');

  introInput?.addEventListener('input', () => {
    if (countEl) countEl.textContent = `${String(introInput.value || '').length} karakter`;
  });
  introEnInput?.addEventListener('input', () => {
    if (countEnEl) countEnEl.textContent = `${String(introEnInput.value || '').length} karakter`;
  });

  const resetAllTtsButtons = () => {
    if (ttsBtnId) {
      ttsBtnId.dataset.testing = '0';
      ttsBtnId.innerHTML = `${createIcon('volume')}<span>Uji Audio ID</span>`;
    }
    if (ttsBtnEn) {
      ttsBtnEn.dataset.testing = '0';
      ttsBtnEn.innerHTML = `${createIcon('volume')}<span>Uji Audio EN</span>`;
    }
  };

  bindAdminAudioTester({
    buttonEl: ttsBtnId,
    audioInputEl: audioSelect,
    titleInputEl: titleInput,
    introInputEl: introInput,
    speechLang: 'id-ID',
    idleLabel: 'Uji Audio ID',
    onResetAll: resetAllTtsButtons
  });
  bindAdminAudioTester({
    buttonEl: ttsBtnEn,
    audioInputEl: audioEnInput,
    titleInputEl: titleEnInput,
    introInputEl: introEnInput,
    speechLang: 'en-US',
    idleLabel: 'Uji Audio EN',
    onResetAll: resetAllTtsButtons
  });

  const delBtn = bodyEl.querySelector('#btn-delete-model3d');
  let deleteArmed = false;
  delBtn?.addEventListener('click', async () => {
    if (!model) return;
    if (!deleteArmed) {
      deleteArmed = true;
      delBtn.textContent = 'Konfirmasi Hapus?';
      playSfx('click');
      return;
    }
    if (delBtn instanceof HTMLButtonElement) delBtn.disabled = true;
    try {
      stopSpeech();
      await adminDeleteModel3d(model.id);
      await syncPortalAfterSave(onUpdated);
      playSfx('success');
      showToast('Koleksi Model 3D dihapus.', 'success');
      closeModal();
    } catch (err) {
      playSfx('error');
      showToast(err?.message || 'Gagal menghapus model 3D.', 'error');
      if (delBtn instanceof HTMLButtonElement) delBtn.disabled = false;
    }
  });

  bodyEl.querySelector('#admin-model3d-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const saveBtn = bodyEl.querySelector('#btn-save-model3d');
    if (saveBtn instanceof HTMLButtonElement) saveBtn.disabled = true;

    try {
      stopSpeech();
      const payload = {
        title: titleInput?.value || '',
        title_en: titleEnInput?.value || '',
        category: bodyEl.querySelector('#adm-m3d-cat')?.value || 'Budaya Gresik',
        category_en: bodyEl.querySelector('#adm-m3d-cat-en')?.value || '',
        sort_order: Number(bodyEl.querySelector('#adm-m3d-order')?.value || nextSortOrder),
        model_path: bodyEl.querySelector('#adm-m3d-path')?.value || activeModelPath,
        placeholder_url: bodyEl.querySelector('#adm-m3d-poster')?.value || activePosterPath,
        audio_path: String(audioSelect?.value || '').trim(),
        audio_path_en: String(audioEnInput?.value || '').trim(),
        introduction: introInput?.value || '',
        introduction_en: introEnInput?.value || '',
        is_active: Boolean(bodyEl.querySelector('#adm-m3d-active')?.checked)
      };

      if (isNew) await adminCreateModel3d(payload);
      else await adminSaveModel3d(model.id, payload);

      await syncPortalAfterSave(onUpdated);
      playSfx('success');
      showToast(isNew ? 'Koleksi Model 3D ditambahkan.' : 'Konten ID & EN Model 3D diperbarui.', 'success');
      closeModal();
    } catch (err) {
      playSfx('error');
      showToast(err?.message || 'Gagal menyimpan model 3D.', 'error');
      if (saveBtn instanceof HTMLButtonElement) saveBtn.disabled = false;
    }
  });
}
