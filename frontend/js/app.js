// Configuração da API (Desativada)
// const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
// const API_BASE_URL = isLocal
//     ? `${window.location.origin}/backend/public/index.php`
//     : 'https://seu-dominio.com.br/backend/public/index.php';

// Lista de itens em memória (para funcionar sem backend)
let localItems = [];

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
const btnSwitchCamera = document.getElementById('btnSwitchCamera');

let html5QrCode;
let currentFacingMode = "environment"; // "environment" ou "user"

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

// Simula carregamento de itens (Offline)
function loadItems() {
    renderList(localItems);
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

        // Ordena do mais novo pro mais velho
        const sortedItems = [...items].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        sortedItems.forEach(item => {
            const li = document.createElement('li');
            li.className = 'data-item';

            // Define badge format
            let formatBadge = '';
            if (item.format) {
                const isQR = item.format.includes('QR_CODE');
                const badgeColor = isQR ? '#0d6efd' : '#28a745';
                const badgeIcon = isQR ? 'qr-code' : 'barcode';
                const badgeText = isQR ? 'QR Code' : 'Código de Barras';

                formatBadge = `<span style="background-color: ${badgeColor}; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10px; margin-left: 8px; display:inline-flex; align-items:center; gap:4px; font-weight: 600;">
                                <i data-lucide="${badgeIcon}" width="12" height="12"></i> ${badgeText}
                               </span>`;
            }

            li.innerHTML = `
                <div class="item-info">
                    <div style="display:flex; align-items:center;">
                        <span class="item-code">${item.code}</span>
                        ${formatBadge}
                    </div>
                    <span class="item-time"><i data-lucide="clock" width="10" height="10" style="display:inline; margin-right:3px;"></i>${formatDateTime(item.timestamp)}</span>
                </div>
            `;
            listContainer.appendChild(li);
        });

        // Recria os ícones inseridos dinamicamente
        lucide.createIcons();
    }
}

// Adicionar novo código à Memória Local
function addCode(code, formatName = null) {
    if (!code.trim()) return;

    // Checa duplicidade local
    const exists = localItems.some(i => i.code === code.trim());
    if (exists) {
        showToast('Erro: Este código já foi lido!', 'error');
        input.value = '';
        input.focus();
        return;
    }

    const newItem = {
        id: Date.now(),
        code: code.trim(),
        format: formatName,
        timestamp: new Date().toISOString()
    };

    localItems.push(newItem);
    showToast('Código lido com sucesso!');
    input.value = '';
    loadItems();
    input.focus();
}

// Evento: Submissão do formulário
form.addEventListener('submit', (e) => {
    e.preventDefault();
    addCode(input.value);
});

// Variáveis globais já declaradas acima (html5QrCode, currentFacingMode, btnSwitchCamera)

function closeCamera() {
    cameraModal.style.display = 'none';
    if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().then((ignore) => {
            html5QrCode.clear();
        }).catch((err) => {
            console.error("Erro ao parar a câmera", err);
        });
    }
}

function startCamera() {
    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("reader");
    }

    const config = { fps: 15, qrbox: { width: 250, height: 250 } };

    Html5Qrcode.getCameras().then(devices => {
        if (devices && devices.length > 0) {
            // Em tablets, o facingMode falha. Pegamos o ID real da câmera.
            // Geralmente devices[0] é a frontal e o último item devices[devices.length - 1] é a traseira.
            let targetDevice = currentFacingMode === "environment"
                ? devices[devices.length - 1]
                : devices[0];

            html5QrCode.start(
                targetDevice.id,
                config,
                (decodedText, decodedResult) => {
                    let formatName = decodedResult?.result?.format?.formatName || null;
                    addCode(decodedText, formatName);
                    closeCamera();
                },
                (errorMessage) => {
                    // parse error (ignorar para não poluir console)
                }
            ).catch((err) => {
                console.warn("Falha ao iniciar pelo DeviceID. Tentando via facingMode...", err);
                // Fallback extremo
                html5QrCode.start(
                    { facingMode: currentFacingMode },
                    config,
                    (decodedText, decodedResult) => {
                        let formatName = decodedResult?.result?.format?.formatName || null;
                        addCode(decodedText, formatName);
                        closeCamera();
                    },
                    (err) => { }
                ).catch((err2) => {
                    console.error("Erro fatal na câmera:", err2);
                    showToast("Erro de Câmera/Permissão. Tente recarregar a página.", "error");
                });
            });
        } else {
            showToast("Nenhuma câmera encontrada no aparelho.", "error");
        }
    }).catch(err => {
        console.warn("Erro ao listar câmeras, forçando fallback:", err);
        // Em webviews ou HTTP local sem SSL o getCameras falha devido a NotAllowedError
        html5QrCode.start(
            { facingMode: currentFacingMode },
            config,
            (decodedText, decodedResult) => {
                let formatName = decodedResult?.result?.format?.formatName || null;
                addCode(decodedText, formatName);
                closeCamera();
            },
            (errFallback) => { }
        ).catch(errFatal => {
            console.error("Falha total da câmera WebRTC (Bloqueio de Segurança HTTPS):", errFatal);
            // Avisa sobre o bloqueio na tela
            closeCamera();
            const warnDiv = document.getElementById('sslWarning');
            if (warnDiv) warnDiv.style.display = 'block';
            showToast("A câmera foi bloqueada pelo Tablet por falta de HTTPS.", "error");
        });
    });
}

// Evento: Abrir Modal da Câmera
btnSimulateScan.addEventListener('click', () => {
    cameraModal.style.display = 'flex';
    lucide.createIcons();

    // Iniciar a câmera real se não estiver escaneando
    if (!html5QrCode || !html5QrCode.isScanning) {
        currentFacingMode = "environment"; // Força traseira ao abrir
        startCamera();
    }
});

// Evento: Alternar Câmera
if (btnSwitchCamera) {
    btnSwitchCamera.addEventListener('click', () => {
        if (html5QrCode && html5QrCode.isScanning) {
            html5QrCode.stop().then(() => {
                currentFacingMode = currentFacingMode === "environment" ? "user" : "environment";
                startCamera();
            }).catch(err => {
                console.error("Erro ao pausar câmera para troca", err);
            });
        }
    });
}

// Evento: Fechar Modal da Câmera
btnCloseCamera.addEventListener('click', closeCamera);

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
