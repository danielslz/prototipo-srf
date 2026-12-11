/* Ações da interface: cada uma responde a um toque e chama as regras do sistema. */
"use strict";

const idDe = (el) => Number(el.dataset.id);
const MAX_CONTADOR = { "contador-post": 500, "contador-clube": 120 };

function processar() {
  const r = descobrir(UI.foto);
  if (!r.ok) {
    if (r.erro === "sessao") { tratar(r); return; }
    substituir("erroScan", { msg: r.msg, tentar: r.erro === "ml" || r.erro === "conexao" });
    return;
  }
  UI.resultado = r;
  UI.foto = null; // a foto é descartada depois do processamento
  UI.pilha = [{ tela: "scan", params: {} }, { tela: "resultado", params: {} }];
  render();
}
function iniciarProcessamento() {
  if (UI.rapido) processar(); else setTimeout(processar, 1500);
}

function abrirClubeId(id) {
  const r = detalheClube(id);
  if (!r.ok) {
    toast(r.msg, "erro");
    if (r.erro === "clube_nao_encontrado") { UI.cache.clubes = listarClubes(); render(); }
    return;
  }
  UI.clubeVis = r;
  ir("clube", { id });
}
function atualizarClube() {
  const id = telaAtual().params.id;
  const r = detalheClube(id);
  if (!r.ok) { toast(r.msg, "erro"); voltar(); return; }
  UI.clubeVis = r;
  render();
}
function ofertaEntrarNoClube() {
  abrirModal({
    titulo: "Você não é membro",
    corpo: "<p>Somente membros podem discutir e votar neste clube. Deseja entrar agora?</p>",
    botoes: [{ rotulo: "Agora não", acao: "fecharModal" }, { rotulo: "Entrar no clube", acao: "entrarDoDetalhe", tipo: "" }],
  });
}

const ACOES = {
  voltar() { voltar(); },
  aba(el) { abrirAba(el.dataset.id); },
  fecharModal() { fecharModal(); },
  abrirPerfil() { ir("perfil"); },
  sair() { sair(); abrirEntrada(); },
  recarregar() { render(); },

  /* UC-01 */
  modoAuth(el) { UI.modoAuth = el.dataset.id; UI.msgAuth = null; render(); },
  preencherExemplo() {
    UI.modoAuth = "entrar"; UI.rascunho.email = "ana@exemplo.com"; UI.rascunho.senha = "123456"; UI.msgAuth = null; render();
  },
  usarContaExistente() { UI.modoAuth = "entrar"; UI.rascunho.senha = ""; UI.msgAuth = null; render(); },
  enviarAuth() {
    const R = UI.rascunho;
    const retry = { rotulo: "Tentar novamente", acao: "enviarAuth" };
    if (UI.modoAuth === "criar") {
      const r = registrar(R.nome, R.email, R.senha);
      if (r.ok) {
        UI.modoAuth = "entrar"; R.senha = "";
        UI.msgAuth = { tipo: "ok", texto: "Conta criada. Agora entre com seu e-mail e senha." };
      } else if (r.erro === "email_existente") {
        UI.msgAuth = { tipo: "atencao", texto: r.msg, botao: { rotulo: "Entrar com esta conta", acao: "usarContaExistente" } };
      } else {
        UI.msgAuth = { tipo: "erro", texto: r.msg, botao: r.erro === "conexao" ? retry : null };
      }
    } else {
      const r = entrar(R.email, R.senha);
      if (r.ok) { SIM.sessaoExpirada = false; UI.msgAuth = null; R.senha = ""; abrirAba("filmes"); return; }
      UI.msgAuth = { tipo: "erro", texto: r.msg, botao: r.erro === "conexao" ? retry : null };
    }
    render();
  },

  /* UC-06, UC-05 e UC-07 */
  filtro(el) { UI.filtroGenero = el.dataset.id || null; render(); },
  recarregarFilmes() { UI.cache.filmes = catalogo(); render(); },
  abrirFicha(el) {
    const id = idDe(el);
    const r = ficha(id);
    if (!r.ok) {
      toast(r.msg, "erro");
      if (r.erro === "filme_nao_encontrado") { UI.cache.filmes = catalogo(); render(); }
      return;
    }
    UI.rascunho.notaDigitada = "";
    ir("ficha", { id });
  },
  nota(el) {
    const r = avaliar(idDe(el), Number(el.dataset.nota));
    if (tratar(r)) { if (r.erro === "filme_nao_encontrado") { UI.cache.filmes = catalogo(); render(); } return; }
    toast(`Avaliação registrada: ${fmtNota(r.nota)}.`, "ok");
    render();
  },
  notaDigitada(el) {
    const r = avaliar(idDe(el), UI.rascunho.notaDigitada);
    if (tratar(r)) return;
    UI.rascunho.notaDigitada = "";
    toast(`Avaliação registrada: ${fmtNota(r.nota)}.`, "ok");
    render();
  },
  curtirFilme(el) {
    const r = curtirFilme(idDe(el));
    if (tratar(r)) return;
    toast(r.ativo ? "Filme curtido." : "Curtida removida.", "ok"); render();
  },
  salvarFilme(el) {
    const r = salvarFilme(idDe(el));
    if (tratar(r)) return;
    toast(r.ativo ? "Filme salvo." : "Filme removido dos salvos.", "ok"); render();
  },
  trailer(el) {
    const f = filmePorId(idDe(el));
    if (!f) return;
    abrirModal({
      titulo: `Trailer de ${f.titulo}`,
      corpo: `<div class="player" style="${posterEstilo(f)}"><span class="play">${icone("tocar")}</span></div><p class="muted">Trailer simulado no protótipo.</p>`,
      botoes: [{ rotulo: "Fechar", acao: "fecharModal" }],
    });
  },

  /* UC-02 e UC-03 */
  tirarFoto() {
    if (SIM.cameraNegada) { UI.camNegada = true; render(); return; }
    UI.camNegada = false;
    ir("galeria", { modo: "camera" });
  },
  galeria() { UI.camNegada = false; ir("galeria", { modo: "galeria" }); },
  escolherFoto(el) {
    UI.foto = Object.assign({}, FOTOS_EXEMPLO.find((f) => f.id === el.dataset.id));
    UI.rascunho.msgPrevia = "";
    ir("previa");
  },
  enviarFoto() {
    const r = enviarFoto(UI.foto);
    if (!r.ok) {
      if (r.erro === "imagem_vazia") { UI.rascunho.msgPrevia = r.msg; render(); } else tratar(r);
      return;
    }
    UI.rascunho.msgPrevia = "";
    ir("processando");
    iniciarProcessamento();
  },
  tentarDeNovo() { substituir("processando"); iniciarProcessamento(); },

  /* UC-04 e seguir */
  verAtor(el) {
    const id = idDe(el);
    const r = paginaAtor(id);
    if (!r.ok) { toast(r.msg, "erro"); return; }
    ir("ator", { id });
  },
  seguir(el) {
    const r = seguir(el.dataset.tipo, idDe(el));
    if (tratar(r)) return;
    toast(r.jaSegue ? r.msg : "Agora você segue este perfil.", r.jaSegue ? "info" : "ok");
    render();
  },
  deixarSeguir(el) {
    const r = deixarDeSeguir(el.dataset.tipo, idDe(el));
    if (tratar(r)) return;
    toast("Você deixou de seguir. As publicações desse perfil saíram do feed.", "info");
    render();
  },

  /* UC-08 */
  recomAtor(el) { UI.atorCtx = idDe(el); abrirAba("paravoce"); },
  limparAtor() { UI.atorCtx = null; render(); },

  /* UC-13 */
  meuGosto() { ir("meugosto"); },
  ocultar(el) {
    const g = el.dataset.id;
    const oculto = (DB.ocultos[SESSAO.usuarioId] || []).includes(g);
    const r = ajustarGeneroOculto(g, !oculto);
    if (tratar(r)) return;
    toast(oculto ? `${g} voltou às sugestões.` : `${g} não aparece mais como único gênero das sugestões.`, "ok");
    render();
  },
  zerarPerfil() {
    abrirModal({
      titulo: "Zerar o perfil de gosto?",
      corpo: "<p>Isto apaga as avaliações usadas para aprender o seu gosto. A conta é mantida e as sugestões voltam a seguir a popularidade.</p>",
      botoes: [{ rotulo: "Cancelar", acao: "fecharModal" }, { rotulo: "Zerar perfil", acao: "confirmarZerar", tipo: "perigo" }],
    });
  },
  confirmarZerar() {
    UI.modal = null;
    const r = zerarPerfil();
    if (tratar(r)) { render(); return; }
    toast("Perfil zerado. As sugestões voltaram à popularidade.", "ok");
    render();
  },

  /* UC-09 */
  recarregarClubes() { UI.cache.clubes = listarClubes(); render(); },
  criarClubeAbrir() {
    UI.rascunho.nomeClube = "";
    abrirModal({
      titulo: "Criar clube",
      corpo: () => { const n = (UI.rascunho.nomeClube || "").length; return `<label class="campo"><span>Nome do clube</span>` +
        `<input type="text" data-campo="nomeClube" data-contador="contador-clube" maxlength="200" autocomplete="off" value="${esc(UI.rascunho.nomeClube || "")}"/></label>` +
        `<small id="contador-clube" class="contador ${n > 120 ? "estouro" : ""}">${n}/120</small>`; },
      botoes: [{ rotulo: "Cancelar", acao: "fecharModal" }, { rotulo: "Criar", acao: "criarClube", tipo: "" }],
    });
  },
  criarClube() {
    const r = criarClube(UI.rascunho.nomeClube);
    if (!r.ok) {
      if (r.erro === "validacao") { UI.modal.erro = r.msg; render(); } else { UI.modal = null; tratar(r); render(); }
      return;
    }
    UI.modal = null;
    UI.cache.clubes = listarClubes();
    toast("Clube criado. Você é o dono e o primeiro membro.", "ok");
    abrirClubeId(r.clube.id);
  },
  abrirClube(el) { abrirClubeId(idDe(el)); },
  entrarClube(el) {
    const r = entrarNoClube(idDe(el));
    if (r.ok) toast(r.jaMembro ? r.msg : "Você entrou no clube.", r.jaMembro ? "info" : "ok");
    else { if (!tratar(r)) return; }
    UI.cache.clubes = listarClubes();
    render();
  },
  entrarDoDetalhe() {
    UI.modal = null;
    const r = entrarNoClube(telaAtual().params.id);
    if (!r.ok) { tratar(r); return; }
    toast(r.jaMembro ? r.msg : "Você entrou no clube.", r.jaMembro ? "info" : "ok");
    UI.cache.clubes = listarClubes();
    atualizarClube();
  },

  /* UC-10 */
  definirFilmeAbrir() {
    const c = UI.cache.filmes;
    const base = c && c.ok && c.filmes.length ? c.filmes : catalogo().filmes;
    abrirModal({
      titulo: "Filme da semana",
      corpo: `<div class="lista-modal">${base.map((f) => `<button class="linha-filme" data-acao="definirFilme" data-id="${f.id}">${poster(f, "mini")}` +
        `<span class="linha-texto"><strong>${esc(f.titulo)}</strong><small>${f.ano}</small></span></button>`).join("")}</div>`,
      botoes: [{ rotulo: "Cancelar", acao: "fecharModal" }],
    });
  },
  definirFilme(el) {
    UI.modal = null;
    const r = definirFilmeDaSemana(telaAtual().params.id, idDe(el));
    if (!r.ok) {
      if (r.erro === "sessao") { tratar(r); return; }
      toast(r.msg, "erro");
      if (r.erro === "filme_nao_encontrado") UI.cache.filmes = catalogo();
      render();
      return;
    }
    toast(`Filme da semana: ${r.filme.titulo}.`, "ok");
    atualizarClube();
  },

  /* UC-11 */
  votar(el) {
    const r = votar(telaAtual().params.id, idDe(el));
    if (!r.ok) {
      if (r.oferecerEntrar) { ofertaEntrarNoClube(); return; }
      if (r.erro === "sessao") { tratar(r); return; }
      toast(r.msg, "erro");
      if (r.erro === "filme_nao_encontrado") { atualizarClube(); }
      return;
    }
    toast(r.trocou ? "Voto trocado. A contagem não aumentou." : r.repetiu ? "Você já tinha votado neste filme." : "Voto registrado.", "ok");
    atualizarClube();
  },
  enviarMsg() {
    const r = enviarMensagem(telaAtual().params.id, UI.rascunho.msg);
    if (!r.ok) {
      if (r.oferecerEntrar) { ofertaEntrarNoClube(); return; }
      tratar(r);
      return;
    }
    UI.rascunho.msg = "";
    atualizarClube();
  },

  /* UC-12 */
  publicar() {
    const R = UI.rascunho;
    const r = publicar(R.post, R.postFilme ? Number(R.postFilme) : null);
    if (!r.ok) {
      if (r.erro === "conexao") toast(`${r.msg} O texto foi mantido: toque em Publicar para reenviar.`, "erro"); else tratar(r);
      return;
    }
    R.post = ""; R.postFilme = "";
    toast("Publicado no feed.", "ok");
    render();
  },
  curtirPost(el) { const r = curtirPost(idDe(el)); if (tratar(r)) return; render(); },
  abrirPost(el) { ir("post", { id: idDe(el) }); },
  comentar(el) {
    const r = comentar(idDe(el), UI.rascunho.comentario);
    if (tratar(r)) return;
    UI.rascunho.comentario = "";
    toast("Comentário enviado.", "ok");
    render();
  },
  verPerfil(el) {
    const tipo = el.dataset.tipo, id = idDe(el);
    const r = perfilPublico(tipo, id);
    if (!r.ok) { toast(r.msg, "erro"); return; }
    ir("perfilpub", { tipo, id });
  },
};

/* ---------- ações do painel da demonstração ---------- */
const ACOES_PAINEL = {
  rmFilme() {
    removerFilmeDoCatalogo(Number($("#p-filme").value));
    toast("Painel: o filme saiu do catálogo do sistema. Listas já abertas no aparelho continuam como estavam.", "info");
    renderPainelDemo();
  },
  rmAtor() {
    removerAtorDoCatalogo(Number($("#p-ator").value));
    toast("Painel: o ator saiu do sistema. Listas já abertas no aparelho continuam como estavam.", "info");
    renderPainelDemo();
  },
  rmClube() {
    removerClube(Number($("#p-clube").value));
    toast("Painel: o clube saiu do sistema. A lista já aberta no aparelho continua como estava.", "info");
    renderPainelDemo();
  },
  seguirMim() {
    if (!logado()) { toast("Entre na conta primeiro.", "info"); return; }
    const r = seguir("usuario", SESSAO.usuarioId);
    if (!tratar(r)) { toast(r.msg || "Seguido.", "info"); render(); }
  },
  seguirDeNovo() {
    if (!logado()) { toast("Entre na conta primeiro.", "info"); return; }
    const x = DB.seguindo.find((s) => s.usuario === SESSAO.usuarioId);
    if (!x) { toast("Você ainda não segue ninguém. Siga alguém primeiro.", "info"); return; }
    const r = seguir(x.tipo, x.id);
    if (!tratar(r)) { toast(r.msg || "Seguido.", "info"); render(); }
  },
  entrarDeNovo() {
    if (!logado()) { toast("Entre na conta primeiro.", "info"); return; }
    const c = DB.clubes.find((k) => k.membros.includes(SESSAO.usuarioId));
    if (!c) { toast("Você ainda não é membro de nenhum clube.", "info"); return; }
    const r = entrarNoClube(c.id);
    if (!tratar(r)) { toast(r.msg || "Você entrou no clube.", "info"); render(); }
  },
  reiniciar() {
    reiniciarDemonstracao();
    UI.rascunho = {}; UI.cache = { filmes: null, clubes: null }; UI.modoAuth = "entrar"; UI.msgAuth = null;
    UI.atorCtx = null; UI.foto = null; UI.resultado = null; UI.clubeVis = null; UI.filtroGenero = null; UI.camNegada = false;
    UI.toast = null;
    abrirEntrada();
  },
};
