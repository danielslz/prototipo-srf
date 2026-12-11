/* Ligação dos eventos e abertura do protótipo. */
"use strict";

function ligarEventos() {
  const cel = $("#celular");

  cel.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-acao]");
    if (!el) return;
    if (el.classList.contains("modal-fundo") && ev.target.closest(".modal")) return;
    if (el.tagName === "INPUT") return;
    const f = ACOES[el.dataset.acao];
    if (f) f(el, ev);
  });

  cel.addEventListener("change", (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.acao === "arquivo") {
      const file = el.files && el.files[0];
      if (!file) return;
      const nomes = ["A", "B", "C", "D"];
      let h = 0;
      for (const ch of file.name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
      UI.foto = { id: "up", nome: file.name, tipo: "arquivo", tamanho: file.size, cor: "#e9b996",
        url: URL.createObjectURL(file), resultado: file.size === 0 ? "ARQUIVO_VAZIO" : nomes[h % 4] };
      UI.rascunho.msgPrevia = "";
      ir("previa");
      return;
    }
    if (el.dataset && el.dataset.campo) UI.rascunho[el.dataset.campo] = el.value;
  });

  cel.addEventListener("input", (ev) => {
    const el = ev.target;
    if (!el.dataset || !el.dataset.campo) return;
    UI.rascunho[el.dataset.campo] = el.value;
    if (el.dataset.contador) {
      const c = document.getElementById(el.dataset.contador);
      const max = MAX_CONTADOR[el.dataset.contador] || 500;
      if (c) { c.textContent = `${el.value.length}/${max}`; c.classList.toggle("estouro", el.value.length > max); }
    }
  });

  cel.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    const el = ev.target;
    const campo = el.dataset && el.dataset.campo;
    const params = telaAtual().params;
    if (campo === "msg") { ev.preventDefault(); ACOES.enviarMsg(); }
    else if (campo === "comentario") { ev.preventDefault(); ACOES.comentar({ dataset: { id: params.id } }); }
    else if (campo === "notaDigitada") { ev.preventDefault(); ACOES.notaDigitada({ dataset: { id: params.id } }); }
    else if (campo === "nomeClube") { ev.preventDefault(); ACOES.criarClube(); }
  });

  cel.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (ev.target.dataset.form === "auth") ACOES.enviarAuth();
  });

  const painel = $("#painel");
  painel.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-p]");
    if (b && ACOES_PAINEL[b.dataset.p]) ACOES_PAINEL[b.dataset.p]();
  });
  painel.addEventListener("change", (ev) => {
    const el = ev.target;
    if (el.dataset.p === "flag") {
      SIM[el.dataset.k] = el.checked;
      if (el.dataset.k === "cameraNegada") UI.camNegada = false;
      renderPainelDemo();
    }
  });

  $("#botao-painel").addEventListener("click", () => document.body.classList.toggle("painel-aberto"));
}

/* Atalhos de endereço usados para conferir telas: ?u=ana&ir=ficha:3 */
function aplicarParametros() {
  const q = new URLSearchParams(location.search);
  if (q.get("rapido")) UI.rapido = true;
  (q.get("sim") || "").split(",").filter(Boolean).forEach((k) => { if (k in SIM) SIM[k] = true; });
  const u = q.get("u");
  if (u === "ana") { entrar("ana@exemplo.com", "123456"); abrirAba("filmes"); }
  if (u === "novo") {
    registrar("Novo Usuário", "novo@exemplo.com", "123456");
    entrar("novo@exemplo.com", "123456");
    abrirAba("filmes");
  }
  (q.get("ir") || "").split(",").filter(Boolean).forEach((passo) => {
    const [t, a, b] = passo.split(":");
    const el = (id, extra) => ({ dataset: Object.assign({ id }, extra || {}) });
    if (ABAS.some((x) => x.id === t)) abrirAba(t);
    else if (t === "ficha") ACOES.abrirFicha(el(a));
    else if (t === "ator") ACOES.verAtor(el(a));
    else if (t === "clube") abrirClubeId(Number(a));
    else if (t === "galeria") { if (a === "camera") ACOES.tirarFoto(); else ACOES.galeria(); }
    else if (t === "previa") ACOES.escolherFoto(el(a));
    else if (t === "enviar") { UI.rapido = true; ACOES.enviarFoto(); }
    else if (t === "perfil") ACOES.abrirPerfil();
    else if (t === "meugosto") { ACOES.abrirPerfil(); ACOES.meuGosto(); }
    else if (t === "post") ACOES.abrirPost(el(a));
    else if (t === "perfilpub") ACOES.verPerfil({ dataset: { tipo: a, id: b } });
    else if (t === "criarclube") ACOES.criarClubeAbrir();
    else if (t === "definirfilme") ACOES.definirFilmeAbrir();
    else if (t === "cadastro") ACOES.modoAuth(el("criar"));
  });
  if (q.has("teste")) {
    const s = document.createElement("script");
    s.src = "js/teste.js";
    document.body.appendChild(s);
  }
}

window.addEventListener("error", (e) => {
  const d = document.createElement("pre");
  d.id = "erro-js";
  d.textContent = `Erro: ${e.message} (${e.filename}:${e.lineno})`;
  d.style.cssText = "position:fixed;left:0;bottom:0;background:#fee;color:#900;padding:4px;z-index:9;font-size:11px;margin:0";
  document.body.appendChild(d);
});

window.addEventListener("DOMContentLoaded", () => {
  ligarEventos();
  render();
  aplicarParametros();
});
