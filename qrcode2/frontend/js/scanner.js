let html5QrCode;

function startScanner() {
    // Inicializa a instância se ainda não existir
    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("reader");
    }

    const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
    };

    html5QrCode.start(
        // Tenta usar a câmera de trás (ambiente) primeiro
        { facingMode: "environment" },
        config,
        (decodedText, decodedResult) => {
            // Sucesso na leitura
            stopScanner();
            document.getElementById('cameraModal').style.display = 'none';
            // Emite um breve som de beep ou vibra (se suportado)
            if (navigator.vibrate) {
                navigator.vibrate(200);
            }
            // Chama a função global definida no app.js passando o código lido
            addCode(decodedText);
        },
        (errorMessage) => {
            // Erros contínuos de não-enquadramento (podem ser ignorados silenciosamente)
            // console.warn("Leitura em andamento: ", errorMessage);
        }
    ).catch((err) => {
        console.error("Erro ao iniciar câmera", err);
        alert("Não foi possível acessar a câmera. Verifique se você concedeu as permissões.");
    });
}

function stopScanner() {
    if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().then((ignore) => {
            console.log("Câmera desligada.");
        }).catch((err) => {
            console.error("Erro ao desligar a câmera", err);
        });
    }
}
