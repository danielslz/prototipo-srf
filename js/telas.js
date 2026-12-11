/* Telas do aplicativo. Cada uma devolve { titulo, corpo, ... } para o desenho em render(). */
"use strict";

const pct = (n) => `${Math.round(n * 100)}%`;
const viewErro = (r, acao) => `<div class="vazio"><p>${esc(r.msg)}</p>${acao ? `<button class="botao" data-acao="${acao}">Tentar novamente</button>` : ""}</div>`;
const erroTela = (titulo, r, acao) => (r.erro === "sessao" ? { titulo, corpo: "", sessao: true, msg: r.msg } : { titulo, corpo: viewErro(r, acao) });
const aviso = (tipo, texto) => `<p class="aviso ${tipo}">${esc(texto)}</p>`;
const campo = (rotulo, chave, tipo, extra) =>
  `<label class="campo"><span>${rotulo}</span><input type="${tipo || "text"}" data-campo="${chave}" value="${esc(UI.rascunho[chave] || "")}" ${extra || ""}/></label>`;
const linhaFilme = (f, extra) => `<button class="linha-filme" data-acao="abrirFicha" data-id="${f.id}">${poster(f, "mini")}` +
  `<span class="linha-texto"><strong>${esc(f.titulo)}</strong><small>${f.ano} · ${esc(f.generos.join(", "))}</small>${extra || ""}</span></button>`;

const TELAS = {
  /* ---------- UC-01: entrada ---------- */
  entrada() {
    const m = UI.modoAuth;
    const msg = UI.msgAuth ? `<div class="aviso ${UI.msgAuth.tipo}">${esc(UI.msgAuth.texto)}` +
      (UI.msgAuth.botao ? ` <button class="link" data-acao="${UI.msgAuth.botao.acao}">${esc(UI.msgAuth.botao.rotulo)}</button>` : "") + "</div>" : "";
    return {
      titulo: "", semTopo: true, abas: false,
      corpo: `<div class="marca"><div class="logo">SRF</div><h2>Sistema de Recomendação de Filmes</h2>` +
        `<p>Descubra filmes por foto, receba recomendações e participe de clubes.</p></div>` +
        `<div class="seg"><button class="${m === "entrar" ? "ativo" : ""}" data-acao="modoAuth" data-id="entrar">Entrar</button>` +
        `<button class="${m === "criar" ? "ativo" : ""}" data-acao="modoAuth" data-id="criar">Criar conta</button></div>` +
        msg +
        `<form data-form="auth" novalidate>` +
        (m === "criar" ? campo("Nome", "nome", "text", 'maxlength="80" autocomplete="off"') : "") +
        campo("E-mail", "email", "email", 'autocomplete="off"') +
        campo("Senha", "senha", "password", 'maxlength="128" autocomplete="off"') +
        (m === "criar" ? '<p class="dica">A senha deve ter de 6 a 128 caracteres.</p>' : "") +
        `<button type="submit" class="botao grande">${m === "criar" ? "Criar conta" : "Entrar"}</button></form>` +
        `<button class="link centro" data-acao="preencherExemplo">Preencher com a conta de exemplo</button>`,
    };
  },

  /* ---------- UC-06: catálogo ---------- */
  filmes() {
    const c = UI.cache.filmes || (UI.cache.filmes = catalogo());
    if (!c.ok) return { titulo: "Filmes", corpo: viewErro(c, "recarregarFilmes") };
    const todos = c.filmes;
    if (!todos.length) return { titulo: "Filmes", corpo: `<div class="vazio"><p>Ainda não há filmes no catálogo.</p></div>` };
    const lista = UI.filtroGenero ? todos.filter((f) => f.generos.includes(UI.filtroGenero)) : todos;
    const chips = `<div class="chips"><button class="chip ${!UI.filtroGenero ? "ativo" : ""}" data-acao="filtro" data-id="">Todos</button>` +
      GENEROS.map((g) => `<button class="chip ${UI.filtroGenero === g ? "ativo" : ""}" data-acao="filtro" data-id="${esc(g)}">${esc(g)}</button>`).join("") + "</div>";
    const grade = lista.map((f) => `<button class="card-filme" data-acao="abrirFicha" data-id="${f.id}">${poster(f)}` +
      `<strong>${esc(f.titulo)}</strong><small>${f.ano} · ${esc(f.generos.join(", "))}</small>` +
      `<span class="pop"><i style="width:${pct(f.pop)}"></i></span><small>Popularidade ${pct(f.pop)}</small></button>`).join("");
    return { titulo: "Filmes", corpo: chips + `<div class="grade-filmes">${grade}</div>` };
  },

  /* ---------- UC-05 e UC-07: ficha, avaliar, curtir e salvar ---------- */
  ficha(p) {
    const r = ficha(p.id);
    if (!r.ok) return { titulo: "Filme", corpo: viewErro(r, null) };
    const f = r.filme;
    const notas = r.notas
      ? `<div class="notas"><div><b>${r.notas.publico}</b><small>Nota do público</small></div><div><b>${r.notas.critica}</b><small>Nota da crítica</small></div></div>`
      : aviso("atencao", "As notas externas não estão disponíveis agora. Os dados do filme abaixo são locais.");
    let onde;
    if (r.onde === null) onde = aviso("atencao", "Onde assistir não está disponível agora. Tente de novo mais tarde.");
    else if (!r.onde.length) onde = aviso("atencao", "Não há dados de disponibilidade em streaming para este filme.");
    else onde = r.onde.map(([s, m]) => `<div class="linha-servico"><strong>${esc(s)}</strong><span>${esc(m)}</span></div>`).join("") +
      '<small class="muted">Região: Brasil. Informação de 12/11/2026.</small>';
    const nota = r.minhaNota || 0;
    return {
      titulo: "Ficha do filme",
      corpo: `<div class="ficha-topo">${poster(f, "grande")}<div><h2>${esc(f.titulo)}</h2><p class="muted">${f.ano} · ${esc(f.generos.join(", "))}</p>` +
        `<p class="muted">Direção: ${esc(f.diretor)}</p><p class="muted">Popularidade ${pct(f.pop)}</p></div></div>` +
        `<div class="acoes-filme"><button class="botao sec pequeno ${r.curtiu ? "ativo" : ""}" data-acao="curtirFilme" data-id="${f.id}">${icone("coracao", r.curtiu ? "on" : "")} ${r.curtiu ? "Curtido" : "Curtir"}</button>` +
        `<button class="botao sec pequeno ${r.salvou ? "ativo" : ""}" data-acao="salvarFilme" data-id="${f.id}">${icone("marca", r.salvou ? "on" : "")} ${r.salvou ? "Salvo" : "Salvar"}</button>` +
        `<button class="botao sec pequeno" data-acao="trailer" data-id="${f.id}">${icone("tocar")} Trailer</button></div>` +
        `<h3>Sua avaliação</h3>${estrelas(nota, f.id, true)}` +
        `<p class="muted">${nota ? `Sua nota: ${fmtNota(nota)}` : "Toque nas estrelas para avaliar. Cada estrela tem duas metades."}</p>` +
        `<div class="nota-digitada"><input type="text" inputmode="decimal" data-campo="notaDigitada" placeholder="ou digite de 0,5 a 5,0" value="${esc(UI.rascunho.notaDigitada || "")}"/>` +
        `<button class="botao sec pequeno" data-acao="notaDigitada" data-id="${f.id}">Avaliar</button></div>` +
        `<h3>Sinopse</h3><p>${esc(f.sinopse)}</p><p class="muted pequeno-texto">A sinopse não revela o final.</p>` +
        `<h3>Notas externas</h3>${notas}` +
        `<h3>Onde assistir</h3>${onde}` +
        `<h3>Elenco</h3><div class="chips">${r.elenco.map((a) => `<button class="chip" data-acao="verAtor" data-id="${a.id}">${esc(a.nome)}</button>`).join("") || "<span class='muted'>Sem elenco cadastrado.</span>"}</div>`,
    };
  },

  /* ---------- UC-02 e UC-03: scan ---------- */
  scan() {
    return {
      titulo: "Descobrir por foto",
      corpo: `<div class="cartao centro"><div class="icone-grande">${icone("scan")}</div>` +
        `<h2>Qual ator se parece com você?</h2><p class="muted">Envie uma foto sua, de uma cena ou de um cartaz. O sistema mostra atores visualmente semelhantes.</p></div>` +
        (UI.camNegada ? `<div class="aviso atencao">A permissão de câmera foi negada. Você pode escolher uma imagem da galeria.` +
          ` <button class="link" data-acao="galeria">Escolher da galeria</button></div>` : "") +
        `<button class="botao grande" data-acao="tirarFoto">${icone("scan")} Tirar foto</button>` +
        `<button class="botao sec grande" data-acao="galeria">Escolher da galeria</button>` +
        `<p class="dica">A foto é usada só na busca e não é guardada. O resultado indica semelhança visual, não identificação.</p>`,
    };
  },

  galeria(p) {
    const camera = p.modo === "camera";
    return {
      titulo: camera ? "Câmera" : "Galeria",
      corpo: `<p class="muted">${camera ? "Simulação da câmera: escolha o que ela vai capturar." : "Escolha uma imagem da galeria."}</p>` +
        `<div class="grade-fotos">${FOTOS_EXEMPLO.map((f) => `<button class="foto-opcao" data-acao="escolherFoto" data-id="${f.id}">${fotoSvg(f)}<small>${esc(f.nome)}</small></button>`).join("")}</div>` +
        `<label class="botao sec grande rotulo-arquivo">Enviar uma imagem do computador<input type="file" accept="image/*" data-acao="arquivo" hidden/></label>`,
    };
  },

  previa() {
    const f = UI.foto;
    if (!f) return { titulo: "Prévia", corpo: `<div class="vazio"><p>Nenhuma foto escolhida.</p></div>` };
    const img = f.url && f.tamanho !== 0 ? `<img class="foto-grande" src="${f.url}" alt="${esc(f.nome)}"/>` : fotoSvg(f.tamanho === 0 ? Object.assign({}, f, { tipo: "vazio" }) : f, true);
    return {
      titulo: "Confirmar foto",
      corpo: `<div class="previa">${img}</div><p class="centro"><strong>${esc(f.nome)}</strong></p>` +
        (UI.rascunho.msgPrevia ? aviso("erro", UI.rascunho.msgPrevia) : "") +
        `<button class="botao grande" data-acao="enviarFoto">Enviar para análise</button>` +
        `<button class="botao sec grande" data-acao="voltar">Escolher outra</button>`,
    };
  },

  processando() {
    return {
      titulo: "Analisando", semVoltar: true, abas: false,
      corpo: `<div class="vazio"><div class="girando"></div><p>Detectando o rosto e buscando os atores mais próximos.</p></div>`,
    };
  },

  erroScan(p) {
    return {
      titulo: "Não foi possível concluir", semVoltar: true,
      corpo: `<div class="vazio">${aviso("erro", p.msg)}` +
        (p.tentar ? `<button class="botao" data-acao="tentarDeNovo">Tentar de novo</button>` : "") +
        `<button class="botao sec" data-acao="aba" data-id="scan">Escolher outra foto</button></div>`,
    };
  },

  resultado() {
    const r = UI.resultado;
    const itens = r.atores.length ? r.atores.map((x, i) =>
      `<button class="linha-ator" data-acao="verAtor" data-id="${x.ator.id}">${avatar(x.ator)}<span class="linha-texto"><strong>${i + 1}. ${esc(x.ator.nome)}</strong>` +
      `<span class="barra"><i style="width:${pct(x.score)}"></i></span></span><b class="score">${fmtScore(x.score)}</b></button>`).join("")
      : aviso("atencao", r.aviso);
    return {
      titulo: "Atores semelhantes",
      corpo: `<p class="muted">Semelhança visual, não identificação. A foto enviada já foi descartada.</p>${itens}` +
        `<button class="botao sec grande" data-acao="aba" data-id="scan">Nova foto</button>`,
    };
  },

  /* ---------- UC-04: página do ator ---------- */
  ator(p) {
    const r = paginaAtor(p.id);
    if (!r.ok) return { titulo: "Ator", corpo: viewErro(r, null) };
    const lista = r.filmes.length ? r.filmes.map((f) => linhaFilme(f)).join("") : aviso("atencao", "Nenhum filme cadastrado para este ator.");
    return {
      titulo: "Ator",
      corpo: `<div class="cabeca-ator">${avatar(r.ator, "grande")}<h2>${esc(r.ator.nome)}</h2><p class="muted">Correspondência visual, não identificação.</p>` +
        `<button class="botao ${r.seguindo ? "sec" : ""}" data-acao="${r.seguindo ? "deixarSeguir" : "seguir"}" data-tipo="ator" data-id="${r.ator.id}">${r.seguindo ? "Seguindo" : "Seguir ator"}</button>` +
        `<button class="botao sec" data-acao="recomAtor" data-id="${r.ator.id}">Ver recomendações com este ator</button></div>` +
        `<h3>Filmes</h3>${lista}`,
    };
  },

  /* ---------- UC-08: recomendações ---------- */
  paravoce() {
    const r = recomendar(UI.atorCtx);
    if (!r.ok) return erroTela("Para você", r, "recarregar");
    const ctx = r.ator ? `<div class="aviso info">Com base em ${esc(r.ator.nome)}. <button class="link" data-acao="limparAtor">Remover</button></div>` : "";
    const itens = r.itens.map((x) => {
      const f = x.filme;
      const curtiu = DB.curtidasFilme.some((c) => c.usuario === SESSAO.usuarioId && c.filme === f.id);
      const salvou = DB.salvos.some((c) => c.usuario === SESSAO.usuarioId && c.filme === f.id);
      return `<div class="cartao rec">${linhaFilme(f, `<small class="score-rec">Score ${fmtScore(x.score)}</small>`)}` +
        `<p class="motivo">${esc(x.motivo)}</p>` +
        `<div class="acoes-filme"><button class="botao sec pequeno ${curtiu ? "ativo" : ""}" data-acao="curtirFilme" data-id="${f.id}">${icone("coracao", curtiu ? "on" : "")} Curtir</button>` +
        `<button class="botao sec pequeno ${salvou ? "ativo" : ""}" data-acao="salvarFilme" data-id="${f.id}">${icone("marca", salvou ? "on" : "")} Salvar</button>` +
        `<button class="botao sec pequeno" data-acao="abrirFicha" data-id="${f.id}">Avaliar</button></div></div>`;
    }).join("");
    return {
      titulo: "Para você",
      corpo: ctx + (r.semHistorico ? aviso("info", "Você ainda não avaliou filmes. As sugestões seguem a popularidade.") : "") + (itens || `<div class="vazio"><p>Não há sugestões no momento.</p></div>`),
    };
  },

  /* ---------- perfil e UC-13: perfil de gosto ---------- */
  perfil() {
    const u = usuarioAtual();
    return {
      titulo: "Perfil",
      corpo: `<div class="cabeca-ator">${avatarUsuario(u.nome, u.id).replace("avatar ", "avatar grande ")}<h2>${esc(u.nome)}</h2><p class="muted">${esc(u.email)}</p></div>` +
        `<button class="botao grande" data-acao="meuGosto">Meu gosto</button>` +
        `<button class="botao sec grande" data-acao="sair">Sair</button>`,
    };
  },

  meugosto() {
    const r = perfilDeGosto();
    if (!r.ok) return erroTela("Meu gosto", r, null);
    let topo;
    if (r.vazio) topo = aviso("atencao", "Seu perfil está vazio. As sugestões usam a popularidade até você avaliar filmes.");
    else {
      topo = `<h3>Gêneros que mais pesam</h3>` + (r.generos.length ? r.generos.map((g) =>
        `<div class="linha-barra"><span>${esc(g.genero)}</span><span class="barra"><i style="width:${pct(g.peso)}"></i></span><b>${pct(g.peso)}</b></div>`).join("")
        : "<p class='muted'>Nenhuma avaliação alta ainda (4,0 ou mais).</p>") +
        `<h3>Filmes que mais pesaram</h3>` + (r.pesaram.length ? r.pesaram.map((x) => linhaFilme(x.filme, `<small>Sua nota: ${fmtNota(x.nota)}</small>`)).join("") : "<p class='muted'>Nenhum ainda.</p>");
    }
    return {
      titulo: "Meu gosto",
      corpo: topo +
        `<h3>Como as sugestões são feitas</h3><ul class="lista-simples"><li>A popularidade do filme.</li><li>Os gêneros dos filmes que você avaliou com 4,0 ou mais.</li>` +
        `<li>O ator escolhido, quando você parte de uma foto.</li></ul>` +
        aviso("ok", "Não há patrocínio oculto: nenhum filme é promovido por pagamento.") +
        `<h3>Ocultar gêneros</h3><div class="chips">${GENEROS.map((g) =>
          `<button class="chip ${r.ocultos.includes(g) ? "ativo" : ""}" data-acao="ocultar" data-id="${esc(g)}">${esc(g)}${r.ocultos.includes(g) ? " (oculto)" : ""}</button>`).join("")}</div>` +
        `<button class="botao perigo grande" data-acao="zerarPerfil">Zerar meu perfil</button>`,
    };
  },

  /* ---------- UC-09: lista de clubes ---------- */
  clubes() {
    const c = UI.cache.clubes || (UI.cache.clubes = listarClubes());
    if (!c.ok) return { titulo: "Clubes", corpo: viewErro(c, "recarregarClubes") };
    const lista = c.clubes.map((x) => `<div class="cartao clube-card"><button class="clube-info" data-acao="abrirClube" data-id="${x.id}">` +
      `<strong>${esc(x.nome)}</strong><small>${x.membros} ${x.membros === 1 ? "membro" : "membros"} · Dono: ${esc(x.dono)}</small>` +
      `<small>${x.filmeSemana ? `Filme da semana: ${esc(x.filmeSemana)}` : "Sem filme da semana"}</small></button>` +
      (x.souDono ? '<span class="selo">Dono</span>' : x.souMembro ? '<span class="selo sec">Membro</span>'
        : `<button class="botao pequeno" data-acao="entrarClube" data-id="${x.id}">Entrar</button>`) + "</div>").join("");
    return {
      titulo: "Clubes",
      corpo: `<button class="botao grande" data-acao="criarClubeAbrir">${icone("mais")} Criar clube</button>` +
        (lista || `<div class="vazio"><p>Ainda não há clubes.</p></div>`),
    };
  },

  /* ---------- UC-10 e UC-11: clube ---------- */
  clube() {
    const r = UI.clubeVis;
    if (!r || !r.ok) return { titulo: "Clube", corpo: viewErro(r || { msg: "Clube não encontrado." }, null) };
    const x = r.clube;
    const cand = r.candidatos.map((k) => `<div class="linha-voto">${poster(k.filme, "mini")}<span class="linha-texto"><strong>${esc(k.filme.titulo)}</strong>` +
      `<small>${k.votos} ${k.votos === 1 ? "voto" : "votos"}</small></span>` +
      (r.meuVoto === k.filme.id ? '<span class="selo">Seu voto</span>' : `<button class="botao pequeno sec" data-acao="votar" data-id="${k.filme.id}">Votar</button>`) + "</div>").join("");
    const msgs = x.mensagens.map((m) => {
      const eu = m.autor === SESSAO.usuarioId;
      const nome = (usuarioPorId(m.autor) || { nome: "Usuário" }).nome;
      return `<div class="msg ${eu ? "minha" : ""}"><small>${esc(eu ? "Você" : nome)}</small><p>${esc(m.texto)}</p></div>`;
    }).join("");
    return {
      titulo: x.nome,
      corpo: `<div class="cartao"><small class="muted">Dono: ${esc(r.dono ? r.dono.nome : "")} · ${x.membros.length} membros</small>` +
        (r.souMembro ? "" : `<div class="aviso atencao">Você não é membro deste clube. <button class="link" data-acao="entrarDoDetalhe">Entrar no clube</button></div>`) + `</div>` +
        `<h3>Filme da semana</h3>` +
        (r.filmeSemana ? linhaFilme(r.filmeSemana) : `<p class="muted">Nenhum filme da semana definido.</p>`) +
        `<button class="botao sec grande" data-acao="definirFilmeAbrir">Definir filme da semana</button>` +
        `<h3>Votação do próximo filme</h3>${cand || "<p class='muted'>Sem candidatos nesta rodada.</p>"}` +
        `<h3>Discussão</h3><div class="mensagens">${msgs || "<p class='muted'>Ainda não há mensagens.</p>"}</div>` +
        `<div class="compor"><input type="text" data-campo="msg" placeholder="Escreva uma mensagem" value="${esc(UI.rascunho.msg || "")}"/>` +
        `<button class="botao" data-acao="enviarMsg">Enviar</button></div>`,
    };
  },

  /* ---------- UC-12: feed social ---------- */
  feed() {
    const r = feed();
    if (!r.ok) return erroTela("Feed", r, "recarregar");
    const filmesCat = (UI.cache.filmes && UI.cache.filmes.ok ? UI.cache.filmes.filmes : DB.filmes);
    const n = (UI.rascunho.post || "").length;
    const compor = `<div class="cartao"><textarea data-campo="post" data-contador="contador-post" rows="3" placeholder="Compartilhe algo sobre filmes">${esc(UI.rascunho.post || "")}</textarea>` +
      `<div class="linha-compor"><select data-campo="postFilme"><option value="">Sem filme</option>${filmesCat.map((f) => `<option value="${f.id}" ${String(UI.rascunho.postFilme) === String(f.id) ? "selected" : ""}>${esc(f.titulo)}</option>`).join("")}</select>` +
      `<small id="contador-post" class="${n > 500 ? "estouro" : ""}">${n}/500</small>` +
      `<button class="botao pequeno" data-acao="publicar">Publicar</button></div></div>`;
    let corpo = compor;
    if (r.sugestoes) {
      corpo += `<div class="vazio">${aviso("info", "Você ainda não segue ninguém. Siga pessoas e atores para ver publicações aqui.")}</div><h3>Sugestões</h3>` +
        r.sugestoes.usuarios.map((u) => `<div class="linha-ator">${avatarUsuario(u.nome, u.id)}<span class="linha-texto"><strong>${esc(u.nome)}</strong></span><button class="botao pequeno" data-acao="seguir" data-tipo="usuario" data-id="${u.id}">Seguir</button></div>`).join("") +
        r.sugestoes.atores.map((a) => `<div class="linha-ator">${avatar(a)}<span class="linha-texto"><strong>${esc(a.nome)}</strong><small>Ator</small></span><button class="botao pequeno" data-acao="seguir" data-tipo="ator" data-id="${a.id}">Seguir</button></div>`).join("");
    } else if (r.vazio) {
      corpo += `<div class="vazio"><p>Ainda não há publicações de quem você segue.</p></div>`;
    }
    corpo += r.posts.map(postHtml).join("");
    return { titulo: "Feed", corpo };
  },

  post(p) {
    const r = feed();
    const post = r.ok ? r.posts.find((x) => x.id === p.id) : null;
    if (!post) return r.ok ? { titulo: "Publicação", corpo: viewErro({ msg: "Publicação não encontrada." }, null) } : erroTela("Publicação", r, null);
    return {
      titulo: "Comentários",
      corpo: postHtml(post, true) +
        post.comentarios.map((c) => `<div class="msg"><small>${esc(c.nomeAutor || "Usuário")}</small><p>${esc(c.texto)}</p></div>`).join("") +
        `<div class="compor"><input type="text" data-campo="comentario" placeholder="Escreva um comentário" value="${esc(UI.rascunho.comentario || "")}"/>` +
        `<button class="botao" data-acao="comentar" data-id="${post.id}">Enviar</button></div>`,
    };
  },

  perfilpub(p) {
    const r = perfilPublico(p.tipo, p.id);
    if (!r.ok) return { titulo: "Perfil", corpo: viewErro(r, null) };
    const av = p.tipo === "ator" ? avatar(atorPorId(p.id), "grande") : avatarUsuario(r.nome, p.id).replace("avatar ", "avatar grande ");
    return {
      titulo: "Perfil",
      corpo: `<div class="cabeca-ator">${av}<h2>${esc(r.nome)}</h2><p class="muted">${p.tipo === "ator" ? "Ator" : "Usuário"} · ${r.publicacoes} ${r.publicacoes === 1 ? "publicação" : "publicações"}</p>` +
        (r.souEu ? `<p class="muted">Este é o seu perfil.</p>` : `<button class="botao ${r.seguindo ? "sec" : ""}" data-acao="${r.seguindo ? "deixarSeguir" : "seguir"}" data-tipo="${p.tipo}" data-id="${p.id}">${r.seguindo ? "Seguindo" : "Seguir"}</button>`) +
        `</div>`,
    };
  },
};

function postHtml(p, detalhe) {
  return `<article class="post"><header><button class="autor" data-acao="verPerfil" data-tipo="${p.autor.tipo}" data-id="${p.autor.id}">` +
    `${p.autor.tipo === "ator" ? avatar(atorPorId(p.autor.id) || { id: 0, nome: "?" }) : avatarUsuario(p.nomeAutor, p.autor.id)}` +
    `<span><strong>${esc(p.nomeAutor)}</strong>${p.autor.tipo === "ator" ? " <small class='selo sec'>Ator</small>" : ""}<small>${esc(p.quando)}</small></span></button></header>` +
    `<p>${esc(p.texto)}</p>` +
    (p.filme ? `<button class="chip" data-acao="abrirFicha" data-id="${p.filme.id}">${esc(p.filme.titulo)}</button>` : "") +
    `<footer><button class="acao-post ${p.curtiu ? "ativo" : ""}" data-acao="curtirPost" data-id="${p.id}">${icone("coracao", p.curtiu ? "on" : "")} ${p.curtidas.length}</button>` +
    (detalhe ? `<span class="acao-post">${icone("comentario")} ${p.comentarios.length}</span>`
      : `<button class="acao-post" data-acao="abrirPost" data-id="${p.id}">${icone("comentario")} ${p.comentarios.length}</button>`) +
    `</footer></article>`;
}
