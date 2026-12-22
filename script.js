let saldoAtual = parseFloat(localStorage.getItem('ng2x_saldo')) || 100.00;
let historicoSalvo = JSON.parse(localStorage.getItem('ng2x_historico')) || [];
let nomeJogador = localStorage.getItem('ng2x_nome') || "Jogador VIP";

let jogoAtual = "", simboloPrincipal = "🐯", girando = false;
const simbolosBase = ["🧧", "🏮", "🪙", "💎", "🍊", "💰"];


function formatarMoeda(v) { return v.toFixed(2).replace('.', ','); }

function atualizarTela() {
    document.getElementById('valor-saldo').innerText = formatarMoeda(saldoAtual);
    document.getElementById('nome-usuario').innerText = `😎 ${nomeJogador}`;
    localStorage.setItem('ng2x_saldo', saldoAtual.toString());
    localStorage.setItem('ng2x_historico', JSON.stringify(historicoSalvo));
    localStorage.setItem('ng2x_nome', nomeJogador);
}

function mudarNome() {
    const novo = prompt("Digite seu nome de jogador:", nomeJogador);
    if (novo && novo.trim()) { nomeJogador = novo.trim(); atualizarTela(); }
}

function resetarConta() {
    if (confirm("Deseja resetar seu saldo para R$ 100,00 e limpar o histórico?")) {
        saldoAtual = 100.00; historicoSalvo = [];
        atualizarTela();
        document.getElementById('lista-historico').innerHTML = '<tr class="vazio"><td colspan="5">Nenhuma aposta ainda.</td></tr>';
    }
}

function registrarAposta(jogo, aposta, ganhou, premio) {
    historicoSalvo.unshift({ jogo, aposta, ganhou, premio });
    if (historicoSalvo.length > 20) historicoSalvo.pop();
    atualizarTela();
    renderizarHistorico();
}

function renderizarHistorico() {
    const tbody = document.getElementById('lista-historico');
    if (historicoSalvo.length === 0) return;
    tbody.innerHTML = '';
    historicoSalvo.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><b>${item.jogo}</b></td><td>😎 ${nomeJogador}</td><td>R$ ${formatarMoeda(item.aposta)}</td>
            <td class="${item.ganhou ? 'ganhou-texto' : 'perdeu-texto'}">${item.ganhou ? 'Vitória' : 'Derrota'}</td>
            <td class="${item.ganhou ? 'ganhou-texto' : ''}">R$ ${formatarMoeda(item.premio)}</td>`;
        tbody.appendChild(tr);
    });
}

function filtrarJogos() {
    const termo = document.getElementById('busca').value.toLowerCase();
    document.querySelectorAll('.tile').forEach(c => c.style.display = c.getAttribute('data-nome').includes(termo) ? 'flex' : 'none');
}

function enviarMensagemChat(e) {
    e.preventDefault();
    const input = document.getElementById('input-chat');
    if (!input.value.trim()) return;
    const div = document.createElement('div');
    div.className = 'msg';
    div.innerHTML = `<b>😎 ${nomeJogador}:</b> ${input.value}`;
    const box = document.getElementById('chat-mensagens');
    box.appendChild(div); box.scrollTop = box.scrollHeight; input.value = '';
}

document.getElementById('btn-depositar').onclick = () => {
    const v = parseFloat(prompt("Valor do depósito fictício:"));
    if (!isNaN(v) && v > 0) { saldoAtual += v; atualizarTela(); }
};

function fecharModais() {
    if (girando || crashAtivo || minesAtivo) return alert("Finalize a rodada atual antes de fechar!");
    document.querySelectorAll('.modal').forEach(m => m.classList.add('oculto'));
}
// ROLETA SLOTS
function abrirJogo(nome, simbolo) {
    jogoAtual = nome; simboloPrincipal = simbolo;
    document.getElementById('titulo-jogo-modal').innerText = `${simbolo} ${nome}`;
    document.getElementById('mensagem-resultado').innerText = "Alinhe 3 iguais no meio para ganhar 2X!";
    document.getElementById('mensagem-resultado').style.color = "#fff";
    preencherSlots();
    document.getElementById('modal-jogo').classList.remove('oculto');
}

function preencherSlots() {
    const lista = [...simbolosBase, simboloPrincipal];
    document.querySelectorAll('.slot').forEach(s => s.innerText = lista[Math.floor(Math.random() * lista.length)]);
}

function girarRoleta() {
    if (girando) return;
    const aposta = parseFloat(document.getElementById('valor-aposta').value);
    if (saldoAtual < aposta) return alert("Saldo insuficiente!");

    girando = true; saldoAtual -= aposta; atualizarTela();
    const btn = document.getElementById('btn-girar'), msg = document.getElementById('mensagem-resultado');
    btn.disabled = true; msg.innerText = "Girando..."; msg.style.color = "#f5b014";

    const loop = setInterval(preencherSlots, 90);
    setTimeout(() => {
        clearInterval(loop);
        const slots = document.querySelectorAll('.slot');
        const ganhou = Math.random() < 0.4;
        if (ganhou) {
            slots[3].innerText = slots[4].innerText = slots[5].innerText = simboloPrincipal;
            const premio = aposta * 2; saldoAtual += premio;
            msg.innerText = `🎉 GANHOU 2X! + R$ ${formatarMoeda(premio)}`; msg.style.color = "#00e676";
            registrarAposta(jogoAtual, aposta, true, premio);
        } else {
            slots[3].innerText = "🍒"; slots[4].innerText = "🔔"; slots[5].innerText = "🍊";
            msg.innerText = "😢 Não foi dessa vez!"; msg.style.color = "#ff5252";
            registrarAposta(jogoAtual, aposta, false, 0);
        }
        girando = false; btn.disabled = false;
    }, 1000);
}

// CRASH
let crashAtivo = false, crashMult = 1.00, crashAposta = 0, crashLoop = null, pontoExplosao = 1.5;

function abrirCrash() {
    document.getElementById('crash-mult').innerText = "1.00x";
    document.getElementById('crash-mult').style.color = "#00e676";
    document.getElementById('foguete-icone').innerText = "🚀";
    document.getElementById('crash-msg').innerText = "Aposte e clique em SACAR antes de explodir!";
    document.getElementById('modal-crash').classList.remove('oculto');
}

function acaoCrash() {
    const btn = document.getElementById('btn-crash-acao');
    if (!crashAtivo) {
        crashAposta = parseFloat(document.getElementById('crash-aposta').value);
        if (saldoAtual < crashAposta) return alert("Saldo insuficiente!");

        saldoAtual -= crashAposta; atualizarTela();
        crashAtivo = true; crashMult = 1.00;
        pontoExplosao = (Math.random() < 0.25) ? 1.15 : (1.2 + Math.random() * 4.5);

        btn.innerText = "💰 SACAR AGORA"; btn.style.background = "#f5b014";
        document.getElementById('foguete-icone').innerText = "🚀🔥";
        document.getElementById('crash-msg').innerText = "Subindo... Clique para sacar!";

        crashLoop = setInterval(() => {
            crashMult += 0.05;
            document.getElementById('crash-mult').innerText = crashMult.toFixed(2) + "x";
            if (crashMult >= pontoExplosao) {
                clearInterval(crashLoop); crashAtivo = false;
                document.getElementById('foguete-icone').innerText = "💥";
                document.getElementById('crash-mult').style.color = "#ff5252";
                document.getElementById('crash-msg').innerText = `💥 Explodiu em ${crashMult.toFixed(2)}x! Você perdeu.`;
                btn.innerText = "🚀 APOSTAR"; btn.style.background = "#00e676";
                registrarAposta("Crash 2X", crashAposta, false, 0);
            }
        }, 120);
    } else {
        clearInterval(crashLoop); crashAtivo = false;
        const premio = crashAposta * crashMult;
        saldoAtual += premio;
        document.getElementById('crash-msg').innerText = `🎉 Sacou em ${crashMult.toFixed(2)}x! Ganhou R$ ${formatarMoeda(premio)}`;
        btn.innerText = "🚀 APOSTAR"; btn.style.background = "#00e676";
        registrarAposta("Crash 2X", crashAposta, true, premio);
    }
}

// MINES
let minesAtivo = false, minesAposta = 0, minesPremio = 0, bombasPos = [];

function abrirMines() {
    desenharTabuleiroMines(false);
    document.getElementById('mines-msg').innerText = "Clique em INICIAR e ache diamantes 💎";
    document.getElementById('modal-mines').classList.remove('oculto');
}

function desenharTabuleiroMines(habilitado) {
    const grid = document.getElementById('grid-mines');
    grid.innerHTML = '';
    for (let i = 0; i < 16; i++) {
        const cel = document.createElement('button');
        cel.innerText = "❓";
        cel.style.cssText = "height:52px; font-size:22px; background:#1f1b42; border:1px solid #383270; border-radius:8px; cursor:pointer; color:#fff;";
        if (habilitado) cel.onclick = () => clicarMina(i, cel);
        grid.appendChild(cel);
    }
}

function acaoMines() {
    const btn = document.getElementById('btn-mines-acao');
    if (!minesAtivo) {
        minesAposta = parseFloat(document.getElementById('mines-aposta').value);
        if (saldoAtual < minesAposta) return alert("Saldo insuficiente!");

        saldoAtual -= minesAposta; atualizarTela();
        minesAtivo = true; minesPremio = minesAposta;
        bombasPos = [];
        while (bombasPos.length < 3) {
            const r = Math.floor(Math.random() * 16);
            if (!bombasPos.includes(r)) bombasPos.push(r);
        }
        desenharTabuleiroMines(true);
        btn.innerText = `💰 SACAR R$ ${formatarMoeda(minesPremio)}`; btn.style.background = "#f5b014";
        document.getElementById('mines-msg').innerText = "Escolha um quadrado (3 bombas escondidas)!";
    } else {
        minesAtivo = false; saldoAtual += minesPremio;
        document.getElementById('mines-msg').innerText = `🎉 Você sacou R$ ${formatarMoeda(minesPremio)}!`;
        btn.innerText = "💣 INICIAR"; btn.style.background = "#00e676";
        registrarAposta("Mines 2X", minesAposta, true, minesPremio);
    }
}

function clicarMina(idx, cel) {
    if (!minesAtivo || cel.disabled) return;
    cel.disabled = true;
    const btn = document.getElementById('btn-mines-acao');

    if (bombasPos.includes(idx)) {
        cel.innerText = "💣"; cel.style.background = "#7f1d1d";
        minesAtivo = false;
        document.getElementById('mines-msg').innerText = "💥 BOOM! Você acertou uma bomba!";
        btn.innerText = "💣 INICIAR"; btn.style.background = "#00e676";
        registrarAposta("Mines 2X", minesAposta, false, 0);
    } else {
        cel.innerText = "💎"; cel.style.background = "#065f46";
        minesPremio *= 1.35;
        btn.innerText = `💰 SACAR R$ ${formatarMoeda(minesPremio)}`;
        document.getElementById('mines-msg').innerText = `💎 Diamante! Prêmio atual: R$ ${formatarMoeda(minesPremio)}`;
    }function resgatarBonusDiario() {
    saldoAtual += 50.00;
    atualizarTela();
    alert("🎁 Parabéns! Você resgatou R$ 50,00 de Bônus Diário!");
}

function filtrarCategoria(cat, btn) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
    if (btn && btn.classList.contains('tab')) btn.classList.add('ativo');
    document.querySelectorAll('.poster').forEach(p => {
        p.style.display = (cat === 'todos' || p.getAttribute('data-cat') === cat) ? 'flex' : 'none';
    });
}

}

atualizarTela();
renderizarHistorico();
