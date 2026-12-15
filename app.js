let userState = {
    watched: {},      // { [id]: true }
    ratings: {},      // { [id]: 1..5 }
    notes: {},        // { [id]: "string" }
    collapsed: {},    // { [sectionId]: true }
    customTitles: []  // Array di titoli aggiunti dall'utente
};

let uiState = {
    viewMode: 'category',   // 'category' | 'timeline' | 'release'
    search: '',
    format: 'all',          // 'all' | 'M' | 'S' | 'SP' | 'A'
    status: 'all',          // 'all' | 'watched' | 'unwatched'
    doomsdayOnly: false,
    customOnly: false,
    expandedItems: {},      // { [id]: true }
    confirmDeleteId: null,
    pendingConfirm: null
};

function getAllTitles() {
    return [...CATALOG, ...(userState.customTitles || [])];
}

function loadState() {
    try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        const parsed = JSON.parse(raw);
        userState.watched = parsed.watched || {};
        userState.ratings = parsed.ratings || {};
        userState.notes = parsed.notes || {};
        userState.collapsed = parsed.collapsed || {};
        userState.customTitles = Array.isArray(parsed.customTitles) ? parsed.customTitles : [];
    } else {
        // Primo avvio: pre-compila i titoli già visti
        INITIAL_WATCHED_IDS.forEach(id => { userState.watched[id] = true; });
        saveState();
    }
    } catch (e) {
    INITIAL_WATCHED_IDS.forEach(id => { userState.watched[id] = true; });
    }
}

function saveState() {
    try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch (e) {
    showToast('Errore nel salvataggio locale');
    }
}

/*************************************************************************
 * 3B. GENERAZIONE ICONA PWA & MANIFEST DINAMICO
 *************************************************************************/
let generatedIcon512 = '';
let generatedIcon180 = '';

function drawPwaIcon(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Sfondo radiale cosmico scuro
    const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.35, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
    bgGrad.addColorStop(0, '#1e1638');
    bgGrad.addColorStop(0.55, '#0f1222');
    bgGrad.addColorStop(1, '#0b0c14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Bagliore multiversale morbido
    const glow = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.1, size * 0.5, size * 0.5, size * 0.45);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    glow.addColorStop(0.6, 'rgba(226, 54, 54, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Anello portale multiversale sfumato rosso -> ciano -> viola
    const ringGrad = ctx.createLinearGradient(size * 0.15, size * 0.15, size * 0.85, size * 0.85);
    ringGrad.addColorStop(0, '#E23636');
    ringGrad.addColorStop(0.5, '#38BDF8');
    ringGrad.addColorStop(1, '#C084FC');

    ctx.save();
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.38, 0, Math.PI * 2);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = size * 0.042;
    ctx.shadowColor = 'rgba(56, 189, 248, 0.65)';
    ctx.shadowBlur = size * 0.06;
    ctx.stroke();
    ctx.restore();

    // Grande "M" geometrica audace al centro
    ctx.save();
    const mGrad = ctx.createLinearGradient(size * 0.25, size * 0.28, size * 0.75, size * 0.75);
    mGrad.addColorStop(0, '#ffffff');
    mGrad.addColorStop(0.5, '#f8fafc');
    mGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = mGrad;
    ctx.shadowColor = 'rgba(226, 54, 54, 0.55)';
    ctx.shadowBlur = size * 0.05;

    const left = size * 0.27;
    const right = size * 0.73;
    const top = size * 0.30;
    const bottom = size * 0.70;
    const thick = size * 0.095;
    const midX = size * 0.5;
    const midY = size * 0.54;

    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top);
    ctx.lineTo(left + thick, top);
    ctx.lineTo(midX, midY - thick * 0.45);
    ctx.lineTo(right - thick, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right - thick, bottom);
    ctx.lineTo(right - thick, top + thick * 1.45);
    ctx.lineTo(midX, midY + thick * 0.65);
    ctx.lineTo(left + thick, top + thick * 1.45);
    ctx.lineTo(left + thick, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    return canvas.toDataURL('image/png');
}

function initPwaAssets() {
    try {
    generatedIcon512 = drawPwaIcon(512);
    generatedIcon180 = drawPwaIcon(180);

    const appleLink = document.getElementById('appleTouchIcon');
    const pngLink = document.getElementById('pngIcon');
    const previewImg = document.getElementById('pwaIconPreview');
    if (appleLink) appleLink.href = generatedIcon180;
    if (pngLink) pngLink.href = generatedIcon512;
    if (previewImg) previewImg.src = generatedIcon180;

    // Manifest dinamico via Blob URL (funziona subito zero-config)
    const manifestObj = {
        name: 'Marvel Multiverse Tracker',
        short_name: 'Marvel Tracker',
        description: 'La checklist completa del Multiverso Marvel aggiornata al 2026.',
        start_url: './',
        display: 'standalone',
        background_color: '#0b0c14',
        theme_color: '#0b0c14',
        icons: [
        { src: generatedIcon180, sizes: '180x180', type: 'image/png' },
        { src: generatedIcon512, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
    };
    const blob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(blob);
    const manifestLink = document.getElementById('pwaManifest');
    if (manifestLink) manifestLink.href = manifestUrl;
    } catch (e) {
    // Fallback silenzioso su SVG inline
    }
}

/*************************************************************************
 * 4. UTILITY & FORMATTING
 *************************************************************************/
function formatMinutes(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

function formatHoursShort(mins) {
    const h = Math.round(mins / 60);
    return `${h}h`;
}

function getSectionMeta(sectionId) {
    return SECTIONS.find(s => s.id === sectionId) || SECTIONS[0];
}

let toastTimer;
function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('opacity-0', 'translate-y-3', 'pointer-events-none');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-3', 'pointer-events-none');
    }, 2400);
}

/*************************************************************************
 * 5. CALCOLO STATISTICHE GLOBALI & FILTRAGGIO
 *************************************************************************/
function updateGlobalStats() {
    const all = getAllTitles();
    const total = all.length;
    let watchedCount = 0;
    let totalMins = 0;
    let watchedMins = 0;

    for (const item of all) {
    totalMins += (Number(item.duration) || 0);
    if (userState.watched[item.id]) {
        watchedCount++;
        watchedMins += (Number(item.duration) || 0);
    }
    }

    const pct = total ? Math.round((watchedCount / total) * 100) : 0;
    document.getElementById('headerTotalBadge').textContent = `Aggiornato a Dicembre 2026 • ${total} Titoli`;
    document.getElementById('globalPercent').textContent = `${pct}%`;
    document.getElementById('globalWatchedCount').textContent = watchedCount;
    document.getElementById('globalTotalCount').textContent = total;
    document.getElementById('globalWatchedHours').textContent = formatHoursShort(watchedMins);
    document.getElementById('globalTotalHours').textContent = formatHoursShort(totalMins);
    document.getElementById('globalProgressBar').style.width = `${pct}%`;
}

function getFilteredItems() {
    const q = uiState.search.trim().toLowerCase();
    return getAllTitles().filter(item => {
    if (uiState.doomsdayOnly && !item.isDoomsdayKey) return false;
    if (uiState.customOnly && !item.isCustom) return false;
    if (uiState.format !== 'all' && item.type !== uiState.format) return false;
    const isW = !!userState.watched[item.id];
    if (uiState.status === 'watched' && !isW) return false;
    if (uiState.status === 'unwatched' && isW) return false;

    if (q) {
        const hay = `${item.title} ${item.year} ${item.universe} ${item.timelineLabel} ${item.desc} ${item.subPhase || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
    }
    return true;
    });
}

/*************************************************************************
 * 6. RENDERING UI
 *************************************************************************/
function renderItemRow(item, accentColor) {
    const isWatched = !!userState.watched[item.id];
    const isExpanded = !!uiState.expandedItems[item.id];
    const rating = userState.ratings[item.id] || 0;
    const note = userState.notes[item.id] || '';
    const fmt = FORMAT_META[item.type] || FORMAT_META.M;
    const durText = item.episodes ? `${item.episodes} • ~${formatMinutes(item.duration)}` : formatMinutes(item.duration);
    const isConfirmingDel = uiState.confirmDeleteId === String(item.id);

    const starsHtml = [1, 2, 3, 4, 5].map(n => `
    <button type="button" data-action="rate" data-id="${item.id}" data-star="${n}" class="star-btn text-lg leading-none ${n <= rating ? 'text-amber-400' : 'text-slate-600 hover:text-amber-300'}" aria-label="${n} stelle">★</button>
    `).join('');

    return `
    <div class="group rounded-xl transition-colors ${isWatched ? 'bg-white/[0.03]' : 'bg-white/[0.015] hover:bg-white/[0.04]'} border border-white/[0.06]" data-item-card="${item.id}">
        <div class="flex items-start sm:items-center gap-3 p-3">
        <!-- Checkbox -->
        <input
            type="checkbox"
            class="custom-check mt-0.5 sm:mt-0"
            style="--accent-color: ${accentColor}"
            data-action="toggle-watch"
            data-id="${item.id}"
            ${isWatched ? 'checked' : ''}
            aria-label="Segna ${item.title} come visto"
        />

        <!-- Main clickable info -->
        <div class="flex-1 min-w-0 cursor-pointer select-none" data-action="toggle-detail" data-id="${item.id}">
            <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-sm sm:text-[15px] font-semibold leading-snug ${isWatched ? 'line-through text-slate-400' : 'text-slate-100'}">
                ${item.title}
            </span>
            <span class="text-xs font-medium text-slate-400">(${item.year})</span>
            ${item.isDoomsdayKey ? `<span class="doomsday-badge px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase">🔥 Doomsday</span>` : ''}
            ${item.isCustom ? `<span class="custom-badge px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase">✨ Custom</span>` : ''}
            </div>

            <!-- Meta badges -->
            <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${fmt.classes}">[${fmt.label}]</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/5 text-slate-300 border border-white/10">${durText}</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800/80 text-slate-300 border border-white/5">${item.universe || 'Multiverso'}</span>
            ${rating > 0 ? `<span class="text-[11px] font-bold text-amber-400 ml-0.5">★ ${rating}/5</span>` : ''}
            ${note ? `<span class="text-[10px] text-sky-400" title="Ha note personali">📝</span>` : ''}
            </div>
        </div>

        <!-- Expand chevron -->
        <button type="button" data-action="toggle-detail" data-id="${item.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0" aria-label="Dettagli">
            <svg class="w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-sky-400' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
        </button>
        </div>

        <!-- Inline Detail Panel -->
        ${isExpanded ? `
        <div class="detail-panel px-3.5 pb-3.5 pt-2 border-t border-white/[0.06] bg-black/25 rounded-b-xl space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="text-slate-400">
                ⏳ Collocazione temporale: <strong class="text-slate-200">${item.timelineLabel || item.year}</strong>
            </span>
            <div class="flex items-center gap-1">
                <span class="text-slate-400 mr-1">Voto:</span>
                ${starsHtml}
            </div>
            </div>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${item.desc || 'Nessuna sinossi inserita.'}</p>
            <div>
            <textarea
                rows="2"
                data-action="edit-note"
                data-id="${item.id}"
                placeholder="Aggiungi una nota personale (salvata automaticamente)..."
                class="w-full p-2.5 rounded-lg bg-slate-950/70 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-400/60 transition"
            >${note.replace(/</g, '&lt;')}</textarea>
            </div>
            ${item.isCustom ? `
            <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button type="button" data-action="edit-custom" data-id="${item.id}" class="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition">
                ✏️ Modifica
                </button>
                ${isConfirmingDel ? `
                <button type="button" data-action="confirm-delete-custom" data-id="${item.id}" class="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-500 transition">
                    ⚠️ Conferma eliminazione
                </button>
                <button type="button" data-action="cancel-delete-custom" class="px-2.5 py-1.5 rounded-lg bg-white/10 text-slate-300 text-xs font-semibold hover:bg-white/20 transition">
                    Annulla
                </button>
                ` : `
                <button type="button" data-action="ask-delete-custom" data-id="${item.id}" class="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-400/30 text-red-300 text-xs font-semibold hover:bg-red-500/25 transition">
                    🗑️ Elimina
                </button>
                `}
            </div>
            ` : ''}
        </div>
        ` : ''}
    </div>
    `;
}

function renderCategoryView(items) {
    let html = '';
    const allTitles = getAllTitles();
    for (const sec of SECTIONS) {
    const secItems = items.filter(i => i.section === sec.id);
    if (secItems.length === 0) continue;

    // Calculate section progress over ALL items (catalog + custom) in this section
    const allSecItems = allTitles.filter(i => i.section === sec.id);
    const watchedInSec = allSecItems.filter(i => userState.watched[i.id]).length;
    const pct = Math.round((watchedInSec / allSecItems.length) * 100);
    const isCollapsed = !!userState.collapsed[sec.id];

    // Group by subPhase if present
    let bodyHtml = '';
    if (!isCollapsed) {
        let currentPhase = null;
        for (const item of secItems) {
        if (item.subPhase && item.subPhase !== currentPhase) {
            currentPhase = item.subPhase;
            bodyHtml += `
            <div class="pt-3 pb-1 px-1 flex items-center gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-widest" style="color: ${sec.color}">${currentPhase}</span>
                <div class="h-px flex-1 bg-white/10"></div>
            </div>
            `;
        }
        bodyHtml += renderItemRow(item, sec.color);
        }
    }

    html += `
        <section class="glass-panel rounded-2xl overflow-hidden" style="border-top: 2px solid ${sec.color}">
        <button type="button" data-action="toggle-section" data-section="${sec.id}" class="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition">
            <div class="min-w-0">
            <div class="flex items-center gap-2">
                <h2 class="font-display text-2xl sm:text-3xl tracking-wide text-white leading-none">${sec.title}</h2>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:${sec.badgeBg}; color:${sec.color}">
                ${watchedInSec}/${allSecItems.length}
                </span>
            </div>
            <p class="text-xs text-slate-400 mt-0.5">${sec.subtitle}</p>
            </div>
            <div class="flex items-center gap-3 shrink-0">
            <span class="text-xs font-bold text-slate-300 hidden sm:inline">${pct}%</span>
            <svg class="w-5 h-5 text-slate-400 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
            </div>
        </button>

        <!-- Section Progress Bar -->
        <div class="px-4 pb-3">
            <div class="w-full h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background-color:${sec.color}"></div>
            </div>
        </div>

        ${!isCollapsed ? `<div class="px-3 pb-3 space-y-2">${bodyHtml}</div>` : ''}
        </section>
    `;
    }
    return html;
}

function renderFlatSortedView(items, mode) {
    const sorted = [...items].sort((a, b) => {
    if (mode === 'timeline') return a.timelineSort - b.timelineSort;
    return a.releaseSort - b.releaseSort;
    });

    const title = mode === 'timeline' ? 'Ordine Cronologico (Timeline)' : 'Ordine di Uscita (1986 — 2027)';
    const sub = mode === 'timeline'
    ? 'Ordinato per epoca in-universe: prima la Sacra Linea Temporale MCU, poi gli universi paralleli.'
    : 'Tutti i 162 prodotti Marvel in ordine cronologico di distribuzione originale.';

    const rows = sorted.map(item => {
    const sec = getSectionMeta(item.section);
    return renderItemRow(item, sec.color);
    }).join('');

    return `
    <section class="glass-panel rounded-2xl overflow-hidden border-t-2 border-sky-400">
        <div class="p-4 border-b border-white/10">
        <h2 class="font-display text-2xl sm:text-3xl tracking-wide text-white">${title}</h2>
        <p class="text-xs text-slate-400 mt-0.5">${sub} (${sorted.length} titoli mostrati)</p>
        </div>
        <div class="p-3 space-y-2">${rows}</div>
    </section>
    `;
}

function updateFilterUI() {
    // View mode buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
    const active = btn.dataset.view === uiState.viewMode;
    btn.className = `view-btn flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        active ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
    }`;
    });

    // Doomsday filter
    const ddBtn = document.getElementById('btnDoomsdayFilter');
    if (uiState.doomsdayOnly) {
    ddBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/25';
    } else {
    ddBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20';
    }

    // Custom filter
    const custBtn = document.getElementById('btnCustomFilter');
    if (uiState.customOnly) {
    custBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-purple-500 text-white border-purple-400 shadow-lg shadow-purple-500/25';
    } else {
    custBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-purple-500/10 text-purple-300 border-purple-500/30 hover:bg-purple-500/20';
    }

    // Status pills
    document.querySelectorAll('.status-pill').forEach(btn => {
    const active = btn.dataset.status === uiState.status;
    btn.className = `status-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
        active ? 'bg-white text-slate-950 border-white' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
    }`;
    });

    // Format pills
    document.querySelectorAll('.format-pill').forEach(btn => {
    const active = btn.dataset.format === uiState.format;
    btn.className = `format-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
        active ? 'bg-sky-400 text-slate-950 border-sky-400' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
    }`;
    });

    // Clear search button
    document.getElementById('clearSearchBtn').classList.toggle('hidden', !uiState.search);

    // Expand/Collapse All label
    const allCollapsed = SECTIONS.every(s => userState.collapsed[s.id]);
    document.getElementById('labelExpandAll').textContent = allCollapsed ? 'Espandi' : 'Comprimi';
}

function render() {
    updateGlobalStats();
    updateFilterUI();

    const items = getFilteredItems();
    const container = document.getElementById('appContent');
    const empty = document.getElementById('emptyState');

    if (items.length === 0) {
    container.innerHTML = '';
    empty.classList.remove('hidden');
    return;
    }

    empty.classList.add('hidden');
    if (uiState.viewMode === 'category') {
    container.innerHTML = renderCategoryView(items);
    } else {
    container.innerHTML = renderFlatSortedView(items, uiState.viewMode);
    }
}

/*************************************************************************
 * 7. EVENT LISTENERS (DELEGATION + CONTROLLI)
 *************************************************************************/
document.getElementById('appContent').addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'toggle-section') {
    const secId = target.dataset.section;
    userState.collapsed[secId] = !userState.collapsed[secId];
    saveState();
    render();
    } else if (action === 'toggle-detail') {
    const id = target.dataset.id;
    uiState.expandedItems[id] = !uiState.expandedItems[id];
    if (!uiState.expandedItems[id] && uiState.confirmDeleteId === id) {
        uiState.confirmDeleteId = null;
    }
    render();
    } else if (action === 'rate') {
    const id = target.dataset.id;
    const star = Number(target.dataset.star);
    userState.ratings[id] = userState.ratings[id] === star ? 0 : star;
    saveState();
    render();
    } else if (action === 'edit-custom') {
    openTitleModal(target.dataset.id);
    } else if (action === 'ask-delete-custom') {
    uiState.confirmDeleteId = target.dataset.id;
    render();
    } else if (action === 'cancel-delete-custom') {
    uiState.confirmDeleteId = null;
    render();
    } else if (action === 'confirm-delete-custom') {
    const id = target.dataset.id;
    userState.customTitles = userState.customTitles.filter(t => String(t.id) !== String(id));
    delete userState.watched[id];
    delete userState.ratings[id];
    delete userState.notes[id];
    delete uiState.expandedItems[id];
    uiState.confirmDeleteId = null;
    saveState();
    render();
    showToast('Titolo personalizzato eliminato');
    }
});

document.getElementById('appContent').addEventListener('change', (e) => {
    const target = e.target;
    if (target.dataset.action === 'toggle-watch') {
    const id = target.dataset.id;
    if (target.checked) {
        userState.watched[id] = true;
    } else {
        delete userState.watched[id];
    }
    saveState();
    render();
    }
});

document.getElementById('appContent').addEventListener('input', (e) => {
    const target = e.target;
    if (target.dataset.action === 'edit-note') {
    const id = target.dataset.id;
    userState.notes[id] = target.value;
    saveState();
    }
});

// Search
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', (e) => {
    uiState.search = e.target.value;
    render();
});
document.getElementById('clearSearchBtn').addEventListener('click', () => {
    uiState.search = '';
    searchInput.value = '';
    render();
});

// View mode buttons
document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
    uiState.viewMode = btn.dataset.view;
    render();
    });
});

// Doomsday filter
document.getElementById('btnDoomsdayFilter').addEventListener('click', () => {
    uiState.doomsdayOnly = !uiState.doomsdayOnly;
    render();
});

// Custom filter
document.getElementById('btnCustomFilter').addEventListener('click', () => {
    uiState.customOnly = !uiState.customOnly;
    render();
});

// Status pills
document.querySelectorAll('.status-pill').forEach(btn => {
    btn.addEventListener('click', () => {
    uiState.status = btn.dataset.status;
    render();
    });
});

// Format pills
document.querySelectorAll('.format-pill').forEach(btn => {
    btn.addEventListener('click', () => {
    uiState.format = btn.dataset.format;
    render();
    });
});

// Reset filters
document.getElementById('btnResetFilters').addEventListener('click', () => {
    uiState.search = '';
    searchInput.value = '';
    uiState.format = 'all';
    uiState.status = 'all';
    uiState.doomsdayOnly = false;
    uiState.customOnly = false;
    render();
});

// Expand / Collapse all
document.getElementById('btnToggleExpandAll').addEventListener('click', () => {
    const allCollapsed = SECTIONS.every(s => userState.collapsed[s.id]);
    SECTIONS.forEach(s => {
    if (allCollapsed) delete userState.collapsed[s.id];
    else userState.collapsed[s.id] = true;
    });
    saveState();
    render();
});

/*************************************************************************
 * 7B. MODALE AGGIUNGI / MODIFICA TITOLO PERSONALIZZATO
 *************************************************************************/
const titleModal = document.getElementById('titleModal');
const customTitleForm = document.getElementById('customTitleForm');

function populateFormSelects() {
    const secSelect = document.getElementById('ctSection');
    secSelect.innerHTML = SECTIONS.map(s => `<option value="${s.id}">${s.title}</option>`).join('');

    const phases = new Set();
    getAllTitles().forEach(t => { if (t.subPhase) phases.add(t.subPhase); });
    document.getElementById('phaseSuggestions').innerHTML = [...phases].map(p => `<option value="${p}"></option>`).join('');
}

function openTitleModal(editId = null) {
    populateFormSelects();
    customTitleForm.reset();
    document.getElementById('ctEditId').value = '';

    if (editId) {
    const item = userState.customTitles.find(t => String(t.id) === String(editId));
    if (!item) return;
    document.getElementById('titleModalHeading').textContent = 'Modifica Titolo Personalizzato';
    document.getElementById('ctEditId').value = item.id;
    document.getElementById('ctTitle').value = item.title;
    document.getElementById('ctYear').value = item.year;
    document.getElementById('ctSection').value = item.section;
    document.getElementById('ctSubPhase').value = item.subPhase || '';
    document.getElementById('ctType').value = item.type;
    document.getElementById('ctHours').value = Math.floor((item.duration || 0) / 60);
    document.getElementById('ctMinutes').value = (item.duration || 0) % 60;
    document.getElementById('ctUniverse').value = item.universe || '';
    document.getElementById('ctTimelineLabel').value = item.timelineLabel || '';
    document.getElementById('ctEpisodes').value = item.episodes || '';
    document.getElementById('ctTimelineSort').value = item.timelineSort || '';
    document.getElementById('ctReleaseSort').value = item.releaseSort || '';
    document.getElementById('ctDoomsday').checked = !!item.isDoomsdayKey;
    document.getElementById('ctWatched').checked = !!userState.watched[item.id];
    document.getElementById('ctDesc').value = item.desc || '';
    document.getElementById('ctRating').value = userState.ratings[item.id] || 0;
    document.getElementById('ctNote').value = userState.notes[item.id] || '';
    } else {
    document.getElementById('titleModalHeading').textContent = 'Aggiungi Nuovo Titolo';
    document.getElementById('ctYear').value = new Date().getFullYear();
    document.getElementById('ctHours').value = 2;
    document.getElementById('ctMinutes').value = 0;
    }

    titleModal.classList.remove('hidden');
}

document.getElementById('btnOpenAddModal').addEventListener('click', () => openTitleModal(null));
document.getElementById('btnCloseTitleModal').addEventListener('click', () => titleModal.classList.add('hidden'));
document.getElementById('btnCancelTitleModal').addEventListener('click', () => titleModal.classList.add('hidden'));
titleModal.addEventListener('click', (e) => { if (e.target === titleModal) titleModal.classList.add('hidden'); });

customTitleForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('ctEditId').value;
    const title = document.getElementById('ctTitle').value.trim();
    const year = Number(document.getElementById('ctYear').value) || 2027;
    if (!title) return;

    const hours = Math.max(0, Number(document.getElementById('ctHours').value) || 0);
    const mins = Math.max(0, Number(document.getElementById('ctMinutes').value) || 0);
    const duration = Math.max(1, hours * 60 + mins);

    const timelineSortRaw = document.getElementById('ctTimelineSort').value;
    const releaseSortRaw = document.getElementById('ctReleaseSort').value;

    const id = editId || `custom_${Date.now()}`;
    const newObj = {
    id,
    isCustom: true,
    section: document.getElementById('ctSection').value,
    subPhase: document.getElementById('ctSubPhase').value.trim() || undefined,
    title,
    year,
    releaseSort: releaseSortRaw !== '' ? Number(releaseSortRaw) : year + 0.99,
    type: document.getElementById('ctType').value,
    duration,
    episodes: document.getElementById('ctEpisodes').value.trim() || undefined,
    universe: document.getElementById('ctUniverse').value.trim() || 'Terra-616',
    timelineLabel: document.getElementById('ctTimelineLabel').value.trim() || String(year),
    timelineSort: timelineSortRaw !== '' ? Number(timelineSortRaw) : year + 0.99,
    isDoomsdayKey: document.getElementById('ctDoomsday').checked,
    desc: document.getElementById('ctDesc').value.trim()
    };

    if (editId) {
    const idx = userState.customTitles.findIndex(t => String(t.id) === String(editId));
    if (idx !== -1) userState.customTitles[idx] = newObj;
    } else {
    userState.customTitles.push(newObj);
    }

    // Stato visto, voto e note
    if (document.getElementById('ctWatched').checked) {
    userState.watched[id] = true;
    } else {
    delete userState.watched[id];
    }

    const rating = Number(document.getElementById('ctRating').value) || 0;
    if (rating > 0) userState.ratings[id] = rating;
    else delete userState.ratings[id];

    const note = document.getElementById('ctNote').value.trim();
    if (note) userState.notes[id] = note;
    else delete userState.notes[id];

    saveState();
    titleModal.classList.add('hidden');
    render();
    showToast(editId ? 'Titolo aggiornato!' : 'Nuovo titolo aggiunto!');
});

/*************************************************************************
 * 8. MODALE GESTIONE DATI, KIT PWA & BACKUP
 *************************************************************************/
const dataModal = document.getElementById('dataModal');
const confirmBox = document.getElementById('confirmBox');
const confirmMessage = document.getElementById('confirmMessage');

document.getElementById('btnOpenDataModal').addEventListener('click', () => {
    confirmBox.classList.add('hidden');
    dataModal.classList.remove('hidden');
});

document.getElementById('btnCloseDataModal').addEventListener('click', () => {
    dataModal.classList.add('hidden');
});

dataModal.addEventListener('click', (e) => {
    if (e.target === dataModal) dataModal.classList.add('hidden');
});

// Export Download
document.getElementById('btnDownloadJson').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marvel-multiverse-backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup JSON scaricato!');
});

// Export Copy
document.getElementById('btnCopyJson').addEventListener('click', () => {
    const text = JSON.stringify(userState);
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
    document.execCommand('copy');
    showToast('Backup JSON copiato negli appunti!');
    } catch (err) {
    showToast('Impossibile copiare automaticamente');
    }
    ta.remove();
});

// Import from text
function applyImportedData(rawText) {
    try {
    const parsed = JSON.parse(rawText);
    if (typeof parsed !== 'object' || !parsed) throw new Error();
    userState.watched = parsed.watched || {};
    userState.ratings = parsed.ratings || {};
    userState.notes = parsed.notes || {};
    userState.collapsed = parsed.collapsed || {};
    userState.customTitles = Array.isArray(parsed.customTitles) ? parsed.customTitles : [];
    saveState();
    render();
    dataModal.classList.add('hidden');
    showToast('Backup importato con successo!');
    } catch (e) {
    showToast('JSON non valido. Controlla il formato.');
    }
}

// Download PWA Kit files (apple-touch-icon.png & manifest.json)
document.getElementById('btnDownloadIcon').addEventListener('click', () => {
    if (!generatedIcon512) return showToast('Icona non disponibile');
    const a = document.createElement('a');
    a.href = generatedIcon512;
    a.download = 'apple-touch-icon.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('apple-touch-icon.png scaricata!');
});

document.getElementById('btnDownloadManifest').addEventListener('click', () => {
    const staticManifest = {
    name: 'Marvel Multiverse Tracker',
    short_name: 'Marvel Tracker',
    description: 'La checklist completa del Multiverso Marvel.',
    start_url: './',
    display: 'standalone',
    background_color: '#0b0c14',
    theme_color: '#0b0c14',
    icons: [
        { src: './apple-touch-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
    ]
    };
    const blob = new Blob([JSON.stringify(staticManifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manifest.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('manifest.json scaricato!');
});

document.getElementById('btnImportJsonText').addEventListener('click', () => {
    const txt = document.getElementById('importJsonArea').value.trim();
    if (!txt) return showToast('Incolla prima un JSON valido');
    applyImportedData(txt);
});

document.getElementById('importJsonFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => applyImportedData(ev.target.result);
    reader.readAsText(file);
    e.target.value = '';
});

// Inline confirmation for Reset / Clear
document.getElementById('btnRestoreInitial').addEventListener('click', () => {
    uiState.pendingConfirm = 'restore';
    confirmMessage.textContent = 'Vuoi ripristinare solo i tuoi 39 titoli iniziali già visti? Le spunte aggiunte dopo verranno resettate.';
    confirmBox.classList.remove('hidden');
});

document.getElementById('btnClearAll').addEventListener('click', () => {
    uiState.pendingConfirm = 'clear';
    confirmMessage.textContent = 'Sei sicuro di voler azzerare TUTTE le spunte, i voti e le note personali?';
    confirmBox.classList.remove('hidden');
});

document.getElementById('btnConfirmNo').addEventListener('click', () => {
    confirmBox.classList.add('hidden');
    uiState.pendingConfirm = null;
});

document.getElementById('btnConfirmYes').addEventListener('click', () => {
    if (uiState.pendingConfirm === 'restore') {
    userState.watched = {};
    INITIAL_WATCHED_IDS.forEach(id => { userState.watched[id] = true; });
    saveState();
    render();
    showToast('Titoli iniziali ripristinati!');
    } else if (uiState.pendingConfirm === 'clear') {
    userState = { watched: {}, ratings: {}, notes: {}, collapsed: {}, customTitles: [] };
    saveState();
    render();
    showToast('Checklist svuotata!');
    }
    confirmBox.classList.add('hidden');
    dataModal.classList.add('hidden');
    uiState.pendingConfirm = null;
});

/*************************************************************************
 * 9. AVVIO APPLICAZIONE
 *************************************************************************/
initPwaAssets();
loadState();
render();