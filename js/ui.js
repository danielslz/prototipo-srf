/* Núcleo da interface: estado da tela, navegação, toasts, modais e painel da demonstração. */
"use strict";

const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ABAS = [
  { id: "filmes", rotulo: "Filmes", icone: "filmes" },
  { id: "scan", rotulo: "Scan", icone: "scan" },
  { id: "paravoce", rotulo: "Para você", icone: "estrela" },
  { id: "clubes", rotulo: "Clubes", icone: "clubes" },
  { id: "feed", rotulo: "Feed", icone: "feed" },
];

const ICONES = {
  filmes: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.5"/>',
  estrela: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  clubes: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/>',
  feed: '<path d="M4 5h16v11H9l-5 4z"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  coracao: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
  marca: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  comentario: '<path d="M4 5h16v11H9l-5 4z"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  tocar: '<path d="M8 5v14l11-7z"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
};
const icone = (nome, cls) => `<svg class="ic ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;

const UI = {
  pilha: [{ tela: "entrada", params: {} }],
  aba: "filmes",
  rascunho: {},
  modal: null,
  toast: null,
  cache: { filmes: null, clubes: null },
  modoAuth: "entrar",
  msgAuth: null,
  atorCtx: null,
  foto: null,
  resultado: null,
  clubeVis: null,
  filtroGenero: null,
  camNegada: false,
  rapido: false,
  temporizador: null,
};

const telaAtual = () => UI.pilha[UI.pilha.length - 1];
const logado = () => !!SESSAO.usuarioId;

/* ---------- navegação ---------- */
function ir(tela, params) { UI.pilha.push({ tela, params: params || {} }); render(); }
function voltar() { if (UI.pilha.length > 1) UI.pilha.pop(); UI.modal = null; render(); }
function substituir(tela, params) { UI.pilha[UI.pilha.length - 1] = { tela, params: params || {} }; render(); }

function abrirAba(aba) {
  UI.aba = aba;
  UI.pilha = [{ tela: aba, params: {} }];
  UI.modal = null;
  if (aba === "filmes") UI.cache.filmes = catalogo();
  if (aba === "clubes") UI.cache.clubes = listarClubes();
  render();
}

function abrirEntrada(texto, tipo) {
  UI.pilha = [{ tela: "entrada", params: {} }];
  UI.modal = null;
  UI.msgAuth = texto ? { tipo: tipo || "info", texto } : null;
  render();
}

/* ---------- avisos ---------- */
function toast(texto, tipo) {
  UI.toast = { texto, tipo: tipo || "info" };
  clearTimeout(UI.temporizador);
  if (!UI.rapido) UI.temporizador = setTimeout(() => { UI.toast = null; desenharToast(); }, 4200);
  desenharToast();
}
function desenharToast() {
  const el = $("#toast");
  if (!el) return;
  if (!UI.toast) { el.className = "toast"; el.textContent = ""; return; }
  el.className = `toast visivel ${UI.toast.tipo}`;
  el.textContent = UI.toast.texto;
}

/* Trata o resultado de uma chamada. Devolve true quando houve erro (e ele já foi mostrado). */
function tratar(r) {
  if (r.ok) return false;
  if (r.erro === "sessao") {
    sair();
    abrirEntrada(r.msg, "erro");
    return true;
  }
  toast(r.msg, "erro");
  return true;
}

function abrirModal(m) { UI.modal = m; render(); }
function fecharModal() { UI.modal = null; render(); }

/* ---------- peças visuais ---------- */
function posterEstilo(f) {
  const [a, b] = CORES_POSTER[(f.id - 1) % CORES_POSTER.length];
  return `background:linear-gradient(160deg, ${a}, ${b})`;
}
const poster = (f, cls) => `<div class="poster ${cls || ""}" style="${posterEstilo(f)}"><span>${esc(f.titulo)}</span></div>`;

function avatar(ator, cls) {
  const cores = ["#1f3a73", "#7a2e2e", "#2e6a5e", "#5c2a59", "#6b3a1f", "#274b66"];
  const ini = ator.nome.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return `<span class="avatar ${cls || ""}" style="background:${cores[ator.id % cores.length]}">${esc(ini)}</span>`;
}
function avatarUsuario(nome, id) { return avatar({ id: id || 0, nome }); }

function estrelas(nota, filmeId, editavel) {
  let h = '<div class="estrelas" role="group" aria-label="Nota">';
  for (let i = 1; i <= 5; i++) {
    const cheia = nota >= i ? 100 : nota >= i - 0.5 ? 50 : 0;
    h += `<span class="estrela"><svg class="base" viewBox="0 0 24 24">${ICONES.estrela}</svg>` +
      `<svg class="cheia" viewBox="0 0 24 24" style="clip-path: inset(0 ${100 - cheia}% 0 0)">${ICONES.estrela}</svg>`;
    if (editavel) {
      h += `<button class="metade e" data-acao="nota" data-id="${filmeId}" data-nota="${i - 0.5}" aria-label="Nota ${fmtNota(i - 0.5)}"></button>` +
        `<button class="metade d" data-acao="nota" data-id="${filmeId}" data-nota="${i}" aria-label="Nota ${fmtNota(i)}"></button>`;
    }
    h += "</span>";
  }
  return h + "</div>";
}

function fotoSvg(f, grande) {
  const w = grande ? 320 : 96, h = grande ? 320 : 96;
  const fundo = { rosto: "#dfe6f7", cena: "#f3e9d8", cartaz: "#2a3b6b", paisagem: "#cfe6f5", vazio: "#f1f1f1", arquivo: "#dfe6f7" }[f.tipo] || "#dfe6f7";
  let m = "";
  if (f.tipo === "rosto" || f.tipo === "arquivo") {
    const p = f.id === "f6" ? 0.55 : 1;
    m = `<g transform="translate(160 170) scale(${p})"><circle r="80" fill="${f.cor}"/><circle cx="-28" cy="-12" r="8" fill="#222"/><circle cx="28" cy="-12" r="8" fill="#222"/>` +
      `<path d="M-30 30q30 28 60 0" stroke="#222" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-80 -30q80-90 160 0" fill="#3a2a22"/></g>`;
  } else if (f.tipo === "cena") {
    m = `<rect x="0" y="210" width="320" height="110" fill="#b9a58a"/><g transform="translate(110 150)"><circle r="46" fill="${f.cor}"/><circle cx="-16" cy="-6" r="5" fill="#222"/><circle cx="16" cy="-6" r="5" fill="#222"/><path d="M-16 16q16 14 32 0" stroke="#222" stroke-width="4" fill="none"/></g>` +
      `<g transform="translate(220 160)"><circle r="40" fill="#c98f6b"/><circle cx="-14" cy="-6" r="5" fill="#222"/><circle cx="14" cy="-6" r="5" fill="#222"/><path d="M-14 14q14 12 28 0" stroke="#222" stroke-width="4" fill="none"/></g>`;
  } else if (f.tipo === "cartaz") {
    m = `<rect x="70" y="30" width="180" height="260" rx="8" fill="#4d7ad6"/><circle cx="160" cy="120" r="46" fill="${f.cor}"/><rect x="100" y="200" width="120" height="14" rx="7" fill="#fff"/><rect x="120" y="226" width="80" height="10" rx="5" fill="#cbd5ee"/>`;
  } else if (f.tipo === "paisagem") {
    m = `<circle cx="240" cy="80" r="34" fill="#f6d365"/><path d="M0 250l90-110 70 80 60-60 100 90v70H0z" fill="#4f8f6b"/>`;
  } else {
    m = `<path d="M90 50h100l50 50v170H90z" fill="#fff" stroke="#999" stroke-width="6" stroke-dasharray="10 8"/><text x="160" y="190" text-anchor="middle" font-size="34" fill="#888" font-family="Arial">0 KB</text>`;
  }
  return `<svg class="foto-svg" viewBox="0 0 320 320" width="${w}" height="${h}" role="img" aria-label="${esc(f.nome)}"><rect width="320" height="320" fill="${fundo}"/>${m}</svg>`;
}

/* ---------- desenho geral ---------- */
function renderPainelDemo() {
  const el = $("#painel");
  if (!el) return;
  const flag = (k, rotulo) => `<label class="flag"><input type="checkbox" data-p="flag" data-k="${k}" ${SIM[k] ? "checked" : ""}/> ${rotulo}</label>`;
  const opcoes = (lista, nome) => lista.map((x) => `<option value="${x.id}">${esc(x[nome])}</option>`).join("");
  const eventos = DB.eventos.slice(0, 8).map((e) => `<li>${esc((usuarioPorId(e.usuario) || { nome: "?" }).nome.split(" ")[0])}: ${esc(e.texto)}</li>`).join("");
  el.innerHTML = `
    <h2>Painel da demonstração</h2>
    <p class="ajuda">Este painel não faz parte do aplicativo. Ele simula condições do sistema para mostrar os cenários alternativos e de exceção.</p>
    <h3>Conta de exemplo</h3>
    <p class="ajuda">ana@exemplo.com, senha 123456. Uma conta nova começa sem histórico.</p>
    <h3>Condições simuladas</h3>
    ${flag("offline", "Sem conexão com o sistema")}
    ${flag("sessaoExpirada", "Sessão expirada")}
    ${flag("cameraNegada", "Permissão de câmera negada")}
    ${flag("mlIndisponivel", "Serviço de visão indisponível")}
    ${flag("fonteExternaIndisponivel", "Fonte externa indisponível")}
    ${flag("catalogoVazio", "Catálogo vazio")}
    ${flag("falhaGravar", "Falha ao gravar o perfil")}
    <h3>Alterar dados do sistema</h3>
    <div class="linha-p"><select id="p-filme">${opcoes(DB.filmes, "titulo")}</select><button data-p="rmFilme">Remover filme</button></div>
    <div class="linha-p"><select id="p-ator">${opcoes(DB.atores, "nome")}</select><button data-p="rmAtor">Remover ator</button></div>
    <div class="linha-p"><select id="p-clube">${opcoes(DB.clubes, "nome")}</select><button data-p="rmClube">Remover clube</button></div>
    <h3>Repetir uma ação</h3>
    <button class="largo" data-p="seguirMim">Seguir a mim mesmo</button>
    <button class="largo" data-p="seguirDeNovo">Seguir de novo quem já sigo</button>
    <button class="largo" data-p="entrarDeNovo">Entrar de novo em clube onde já sou membro</button>
    <h3>Eventos de interação registrados</h3>
    <ul class="eventos">${eventos || "<li>Nenhum evento ainda.</li>"}</ul>
    <button class="largo reiniciar" data-p="reiniciar">Reiniciar a demonstração</button>`;
}

function render() {
  const cel = $("#celular");
  if (!cel) return;
  const antes = $(".conteudo", cel);
  const rolagem = antes ? antes.scrollTop : 0;
  const mesma = cel.dataset.tela === JSON.stringify(telaAtual());
  const t = telaAtual();
  const def = TELAS[t.tela](t.params);
  if (def.sessao) { sair(); abrirEntrada(def.msg, "erro"); return; }
  const comAbas = def.abas !== false && logado();
  const raiz = ABAS.some((a) => a.id === t.tela);
  let topo = "";
  if (def.semTopo !== true) {
    topo = `<header class="topo">` +
      (raiz || def.semVoltar ? `<span class="topo-esq"></span>` : `<button class="btn-icone" data-acao="voltar" aria-label="Voltar">${icone("voltar")}</button>`) +
      `<h1>${esc(def.titulo)}</h1>` +
      (raiz && logado() ? `<button class="btn-icone" data-acao="abrirPerfil" aria-label="Perfil">${icone("perfil")}</button>` : `<span class="topo-dir"></span>`) +
      `</header>`;
  }
  const abas = comAbas ? `<nav class="abas" aria-label="Seções">${ABAS.map((a) =>
    `<button class="aba ${UI.aba === a.id ? "ativa" : ""}" data-acao="aba" data-id="${a.id}">${icone(a.icone)}<span>${a.rotulo}</span></button>`).join("")}</nav>` : "";
  cel.innerHTML = `<div class="barra-estado"><span>9:41</span><span class="ilha"></span><span>5G</span></div>` +
    topo + `<main class="conteudo ${def.classe || ""}">${def.corpo}</main>` + abas +
    `<div id="toast" class="toast"></div>` + (UI.modal ? desenharModal(UI.modal) : "");
  cel.dataset.tela = JSON.stringify(telaAtual());
  const novo = $(".conteudo", cel);
  if (novo && mesma) novo.scrollTop = rolagem;
  desenharToast();
  renderPainelDemo();
  if (def.depois) def.depois();
}

function desenharModal(m) {
  const botoes = (m.botoes || []).map((b) =>
    `<button class="botao ${b.tipo || "sec"}" data-acao="${b.acao}" ${b.id != null ? `data-id="${esc(b.id)}"` : ""}>${esc(b.rotulo)}</button>`).join("");
  return `<div class="modal-fundo" data-acao="fecharModal"><div class="modal" role="dialog" aria-modal="true" data-parar="1">` +
    `<h2>${esc(m.titulo)}</h2>${typeof m.corpo === "function" ? m.corpo() : (m.corpo || "")}${m.erro ? `<p class="aviso erro">${esc(m.erro)}</p>` : ""}` +
    (botoes ? `<div class="modal-botoes">${botoes}</div>` : "") + `</div></div>`;
}
