const apiBase = '/produtos';

// ── DOM refs ─────────────────────────────────────────────
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const refreshButton = document.getElementById('refreshButton');
const productTable = document.getElementById('productTable');
const productForm = document.getElementById('productForm');
const clearButton = document.getElementById('clearButton');
const logoutButton = document.getElementById('logoutButton');
const formLabel = document.getElementById('formLabel');
const saveButton = document.getElementById('saveButton');

// ── Clock ────────────────────────────────────────────────
(function clock() {
    const el = document.getElementById('clockDisplay');
    if (!el) return;
    const tick = () => {
        el.textContent = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    };
    tick();
    setInterval(tick, 1000);
})();

// ── Toast system ─────────────────────────────────────────
function showToast(msg, type = 'success') {
    const wrap = document.getElementById('toastWrap');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<span class="toast-icon"></span><span>${msg}</span>`;
    wrap.appendChild(t);
    setTimeout(() => {
        t.classList.add('removing');
        setTimeout(() => t.remove(), 320);
    }, 3200);
}

// ── Auth helpers ─────────────────────────────────────────
function getToken() {
    return localStorage.getItem('jwtToken');
}

function getAuthHeaders() {
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}

function redirectToLogin() {
    localStorage.removeItem('jwtToken');
    window.location.href = '/';
}

async function fetchJson(url, options = {}) {
    if (!getToken()) {
        redirectToLogin();
        return null;
    }
    const response = await fetch(url, options);
    if (response.status === 401) {
        redirectToLogin();
        return null;
    }
    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.mensagem || 'Erro na requisição');
    }
    return response.json();
}

// ── Stats ─────────────────────────────────────────────────
function updateStats(products) {
    if (!products || !products.length) {
        document.getElementById('statTotal').textContent = '0';
        document.getElementById('statValue').textContent = 'R$ 0';
        document.getElementById('statCategories').textContent = '0';
        return;
    }
    const total = products.length;
    const value = products.reduce((s, p) => s + Number(p.preco) * Number(p.estoque), 0);
    const categories = new Set(products.map((p) => p.categoria)).size;
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statValue').textContent = formatCurrency(value);
    document.getElementById('statCategories').textContent = categories;
}

// ── Format ────────────────────────────────────────────────
function formatCurrency(value) {
    return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ── Load / Render ─────────────────────────────────────────
async function loadProducts() {
    const products = await fetchJson(apiBase, { headers: getAuthHeaders() });
    if (products) {
        renderTable(products);
        updateStats(products);
    }
}

function renderTable(products) {
    if (!products || products.length === 0) {
        productTable.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">⬡</div><p>Nenhum produto encontrado.</p></div></td></tr>`;
        updateStats([]);
        return;
    }

    productTable.innerHTML = '';
    products.forEach((product, i) => {
        const tr = document.createElement('tr');
        tr.style.animationDelay = i * 0.03 + 's';
        tr.style.animation = 'panelIn .3s var(--ease-out-expo) both';
        const lowStock = Number(product.estoque) <= 3;
        tr.innerHTML = `
      <td>#${product.id}</td>
      <td style="color:var(--text-1); font-weight:600;">${product.nome}</td>
      <td class="price">${formatCurrency(product.preco)}</td>
      <td class="${lowStock ? 'stock-low' : ''}">${product.estoque}${lowStock ? ' ⚠' : ''}</td>
      <td><span class="badge">${product.categoria}</span></td>
      <td class="action-cell">
        <button class="btn btn-ghost btn-sm edit-button" data-id="${product.id}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Editar
        </button>
        <button class="btn btn-danger btn-sm delete-button" data-id="${product.id}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          Excluir
        </button>
      </td>`;
        productTable.appendChild(tr);
    });
}

// ── Form helpers ──────────────────────────────────────────
function fillForm(product) {
    document.getElementById('productId').value = product.id || '';
    document.getElementById('nome').value = product.nome || '';
    document.getElementById('preco').value = product.preco ?? '';
    document.getElementById('estoque').value = product.estoque ?? '';
    document.getElementById('categoria').value = product.categoria || '';
    const editing = !!product.id;
    formLabel.textContent = editing ? `Editando: ${product.nome}` : 'Novo Produto';
    saveButton.innerHTML = editing
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Atualizar Produto`
        : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Salvar Produto`;
    if (editing) document.getElementById('nome').focus();
}

function clearForm() {
    fillForm({});
    productForm.reset();
}

// ── Search ────────────────────────────────────────────────
async function handleSearch() {
    const term = searchInput.value.trim();
    if (!term) {
        await loadProducts();
        return;
    }
    const products = await fetchJson(`${apiBase}/buscar/nome/${encodeURIComponent(term)}`, {
        headers: getAuthHeaders(),
    });
    if (products) {
        renderTable(products);
        updateStats(products);
    }
}

// ── Save ──────────────────────────────────────────────────
async function handleSave(event) {
    event.preventDefault();
    const id = document.getElementById('productId').value;
    const nome = document.getElementById('nome').value.trim();
    const preco = Number(document.getElementById('preco').value);
    const estoque = Number(document.getElementById('estoque').value);
    const categoria = document.getElementById('categoria').value.trim();

    if (!nome || !categoria || Number.isNaN(preco) || Number.isNaN(estoque)) {
        showToast('Preencha todos os campos corretamente.', 'error');
        return;
    }

    const method = id ? 'PUT' : 'POST';
    const url = id ? `${apiBase}/${id}` : apiBase;

    try {
        await fetchJson(url, {
            method,
            headers: getAuthHeaders(),
            body: JSON.stringify({ nome, preco, estoque, categoria }),
        });
        clearForm();
        await loadProducts();
        showToast(
            id ? 'Produto atualizado com sucesso!' : 'Produto criado com sucesso!',
            'success',
        );
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ── Table events ──────────────────────────────────────────
async function handleTableClick(event) {
    const target = event.target.closest('button');
    if (!target) return;

    if (target.matches('.edit-button')) {
        const product = await fetchJson(`${apiBase}/buscar/id/${target.dataset.id}`, {
            headers: getAuthHeaders(),
        });
        if (product) {
            fillForm(product);
            productForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    if (target.matches('.delete-button')) {
        if (!confirm('Deseja realmente excluir este produto?')) return;
        try {
            await fetchJson(`${apiBase}/${target.dataset.id}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
            });
            await loadProducts();
            showToast('Produto excluído.', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    }
}

// ── Events ────────────────────────────────────────────────
logoutButton.addEventListener('click', redirectToLogin);
searchButton.addEventListener('click', handleSearch);
searchInput.addEventListener('keydown', (e) => e.key === 'Enter' && handleSearch());
refreshButton.addEventListener('click', loadProducts);
productForm.addEventListener('submit', handleSave);
clearButton.addEventListener('click', clearForm);
productTable.addEventListener('click', handleTableClick);

loadProducts();
