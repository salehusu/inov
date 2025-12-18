/**
 * Nexus Inovasi Daerah - Frontend Logic
 * GitHub Ready Structure
 */

// CONFIGURATION
const API_KEY = ""; //AIzaSyAwjSCgxMfzuphMjcYGkSoozbLbp7mcPhA
const YEAR_DISPLAY = document.getElementById('yearDisplay');
if(YEAR_DISPLAY) YEAR_DISPLAY.textContent = new Date().getFullYear();

// STATE
let innovations = [];

// DOM ELEMENTS
const rbArea = document.getElementById('rancang_bangun');
const wordDisplay = document.getElementById('wordCount');
const listBody = document.getElementById('innovationListBody');
const emptyState = document.getElementById('emptyState');
const counterList = document.getElementById('counterList');
const innovationForm = document.getElementById('innovationForm');

// WORD COUNT LOGIC
if(rbArea) {
    rbArea.addEventListener('input', () => {
        const words = rbArea.value.trim().split(/\s+/).filter(w => w.length > 0);
        const count = words.length;
        wordDisplay.textContent = `${count} kata`;
        wordDisplay.className = count >= 300 
            ? 'text-right text-[10px] mt-1 text-green-600 font-bold' 
            : 'text-right text-[10px] mt-1 text-slate-400';
    });
}

// HELPERS
function toggleLoading(show) {
    const loader = document.getElementById('aiLoading');
    if(loader) loader.classList.toggle('hidden', !show);
}

function showAlert(title, msg, type = 'success') {
    const modal = document.getElementById('customAlert');
    const titleEl = document.getElementById('alertTitle');
    const msgEl = document.getElementById('alertMsg');
    const iconEl = document.getElementById('alertIcon');

    titleEl.textContent = title;
    msgEl.textContent = msg;

    const themes = {
        success: { bg: 'bg-green-100', text: 'text-green-600', icon: 'ph-check' },
        error: { bg: 'bg-red-100', text: 'text-red-600', icon: 'ph-x' },
        warning: { bg: 'bg-amber-100', text: 'text-amber-600', icon: 'ph-warning' }
    };

    const theme = themes[type] || themes.success;
    iconEl.className = `w-12 h-12 rounded-full ${theme.bg} ${theme.text} flex items-center justify-center mb-4 mx-auto`;
    iconEl.innerHTML = `<i class="ph-bold ${theme.icon} text-2xl"></i>`;

    modal.classList.remove('hidden');
}

function closeAlert() {
    document.getElementById('customAlert').classList.add('hidden');
}

function resetForm() {
    innovationForm.reset();
    if(wordDisplay) wordDisplay.textContent = '0 kata';
}

// AI FEATURES
async function callGemini(prompt, systemPrompt = "Anda adalah pakar kebijakan publik.") {
    if (!API_KEY) {
        showAlert('API Key Kosong', 'Harap masukkan API Key Gemini di script.js', 'error');
        return null;
    }

    toggleLoading(true);
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                systemInstruction: { parts: [{ text: systemPrompt }] }
            })
        });

        if (!response.ok) throw new Error('API Error');
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text;
    } catch (error) {
        showAlert('Kesalahan', 'Gagal terhubung ke AI.', 'error');
        return null;
    } finally {
        toggleLoading(false);
    }
}

async function generateRancangBangun() {
    const nama = document.getElementById('nama_inovasi').value;
    if (!nama) return showAlert('Nama Kosong', 'Isi Nama Inovasi dulu.', 'warning');

    const prompt = `Buatkan narasi Rancang Bangun Inovasi Daerah minimal 300 kata untuk inovasi bernama "${nama}".`;
    const result = await callGemini(prompt);
    if (result) {
        rbArea.value = result;
        rbArea.dispatchEvent(new Event('input'));
        showAlert('✨ Selesai', 'Narasi AI berhasil dibuat.');
    }
}

async function improveText(id) {
    const el = document.getElementById(id);
    if (!el.value) return;

    const result = await callGemini(`Perbaiki teks ini agar lebih formal: ${el.value}`);
    if (result) {
        el.value = result;
        el.dispatchEvent(new Event('input'));
    }
}

// TABLE & FORM LOGIC
function updateTable() {
    if (innovations.length === 0) {
        emptyState.classList.remove('hidden');
        counterList.textContent = "0 Inovasi";
        return;
    }

    emptyState.classList.add('hidden');
    counterList.textContent = `${innovations.length} Inovasi`;

    // Clear current rows
    const oldRows = listBody.querySelectorAll('tr:not(#emptyState)');
    oldRows.forEach(r => r.remove());

    innovations.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition-colors";
        
        const statusBadge = item.dapatDinilai 
            ? '<span class="px-2 py-1 rounded-full text-[10px] font-bold bg-green-100 text-green-700">AKTIF / DAPAT DINILAI</span>'
            : '<span class="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">AKTIF (TIDAK DAPAT DINILAI)</span>';

        tr.innerHTML = `
            <td class="px-6 py-4">
                <div class="font-semibold text-slate-900">${item.nama}</div>
                <div class="text-[10px] text-slate-400">${item.inisiator}</div>
            </td>
            <td class="px-6 py-4 capitalize text-xs">${item.tahapan}</td>
            <td class="px-6 py-4 text-sm text-slate-600">${item.bentuk.replace(/_/g, ' ')}</td>
            <td class="px-6 py-4">${statusBadge}</td>
            <td class="px-6 py-4 text-center">
                <button onclick="removeInnovation(${index})" class="text-slate-400 hover:text-red-600">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        `;
        listBody.appendChild(tr);
    });
}

function removeInnovation(i) {
    innovations.splice(i, 1);
    updateTable();
}

innovationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(innovationForm);
    const dateStr = fd.get('waktu_penerapan');
    
    let canRate = true;
    if(dateStr) {
        const diff = new Date() - new Date(dateStr);
        const years = diff / (1000 * 60 * 60 * 24 * 365.25);
        if(years >= 2) canRate = false;
    }

    const entry = {
        nama: fd.get('nama_inovasi'),
        tahapan: fd.get('tahapan'),
        inisiator: fd.get('inisiator'),
        bentuk: fd.get('bentuk'),
        dapatDinilai: canRate
    };

    innovations.unshift(entry);
    updateTable();
    resetForm();
    
    if(canRate) {
        showAlert('Sukses', 'Profil berhasil dikirim.');
    } else {
        showAlert('Tersimpan', 'Data disimpan sebagai Aktif namun tidak dapat dinilai (> 2 tahun).', 'warning');
    }
});