/* ============================================
   MULTIVERSO — app.js
   API: http://localhost:3000/api/universos
============================================ */

const API_URL = 'http://localhost:3000/api/universos';

// ─── DOM refs ───────────────────────────────
const gridContainer  = document.getElementById('gridContainer');
const skeletonWrap   = document.getElementById('skeletonWrap');
const emptyState     = document.getElementById('emptyState');
const errorState     = document.getElementById('errorState');
const errorMsg       = document.getElementById('errorMsg');
const universoCount  = document.getElementById('universoCount');

const btnOpenModal   = document.getElementById('btnOpenModal');
const btnCloseModal  = document.getElementById('btnCloseModal');
const btnCancel      = document.getElementById('btnCancel');
const btnRefresh     = document.getElementById('btnRefresh');
const modalOverlay   = document.getElementById('modalOverlay');

const inputNombre    = document.getElementById('inputNombre');
const inputImagen    = document.getElementById('inputImagen');
const inputGenero    = document.getElementById('inputGenero');
const inputDescripcion = document.getElementById('inputDescripcion');
const imgPreview     = document.getElementById('imgPreview');
const imgPreviewWrap = imgPreview.parentElement;

const btnSubmit      = document.getElementById('btnSubmit');
const btnSubmitLabel = document.getElementById('btnSubmitLabel');
const spinner        = document.getElementById('spinner');
const formFeedback   = document.getElementById('formFeedback');

// ─── Cargar universos ────────────────────────
async function loadUniversos() {
  clearStates();
  skeletonWrap.classList.remove('hidden');
  emptyState.classList.add('hidden');
  errorState.classList.add('hidden');

  // Remover cards anteriores (excepto skeleton)
  gridContainer.querySelectorAll('.card').forEach(c => c.remove());

  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status} — ${res.statusText}`);

    const data = await res.json();

    // Soportar respuesta directa como array o envuelta en { data: [...] }
    const universos = Array.isArray(data) ? data : (data.data ?? data.universos ?? []);

    skeletonWrap.classList.add('hidden');

    if (!universos.length) {
      emptyState.classList.remove('hidden');
      universoCount.textContent = '0';
      return;
    }

    universoCount.textContent = universos.length;

    universos.forEach((u, i) => {
      const card = buildCard(u, i);
      gridContainer.appendChild(card);
    });

  } catch (err) {
    skeletonWrap.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorMsg.textContent = err.message.includes('Failed to fetch')
      ? 'No se pudo conectar. Verificá que el servidor esté corriendo en localhost:3000.'
      : err.message;
  }
}

// ─── Construir card ──────────────────────────
function buildCard(u, index) {
  const card = document.createElement('article');
  card.className = 'card';
  card.style.animationDelay = `${index * 60}ms`;

  // Imagen o fallback emoji
  const imgHtml = u.imagen
    ? `<img class="card-img" src="${escHtml(u.imagen)}" alt="${escHtml(u.nombre ?? '')}"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
       <div class="card-img-fallback" style="display:none;">🌌</div>`
    : `<div class="card-img-fallback">🌌</div>`;

  const genreHtml = u.genero
    ? `<span class="card-genre">${escHtml(u.genero)}</span>`
    : '';

  const idHtml = u.id || u._id
    ? `<span class="card-id">ID: ${escHtml(String(u.id ?? u._id))}</span>`
    : '';

  const desc = u.descripcion
    ? `<p class="card-desc">${escHtml(u.descripcion)}</p>`
    : `<p class="card-desc" style="opacity:0.4;font-style:italic;">Sin descripción.</p>`;

  card.innerHTML = `
    <div class="card-img-wrap">
      ${imgHtml}
      ${genreHtml}
    </div>
    <div class="card-body">
      <h2 class="card-name">${escHtml(u.nombre ?? 'Sin nombre')}</h2>
      ${desc}
    </div>
    <div class="card-footer">
      ${idHtml}
    </div>
  `;

  return card;
}

// ─── Crear universo ──────────────────────────
async function crearUniverso() {
  const nombre      = inputNombre.value.trim();
  const imagen      = inputImagen.value.trim();
  const genero      = inputGenero.value.trim();
  const descripcion = inputDescripcion.value.trim();

  if (!nombre) {
    showFeedback('El nombre es obligatorio.', 'error');
    inputNombre.focus();
    return;
  }

  setLoading(true);
  hideFeedback();

  const body = { nombre, imagen, descripcion, genero };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message ?? `HTTP ${res.status}`);
    }

    showFeedback(`✦ "${nombre}" creado con éxito.`, 'success');
    resetForm();

    // Cerrar modal tras breve delay y recargar
    setTimeout(() => {
      closeModal();
      loadUniversos();
    }, 1400);

  } catch (err) {
    showFeedback(`Error: ${err.message}`, 'error');
  } finally {
    setLoading(false);
  }
}

// ─── Modal ───────────────────────────────────
function openModal() {
  modalOverlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  inputNombre.focus();
}
function closeModal() {
  modalOverlay.classList.add('hidden');
  document.body.style.overflow = '';
  resetForm();
}

function resetForm() {
  [inputNombre, inputImagen, inputGenero, inputDescripcion].forEach(i => i.value = '');
  imgPreview.src = '';
  imgPreview.classList.add('hidden');
  imgPreviewWrap.classList.remove('active');
  hideFeedback();
}

// ─── Image preview al escribir URL ───────────
let previewDebounce;
inputImagen.addEventListener('input', () => {
  clearTimeout(previewDebounce);
  previewDebounce = setTimeout(() => {
    const url = inputImagen.value.trim();
    if (url) {
      imgPreview.src = url;
      imgPreview.onload = () => {
        imgPreview.classList.remove('hidden');
        imgPreviewWrap.classList.add('active');
      };
      imgPreview.onerror = () => {
        imgPreview.classList.add('hidden');
        imgPreviewWrap.classList.remove('active');
      };
    } else {
      imgPreview.classList.add('hidden');
      imgPreviewWrap.classList.remove('active');
    }
  }, 500);
});

// ─── Feedback helpers ─────────────────────────
function showFeedback(msg, type) {
  formFeedback.textContent = msg;
  formFeedback.className = `form-feedback ${type}`;
  formFeedback.classList.remove('hidden');
}
function hideFeedback() {
  formFeedback.classList.add('hidden');
  formFeedback.className = 'form-feedback hidden';
}

function setLoading(on) {
  btnSubmit.disabled = on;
  spinner.classList.toggle('hidden', !on);
  btnSubmitLabel.textContent = on ? 'Creando...' : 'Crear Universo';
}

function clearStates() {
  emptyState.classList.add('hidden');
  errorState.classList.add('hidden');
}

// ─── Escape HTML ─────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Event listeners ──────────────────────────
btnOpenModal.addEventListener('click', openModal);
btnCloseModal.addEventListener('click', closeModal);
btnCancel.addEventListener('click', closeModal);
btnRefresh.addEventListener('click', loadUniversos);
btnSubmit.addEventListener('click', crearUniverso);

// Cerrar al hacer click fuera del modal
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// Cerrar con Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalOverlay.classList.contains('hidden')) closeModal();
});

// Enviar con Enter en el formulario
[inputNombre, inputImagen, inputGenero].forEach(input => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') crearUniverso();
  });
});

// ─── Init ─────────────────────────────────────
loadUniversos();
