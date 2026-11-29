/**
 * Modal Halaman QR Portal & Generator PNG Berlogo — e-SIPENA SMAN 1 Sidayu
 * Menghasilkan QR Code EC Level H berlogo SMA Negeri 1 Sidayu di tengah, siap scan dan unduh PNG.
 */

import { playSfx } from './audio.js';
import { renderQrToCanvas } from './qr-helper.js';
import { createIcon, escapeHtml, getPortalBaseUrl, openModal, showToast } from './ui-utils.js';

const SCHOOL_LOGO_PATH = 'assets/images/logo-smansi.webp';
let cachedLogoPromise = null;

function loadSchoolLogoImage() {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedLogoPromise) return cachedLogoPromise;
  cachedLogoPromise = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedLogoPromise = null;
      resolve(null);
    };
    img.src = SCHOOL_LOGO_PATH;
  });
  return cachedLogoPromise;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Menggambar QR Code EC Level H dengan lambang SMA Negeri 1 Sidayu tepat di tengah.
 * @param {HTMLCanvasElement} canvas
 * @param {string} url
 * @param {{ pixelSize?: number, title?: string, subtitle?: string }} [options]
 */
export async function renderBrandedQrToCanvas(canvas, url, options = {}) {
  const meta = renderQrToCanvas(canvas, url, {
    pixelSize: options.pixelSize || 680,
    quietZone: 4,
    ecLevel: 'H',
    darkColor: '#0f294a',
    lightColor: '#ffffff',
    title: options.title || '',
    subtitle: options.subtitle || ''
  });
  if (!meta) return;

  const logoImg = await loadSchoolLogoImage();
  if (!logoImg || (!canvas.isConnected && !options.allowDetached)) {
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const innerPx = meta.qrSize * meta.scale;
  const ratio = meta.ecLevel === 'H' ? 0.21 : 0.14;
  const boxSize = Math.round(innerPx * ratio);
  const boxX = Math.round((meta.qrWidth - boxSize) / 2);
  const boxY = Math.round((meta.qrWidth - boxSize) / 2);
  const radius = Math.round(boxSize * 0.18);

  ctx.save();
  drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, meta.scale * 0.25);
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  const pad = Math.max(4, Math.round(boxSize * 0.13));
  const targetBox = boxSize - pad * 2;
  const naturalW = logoImg.naturalWidth || targetBox;
  const naturalH = logoImg.naturalHeight || targetBox;
  const aspect = naturalW / naturalH;
  const drawW = aspect >= 1 ? targetBox : Math.round(targetBox * aspect);
  const drawH = aspect >= 1 ? Math.round(targetBox / aspect) : targetBox;
  const drawX = Math.round(boxX + (boxSize - drawW) / 2);
  const drawY = Math.round(boxY + (boxSize - drawH) / 2);
  ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  ctx.restore();
}

/**
 * Mengunduh QR Code berlogo SMA Negeri 1 Sidayu dalam format PNG resolusi tinggi.
 * @param {{ url: string, filename: string, title: string, subtitle?: string }} target
 */
export async function downloadBrandedQrPng(target) {
  const canvas = document.createElement('canvas');
  await renderBrandedQrToCanvas(canvas, target.url, {
    pixelSize: 780,
    title: target.title,
    subtitle: target.subtitle || target.url,
    allowDetached: true
  });
  const safeName = String(target.filename || 'qr-esipena.png').replace(/[^a-z0-9._-]/gi, '-');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = safeName.endsWith('.png') ? safeName : `${safeName}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function copyTextSafe(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

function buildQrTargets(baseUrl, books = []) {
  const cleanBase = String(baseUrl || 'https://e-sipena.pages.dev').replace(/\/+$/, '');
  const presets = [
    { key: 'portal', label: 'Portal Utama e-SIPENA', title: 'Portal Literasi e-SIPENA', url: `${cleanBase}/`, filename: 'qr-esipena-portal.png' },
    { key: 'pameran-3d', label: 'Pameran 3D & AR Gresik', title: 'Pameran 3D & AR Gresik', url: `${cleanBase}/pameran-3d`, filename: 'qr-esipena-pameran-3d.png' },
    { key: 'cerita-gresik', label: 'Cerita Gresik (Video)', title: 'Cerita Gresik — e-SIPENA', url: `${cleanBase}/cerita-gresik`, filename: 'qr-esipena-cerita-gresik.png' },
    { key: 'mading', label: 'Mading Digital', title: 'Mading Digital — e-SIPENA', url: `${cleanBase}/mading`, filename: 'qr-esipena-mading.png' },
    { key: 'kirim', label: 'Kirim Karya Siswa & Guru', title: 'Kirim Karya — e-SIPENA', url: `${cleanBase}/kirim`, filename: 'qr-esipena-kirim-karya.png' },
    { key: 'qr', label: 'Halaman QR Khusus (/qr)', title: 'Halaman QR e-SIPENA', url: `${cleanBase}/qr`, filename: 'qr-esipena-halaman-qr.png' }
  ];
  const bookItems = (Array.isArray(books) ? books : [])
    .filter((b) => b && (b.slug || b.id))
    .map((b) => {
      const slug = String(b.slug || b.id).trim();
      return {
        key: `book:${slug}`,
        label: b.title || slug,
        title: b.title || 'Karya e-SIPENA',
        url: `${cleanBase}/?book=${encodeURIComponent(slug)}`,
        filename: `qr-${slug}.png`
      };
    });
  return { presets, bookItems, all: [...presets, ...bookItems], qrPageUrl: `${cleanBase}/qr` };
}

/**
 * Membuka modal QR Code khusus e-SIPENA berlogo SMA Negeri 1 Sidayu dengan fitur unduh PNG.
 * @param {{ siteSettings?: Record<string, any>, books?: any[] }} [options]
 */
export function openPortalQrModal({ siteSettings = {}, books = [] } = {}) {
  const baseUrl = getPortalBaseUrl(siteSettings);
  const { presets, bookItems, all, qrPageUrl } = buildQrTargets(baseUrl, books);
  let activeTarget = presets[0];

  const bodyEl = openModal({
    title: 'QR Code Portal e-SIPENA',
    html: `
      <div class="qr-portal-shell">
        <label class="form-field qr-target-field" for="qr-target-select">
          <span>Tujuan Pemindaian QR Code</span>
          <select id="qr-target-select">
            ${presets.map((item) => `<option value="${escapeHtml(item.key)}">${escapeHtml(item.label)}</option>`).join('')}
            ${bookItems.length ? `<optgroup label="Koleksi Karya">${bookItems.map((item) => `<option value="${escapeHtml(item.key)}">${escapeHtml(item.label)}</option>`).join('')}</optgroup>` : ''}
          </select>
        </label>

        <div class="qr-stage-card">
          <canvas id="qr-portal-canvas" class="qr-portal-canvas" aria-label="Kode QR e-SIPENA berlogo SMA Negeri 1 Sidayu"></canvas>
          <p id="qr-portal-target-title" class="qr-portal-target-title">${escapeHtml(activeTarget.title)}</p>
          <code id="qr-portal-url-code" class="code-chip qr-portal-url-chip">${escapeHtml(activeTarget.url)}</code>
          <p class="qr-portal-hint">Pindai dengan kamera ponsel untuk membuka langsung tanpa mengetik alamat.</p>
        </div>

        <div class="qr-portal-actions">
          <button type="button" id="btn-qr-download" class="primary-btn inline-action-btn" data-autofocus>
            ${createIcon('download')}<span>Unduh QR (PNG)</span>
          </button>
          <button type="button" id="btn-qr-copy" class="secondary-btn inline-action-btn">
            <span>Salin Tautan</span>
          </button>
        </div>

        <div class="qr-page-share-bar">
          <span>Halaman khusus QR:</span>
          <code class="code-chip">${escapeHtml(qrPageUrl)}</code>
          <button type="button" id="btn-qr-copy-page" class="secondary-btn">Salin Link QR</button>
        </div>
      </div>
    `
  });

  if (!bodyEl) return;

  const canvas = bodyEl.querySelector('#qr-portal-canvas');
  const selectEl = bodyEl.querySelector('#qr-target-select');
  const titleEl = bodyEl.querySelector('#qr-portal-target-title');
  const urlEl = bodyEl.querySelector('#qr-portal-url-code');
  const dlBtn = bodyEl.querySelector('#btn-qr-download');

  const refreshPreview = async () => {
    if (titleEl) titleEl.textContent = activeTarget.title;
    if (urlEl) urlEl.textContent = activeTarget.url;
    if (canvas instanceof HTMLCanvasElement) {
      await renderBrandedQrToCanvas(canvas, activeTarget.url, { pixelSize: 640 });
    }
  };

  refreshPreview();

  selectEl?.addEventListener('change', () => {
    const picked = all.find((item) => item.key === selectEl.value);
    if (!picked) return;
    playSfx('click');
    activeTarget = picked;
    refreshPreview();
  });

  dlBtn?.addEventListener('click', async () => {
    if (dlBtn instanceof HTMLButtonElement) dlBtn.disabled = true;
    try {
      playSfx('pop');
      await downloadBrandedQrPng(activeTarget);
      playSfx('success');
      showToast(`QR Code ${activeTarget.title} diunduh.`, 'success');
    } catch {
      playSfx('error');
      showToast('Gagal mengunduh gambar QR Code.', 'error');
    } finally {
      if (dlBtn instanceof HTMLButtonElement) dlBtn.disabled = false;
    }
  });

  bodyEl.querySelector('#btn-qr-copy')?.addEventListener('click', async () => {
    try {
      await copyTextSafe(activeTarget.url);
      playSfx('success');
      showToast('Tautan tujuan QR disalin.', 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  });

  bodyEl.querySelector('#btn-qr-copy-page')?.addEventListener('click', async () => {
    try {
      await copyTextSafe(qrPageUrl);
      playSfx('success');
      showToast('Tautan halaman QR khusus disalin.', 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  });
}
