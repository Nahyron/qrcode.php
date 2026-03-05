// Configuração da API
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE_URL = isLocal
    ? `${window.location.origin}/backend/public/index.php`
    : 'https://seu-dominio.com.br/backend/public/index.php';

// Inicializa ícones
lucide.createIcons();

// Elementos do DOM
const form = document.getElementById('scanForm');
const input = document.getElementById('codeInput');
const listContainer = document.getElementById('dataList');
const emptyState = document.getElementById('emptyState');
const itemCount = document.getElementById('itemCount');
const btnSimulateScan = document.getElementById('btnSimulateScan');
const btnClearAll = document.getElementById('btnClearAll');
const btnSendEmail = document.getElementById('btnSendEmail');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');

// Elementos do Modal da Câmera
const cameraModal = document.getElementById('cameraModal');
const btnCloseCamera = document.getElementById('btnCloseCamera');
const btnSimulateCapture = document.getElementById('btnSimulateCapture');

// Função para mostrar notificação rápida
function showToast(message, type = 'success') {
    toastMsg.textContent = message;
    toast.style.background = type === 'success' ? '#28a745' : '#dc3545';
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

// Função para formatar data e hora
function formatDateTime(dbDate) {
    const date = new Date(dbDate);
    return date.toLocaleDateString('pt-PT') + ' às ' + date.toLocaleTimeString('pt-PT');
}

// Função para carregar itens da API
async function loadItems() {
    try {
        const response = await fetch(`${API_BASE_URL}/items`);
        const items = await response.json();
        renderList(items);
    } catch (error) {
        console.error('Erro ao carregar itens:', error);
        showToast('Erro ao carregar dados do servidor', 'error');
    }
}

// Função para renderizar a lista
function renderList(items) {
    listContainer.innerHTML = '';
    itemCount.textContent = items.length;

    if (items.length === 0) {
        emptyState.style.display = 'flex';
        btnSendEmail.disabled = true;
        btnSendEmail.style.opacity = '0.5';
    } else {
        emptyState.style.display = 'none';
        btnSendEmail.disabled = false;
        btnSendEmail.style.opacity = '1';

        items.forEach(item => {
            const li = document.createElement('li');
            li.className = 'data-item';
            // Criamos estilo inline rápido só para o botão ficar à direita
            li.innerHTML = `
                <div class="item-info" style="flex: 1;">
                    <span class="item-code">${item.code}</span>
                    <span class="item-time"><i data-lucide="clock" width="10" height="10" style="display:inline; margin-right:3px;"></i>${formatDateTime(item.timestamp)}</span>
                </div>
                <button class="btn-delete-item" data-code="${item.code}" style="background:none; border:none; color:var(--danger); cursor:pointer; padding:5px;">
                    <i data-lucide="trash" width="18" height="18"></i>
                </button>
            `;
            listContainer.appendChild(li);
        });

        // Recria os ícones inseridos dinamicamente
        lucide.createIcons();

        // Adiciona event listeners para os novos botões de exclusão
        document.querySelectorAll('.btn-delete-item').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const codeToDelete = e.currentTarget.getAttribute('data-code');
                if (confirm(`Tem a certeza que deseja apagar o item ${codeToDelete}?`)) {
                    await deleteSingleItem(codeToDelete);
                }
            });
        });
    }
}

// Apagar item individual
async function deleteSingleItem(code) {
    try {
        const response = await fetch(`${API_BASE_URL}/items`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code })
        });

        if (response.ok) {
            showToast('Item removido!');
            loadItems();
        } else {
            showToast('Erro ao remover item', 'error');
        }
    } catch (error) {
        showToast('Erro de conexão ao remover', 'error');
    }
}

// Adicionar novo código à API
async function addCode(code) {
    if (!code.trim()) return;

    try {
        const response = await fetch(`${API_BASE_URL}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code.trim() })
        });

        const result = await response.json();

        if (response.ok) {
            showToast('Código registrado!');
            input.value = '';
            loadItems();
        } else {
            showToast(result.error || 'Erro ao registrar', 'error');
            input.value = '';
        }
        input.focus();
    } catch (error) {
        console.error('Erro ao registrar item:', error);
        showToast('Erro de conexão com o servidor', 'error');
    }
}

// Evento: Submissão do formulário
form.addEventListener('submit', (e) => {
    e.preventDefault();
    addCode(input.value);
});

// Evento: Abrir Modal da Câmera
btnSimulateScan.addEventListener('click', () => {
    cameraModal.style.display = 'flex';
    lucide.createIcons();

    // Inicia a câmera através da função exposta em scanner.js
    if (typeof startScanner === 'function') {
        startScanner();
    }
});

// Evento: Fechar Modal da Câmera
btnCloseCamera.addEventListener('click', () => {
    cameraModal.style.display = 'none';

    // Para a câmera
    if (typeof stopScanner === 'function') {
        stopScanner();
    }
});

// Evento: Limpar Tudo
btnClearAll.addEventListener('click', async () => {
    if (confirm('Tem a certeza que deseja apagar todas as leituras?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/items`, { method: 'DELETE' });
            if (response.ok) {
                showToast('Lista limpa com sucesso!');
                loadItems();
            }
        } catch (error) {
            showToast('Erro ao limpar lista', 'error');
        }
    }
});

// Evento: Enviar por E-mail
btnSendEmail.addEventListener('click', async () => {
    showToast('Processando envio...');
    try {
        const response = await fetch(`${API_BASE_URL}/report`, { method: 'POST' });
        const result = await response.json();

        if (response.ok) {
            showToast('Relatório enviado com sucesso!');
            loadItems();
        } else {
            showToast(result.error || 'Erro no envio', 'error');
        }
    } catch (error) {
        showToast('Erro ao conectar ao serviço de e-mail', 'error');
    }
});

// Inicialização
loadItems();
input.focus();
