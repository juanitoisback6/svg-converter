/**
 * App: Quitar Fondo y Convertir a SVG
 * Usa @imgly/background-removal para quitar fondos e incrusta imágenes en SVG
 */

// Estado de la aplicación
let originalBlob = null;
let processedPngBlob = null;  // PNG sin fondo (después de quitar fondo)
let currentSvgBlob = null;   // SVG generado (después de convertir)
let originalImageUrl = null;
let resultImageUrl = null;

// Elementos DOM
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const dropContent = document.getElementById('dropContent');
const workspace = document.getElementById('workspace');
const originalPreview = document.getElementById('originalPreview');
const resultPreview = document.getElementById('resultPreview');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const resultContainer = document.getElementById('resultContainer');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const removeBgBtn = document.getElementById('removeBgBtn');
const toSvgBtn = document.getElementById('toSvgBtn');
const downloads = document.getElementById('downloads');
const downloadPngBtn = document.getElementById('downloadPngBtn');
const downloadSvgBtn = document.getElementById('downloadSvgBtn');
const errorToast = document.getElementById('errorToast');

// Inicialización
function init() {
  setupDropZone();
  setupButtons();
}

// Zona de arrastre y selección de archivo
function setupDropZone() {
  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length) handleFile(files[0]);
  });

  fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    if (files.length) handleFile(files[0]);
  });
}

function handleFile(file) {
  const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    showError('Formato no soportado. Usa PNG, JPG o WebP.');
    return;
  }

  originalBlob = file;
  processedPngBlob = null;
  currentSvgBlob = null;

  // Liberar URLs anteriores
  if (originalImageUrl) URL.revokeObjectURL(originalImageUrl);
  if (resultImageUrl) URL.revokeObjectURL(resultImageUrl);

  originalImageUrl = URL.createObjectURL(originalBlob);
  originalPreview.src = originalImageUrl;
  originalPreview.hidden = false;

  resultPreview.hidden = true;
  resultPlaceholder.hidden = false;
  resultPlaceholder.textContent = 'El resultado aparecerá aquí';

  removeBgBtn.disabled = false;
  toSvgBtn.disabled = false;
  downloads.hidden = true;

  workspace.hidden = false;
}

// Botones de acción
function setupButtons() {
  removeBgBtn.addEventListener('click', handleRemoveBackground);
  toSvgBtn.addEventListener('click', handleConvertToSvg);
  downloadPngBtn.addEventListener('click', handleDownloadPng);
  downloadSvgBtn.addEventListener('click', handleDownloadSvg);
}

async function handleRemoveBackground() {
  if (!originalBlob) return;

  removeBgBtn.textContent = 'Procesando...';
  removeBgBtn.disabled = true;
  toSvgBtn.disabled = true;
  progressContainer.hidden = false;
  progressFill.style.width = '0%';
  progressText.textContent = 'Cargando modelo...';

  try {
    const { removeBackground } = await import('https://esm.sh/@imgly/background-removal@1');

    const blob = await removeBackground(originalImageUrl || originalBlob, {
      model: 'small',
      progress: (key, current, total) => {
        const pct = total > 0 ? Math.round((current / total) * 100) : 0;
        progressFill.style.width = `${pct}%`;
        progressText.textContent = key ? `Descargando ${key}... ${current}/${total}` : 'Procesando...';
      }
    });

    processedPngBlob = blob;
    currentSvgBlob = null;
    if (resultImageUrl) URL.revokeObjectURL(resultImageUrl);
    resultImageUrl = URL.createObjectURL(blob);

    resultPreview.src = resultImageUrl;
    resultPreview.hidden = false;
    resultPlaceholder.hidden = true;

    downloads.hidden = false;
    downloadPngBtn.disabled = false;
    downloadSvgBtn.disabled = false;
  } catch (err) {
    console.error(err);
    showError('Error al quitar el fondo: ' + (err.message || 'Error desconocido'));
  } finally {
    progressContainer.hidden = true;
    removeBgBtn.textContent = 'Quitar fondo';
    removeBgBtn.disabled = false;
    toSvgBtn.disabled = false;
  }
}

function handleConvertToSvg() {
  const blob = processedPngBlob || originalBlob;
  if (!blob) return;

  const originalText = toSvgBtn.textContent;
  toSvgBtn.textContent = 'Convirtiendo...';
  toSvgBtn.disabled = true;

  imageToSVG(blob).then((svgString) => {
    const blobSvg = new Blob([svgString], { type: 'image/svg+xml' });
    currentSvgBlob = blobSvg;
    const url = URL.createObjectURL(blobSvg);

    resultPreview.src = url;
    resultPreview.hidden = false;
    resultPlaceholder.hidden = true;

    if (resultImageUrl) URL.revokeObjectURL(resultImageUrl);
    resultImageUrl = url;

    downloads.hidden = false;
    downloadPngBtn.disabled = false;
    downloadSvgBtn.disabled = false;
  }).catch((err) => {
    console.error(err);
    showError('Error al convertir a SVG');
  }).finally(() => {
    toSvgBtn.textContent = 'Convertir a SVG';
    toSvgBtn.disabled = false;
  });
}

function imageToSVG(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = blob instanceof Blob ? URL.createObjectURL(blob) : blob;

    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result;
        const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <image href="${base64}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>
</svg>`;
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
        resolve(svg);
      };
      reader.onerror = () => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
        reject(new Error('Error leyendo imagen'));
      };
      reader.readAsDataURL(blob);
    };

    img.onerror = () => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      reject(new Error('Error cargando imagen'));
    };
    img.src = url;
  });
}

function handleDownloadPng() {
  const blob = processedPngBlob || originalBlob;
  if (!blob || !(blob instanceof Blob)) return;

  const ext = blob.type === 'image/png' ? 'png' : 'jpg';
  const filename = processedPngBlob ? 'imagen-sin-fondo.png' : `imagen.${ext}`;

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function handleDownloadSvg() {
  if (currentSvgBlob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(currentSvgBlob);
    a.download = 'imagen.svg';
    a.click();
    URL.revokeObjectURL(a.href);
    return;
  }

  const blob = processedPngBlob || originalBlob;
  if (!blob) return;

  imageToSVG(blob).then((svgString) => {
    const blobSvg = new Blob([svgString], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blobSvg);
    a.download = 'imagen.svg';
    a.click();
    URL.revokeObjectURL(a.href);
  }).catch((err) => {
    showError('Error al generar SVG');
  });
}

function showError(message) {
  errorToast.textContent = message;
  errorToast.hidden = false;
  errorToast.classList.add('visible');

  setTimeout(() => {
    errorToast.classList.remove('visible');
    setTimeout(() => {
      errorToast.hidden = true;
    }, 300);
  }, 4000);
}

init();
