/* Regras do sistema simuladas no próprio navegador. Não há servidor: cada função faz o
   papel de uma chamada ao sistema e devolve { ok: true, ... } ou { ok: false, erro, msg }. */
"use strict";

let DB = criarBanco();
const SESSAO = { usuarioId: null };
const SIM = {
  offline: false, sessaoExpirada: false, cameraNegada: false, mlIndisponivel: false,
  fonteExternaIndisponivel: false, falhaGravar: false, catalogoVazio: false,
};

function reiniciarDemonstracao() {
  DB = criarBanco();
  SESSAO.usuarioId = null;
  Object.keys(SIM).forEach((k) => { SIM[k] = false; });
}

/* ---------- utilidades ---------- */
const falha = (erro, msg, extra) => Object.assign({ ok: false, erro, msg }, extra || {});
const MSG_CONEXAO = "Sem conexão com o sistema. Verifique a rede e tente de novo.";
const MSG_SESSAO = "Sua sessão expirou ou você ainda não entrou. Entre novamente para continuar.";

function exigeConexao() { return SIM.offline ? falha("conexao", MSG_CONEXAO) : null; }
function exigeSessao() {
  return exigeConexao() || ((!SESSAO.usuarioId || SIM.sessaoExpirada) ? falha("sessao", MSG_SESSAO) : null);
}
const usuarioAtual = () => DB.usuarios.find((u) => u.id === SESSAO.usuarioId) || null;
const filmePorId = (id) => DB.filmes.find((f) => f.id === id) || null;
const atorPorId = (id) => DB.atores.find((a) => a.id === id) || null;
const usuarioPorId = (id) => DB.usuarios.find((u) => u.id === id) || null;
const clubePorId = (id) => DB.clubes.find((c) => c.id === id) || null;
const nomeAutor = (a) => (a.tipo === "ator" ? (atorPorId(a.id) || { nome: "Ator removido" }).nome : (usuarioPorId(a.id) || { nome: "Usuário" }).nome);
const fmtNota = (n) => String(n).replace(".", ",");
const fmtScore = (n) => n.toFixed(2).replace(".", ",");

function registrarEvento(texto) {
  DB.eventos.unshift({ usuario: SESSAO.usuarioId, texto });
  if (DB.eventos.length > 40) DB.eventos.pop();
}

/* ---------- UC-01: registrar e autenticar ---------- */
function registrar(nome, email, senha) {
  const c = exigeConexao(); if (c) return c;
  nome = (nome || "").trim();
  email = (email || "").trim().toLowerCase();
  senha = senha || "";
  if (nome.length < 1 || nome.length > 80) return falha("validacao", "Informe um nome de 1 a 80 caracteres.", { campo: "nome" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return falha("validacao", "Informe um e-mail válido.", { campo: "email" });
  if (senha.length < 6 || senha.length > 128) return falha("validacao", "A senha deve ter de 6 a 128 caracteres.", { campo: "senha" });
  if (DB.usuarios.some((u) => u.email === email)) {
    return falha("email_existente", "Este e-mail já está cadastrado. Entre com a conta existente.", { email });
  }
  const u = { id: DB.proximoId.usuario++, nome, email, senha };
  DB.usuarios.push(u);
  return { ok: true, usuario: { id: u.id, nome: u.nome, email: u.email } };
}

function entrar(email, senha) {
  const c = exigeConexao(); if (c) return c;
  email = (email || "").trim().toLowerCase();
  const u = DB.usuarios.find((x) => x.email === email && x.senha === senha);
  if (!u) return falha("credenciais", "E-mail ou senha inválidos.");
  SESSAO.usuarioId = u.id;
  return { ok: true, usuario: { id: u.id, nome: u.nome } };
}

function sair() { SESSAO.usuarioId = null; }

/* ---------- UC-06 e UC-05: catálogo e ficha ---------- */
function catalogo() {
  const c = exigeConexao(); if (c) return c;
  return { ok: true, filmes: SIM.catalogoVazio ? [] : DB.filmes.map((f) => Object.assign({}, f)) };
}

function ficha(id) {
  const c = exigeConexao(); if (c) return c;
  const f = filmePorId(id);
  if (!f) return falha("filme_nao_encontrado", "Filme não encontrado.");
  const uid = SESSAO.usuarioId;
  const av = DB.avaliacoes.find((a) => a.usuario === uid && a.filme === id);
  const externa = !SIM.fonteExternaIndisponivel;
  return {
    ok: true, filme: f,
    elenco: f.atores.map(atorPorId).filter(Boolean),
    notas: externa ? f.notas : null,
    onde: externa ? f.onde : null,
    externaIndisponivel: !externa,
    minhaNota: av ? av.nota : null,
    curtiu: DB.curtidasFilme.some((x) => x.usuario === uid && x.filme === id),
    salvou: DB.salvos.some((x) => x.usuario === uid && x.filme === id),
  };
}

/* ---------- UC-07: avaliar, curtir e salvar ---------- */
function avaliar(filmeId, nota) {
  const s = exigeSessao(); if (s) return s;
  const f = filmePorId(filmeId);
  if (!f) return falha("filme_nao_encontrado", "Filme não encontrado. Nenhuma ação foi registrada.");
  nota = Number(String(nota).replace(",", "."));
  if (!isFinite(nota) || nota < 0.5 || nota > 5) return falha("validacao", "A nota deve estar entre 0,5 e 5,0.");
  const uid = SESSAO.usuarioId;
  const ex = DB.avaliacoes.find((a) => a.usuario === uid && a.filme === filmeId);
  if (ex) ex.nota = nota; else DB.avaliacoes.push({ usuario: uid, filme: filmeId, nota });
  registrarEvento(`Avaliou ${f.titulo} com ${fmtNota(nota)}`);
  return { ok: true, nota };
}

function alternarMarca(lista, rotuloOn, filmeId) {
  const s = exigeSessao(); if (s) return s;
  const f = filmePorId(filmeId);
  if (!f) return falha("filme_nao_encontrado", "Filme não encontrado. Nenhuma ação foi registrada.");
  const uid = SESSAO.usuarioId;
  const i = DB[lista].findIndex((x) => x.usuario === uid && x.filme === filmeId);
  if (i >= 0) { DB[lista].splice(i, 1); return { ok: true, ativo: false }; }
  DB[lista].push({ usuario: uid, filme: filmeId });
  registrarEvento(`${rotuloOn} ${f.titulo}`);
  return { ok: true, ativo: true };
}
const curtirFilme = (id) => alternarMarca("curtidasFilme", "Curtiu", id);
const salvarFilme = (id) => alternarMarca("salvos", "Salvou", id);

/* ---------- UC-02 e UC-03: foto e atores semelhantes ---------- */
function enviarFoto(foto) {
  const s = exigeSessao(); if (s) return s;
  if (!foto || foto.tipo === "vazio" || foto.tamanho === 0) {
    return falha("imagem_vazia", "A imagem está vazia. Escolha outra foto.");
  }
  return { ok: true };
}

function descobrir(foto) {
  const s = exigeSessao(); if (s) return s;
  if (SIM.mlIndisponivel) {
    return falha("ml", "O serviço de visão não está disponível agora. Tente de novo em instantes.");
  }
  const r = foto.resultado;
  if (r === "SEM_ROSTO") return falha("sem_rosto", "Nenhum rosto foi detectado na foto. Escolha outra imagem.");
  if (r === "VAZIO_ATORES") return { ok: true, atores: [], aviso: "Nenhum ator ficou semelhante o bastante a este rosto." };
  const lista = (CONJUNTOS_SCAN[r] || []).map(([id, score]) => ({ ator: atorPorId(id), score })).filter((x) => x.ator);
  lista.sort((a, b) => b.score - a.score);
  const top = lista.slice(0, 5);
  if (top.length) registrarEvento(`Visualizou o ator ${top[0].ator.nome}`);
  return { ok: true, atores: top };
}

/* ---------- UC-04: página do ator ---------- */
function paginaAtor(id) {
  const c = exigeConexao(); if (c) return c;
  const a = atorPorId(id);
  if (!a) return falha("ator_nao_encontrado", "Ator não encontrado.");
  const uid = SESSAO.usuarioId;
  return {
    ok: true, ator: a,
    filmes: DB.filmes.filter((f) => f.atores.includes(id)),
    seguindo: DB.seguindo.some((x) => x.usuario === uid && x.tipo === "ator" && x.id === id),
  };
}

/* ---------- UC-08 e UC-13: recomendações e perfil de gosto ---------- */
function pesosDeGenero(uid) {
  const ocultos = DB.ocultos[uid] || [];
  const m = {};
  DB.avaliacoes.filter((a) => a.usuario === uid && a.nota >= 4).forEach((a) => {
    const f = filmePorId(a.filme);
    if (!f) return;
    f.generos.forEach((g) => { if (!ocultos.includes(g)) m[g] = (m[g] || 0) + a.nota; });
  });
  const max = Math.max(0, ...Object.values(m));
  Object.keys(m).forEach((g) => { m[g] = max ? m[g] / max : 0; });
  return m;
}

function recomendar(atorId) {
  const s = exigeSessao(); if (s) return s;
  const uid = SESSAO.usuarioId;
  const ocultos = DB.ocultos[uid] || [];
  const minhas = DB.avaliacoes.filter((a) => a.usuario === uid && filmePorId(a.filme));
  const avaliados = new Set(minhas.map((a) => a.filme));
  const pesos = pesosDeGenero(uid);
  const temAfinidade = Object.keys(pesos).length > 0;
  const ator = atorId ? atorPorId(atorId) : null;
  const meusClubes = DB.clubes.filter((c) => c.membros.includes(uid));
  const itens = DB.filmes
    .filter((f) => !avaliados.has(f.id))
    .filter((f) => !f.generos.every((g) => ocultos.includes(g)))
    .map((f) => {
      const afin = Math.max(0, ...f.generos.map((g) => pesos[g] || 0));
      const doAtor = ator && f.atores.includes(ator.id) ? 1 : 0;
      let soma = 0.35 * f.pop, peso = 0.35;
      if (temAfinidade) { soma += 0.40 * afin; peso += 0.40; }
      if (ator) { soma += 0.25 * doAtor; peso += 0.25; }
      const doClube = meusClubes.find((c) => c.filmeSemana === f.id);
      if (meusClubes.length) { soma += 0.15 * (doClube ? 1 : 0); peso += 0.15; }
      let motivo;
      if (doAtor) {
        motivo = `Tem ${ator.nome} no elenco, o ator que você escolheu.`;
      } else if (doClube) {
        motivo = `É o filme da semana do clube ${doClube.nome}, do qual você participa.`;
      } else if (temAfinidade && afin > 0) {
        const g = f.generos.filter((x) => pesos[x]).sort((a, b) => pesos[b] - pesos[a])[0];
        const ref = minhas.filter((a) => a.nota >= 4 && filmePorId(a.filme).generos.includes(g))
          .sort((a, b) => b.nota - a.nota)[0];
        motivo = `Você avaliou bem filmes de ${g}${ref ? `, como ${filmePorId(ref.filme).titulo}` : ""}.`;
      } else if (!minhas.length) {
        motivo = "Popular entre os usuários. Você ainda não tem avaliações para personalizar.";
      } else {
        motivo = "Popular entre os usuários.";
      }
      return { filme: f, score: soma / peso, motivo };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  return { ok: true, itens, ator, semHistorico: !minhas.length };
}

function perfilDeGosto() {
  const s = exigeSessao(); if (s) return s;
  const uid = SESSAO.usuarioId;
  const todas = DB.avaliacoes.filter((a) => a.usuario === uid && filmePorId(a.filme));
  const pesos = pesosDeGenero(uid);
  const generos = Object.entries(pesos).sort((a, b) => b[1] - a[1]).map(([g, p]) => ({ genero: g, peso: p }));
  const pesaram = todas.filter((a) => a.nota >= 4).sort((a, b) => b.nota - a.nota).slice(0, 3)
    .map((a) => ({ filme: filmePorId(a.filme), nota: a.nota }));
  return { ok: true, vazio: !todas.length, generos, pesaram, ocultos: (DB.ocultos[uid] || []).slice(), total: todas.length };
}

function ajustarGeneroOculto(genero, ocultar) {
  const s = exigeSessao(); if (s) return s;
  if (SIM.falhaGravar) return falha("gravar", "Não foi possível gravar o ajuste. O perfil anterior foi mantido.");
  const uid = SESSAO.usuarioId;
  const l = DB.ocultos[uid] || (DB.ocultos[uid] = []);
  const i = l.indexOf(genero);
  if (ocultar && i < 0) l.push(genero);
  if (!ocultar && i >= 0) l.splice(i, 1);
  return { ok: true };
}

function zerarPerfil() {
  const s = exigeSessao(); if (s) return s;
  if (SIM.falhaGravar) return falha("gravar", "Não foi possível gravar o ajuste. O perfil anterior foi mantido.");
  const uid = SESSAO.usuarioId;
  DB.avaliacoes = DB.avaliacoes.filter((a) => a.usuario !== uid);
  return { ok: true };
}

/* ---------- UC-09 a UC-11: clubes ---------- */
function listarClubes() {
  const c = exigeConexao(); if (c) return c;
  const uid = SESSAO.usuarioId;
  return {
    ok: true,
    clubes: DB.clubes.map((x) => ({
      id: x.id, nome: x.nome, membros: x.membros.length,
      dono: (usuarioPorId(x.dono) || {}).nome, souDono: x.dono === uid, souMembro: x.membros.includes(uid),
      filmeSemana: x.filmeSemana ? (filmePorId(x.filmeSemana) || {}).titulo || null : null,
    })),
  };
}

function detalheClube(id) {
  const c = exigeConexao(); if (c) return c;
  const x = clubePorId(id);
  if (!x) return falha("clube_nao_encontrado", "Clube não encontrado.");
  const uid = SESSAO.usuarioId;
  const contagem = {};
  Object.values(x.votos).forEach((fid) => { contagem[fid] = (contagem[fid] || 0) + 1; });
  return {
    ok: true,
    clube: x,
    dono: usuarioPorId(x.dono),
    souDono: x.dono === uid,
    souMembro: x.membros.includes(uid),
    filmeSemana: x.filmeSemana ? filmePorId(x.filmeSemana) : null,
    candidatos: x.candidatos.map((fid) => ({ filme: filmePorId(fid), votos: contagem[fid] || 0 })).filter((k) => k.filme),
    meuVoto: x.votos[uid] || null,
    mensagens: x.mensagens.map((m) => Object.assign({}, m, { nomeAutor: (usuarioPorId(m.autor) || {}).nome })),
  };
}

function criarClube(nome) {
  const s = exigeSessao(); if (s) return s;
  nome = (nome || "").trim();
  if (nome.length < 1 || nome.length > 120) return falha("validacao", "O nome do clube deve ter de 1 a 120 caracteres.");
  const uid = SESSAO.usuarioId;
  const candidatos = DB.filmes.slice().sort((a, b) => b.pop - a.pop).slice(0, 3).map((f) => f.id);
  const x = { id: DB.proximoId.clube++, nome, dono: uid, membros: [uid], filmeSemana: null, candidatos, votos: {}, mensagens: [] };
  DB.clubes.push(x);
  registrarEvento(`Criou o clube ${nome}`);
  return { ok: true, clube: x };
}

function entrarNoClube(id) {
  const s = exigeSessao(); if (s) return s;
  const x = clubePorId(id);
  if (!x) return falha("clube_nao_encontrado", "Clube não encontrado.");
  const uid = SESSAO.usuarioId;
  if (x.membros.includes(uid)) return { ok: true, jaMembro: true, msg: "Você já é membro deste clube. A participação não foi duplicada." };
  x.membros.push(uid);
  registrarEvento(`Entrou no clube ${x.nome}`);
  return { ok: true, jaMembro: false };
}

function definirFilmeDaSemana(clubeId, filmeId) {
  const s = exigeSessao(); if (s) return s;
  const x = clubePorId(clubeId);
  if (!x) return falha("clube_nao_encontrado", "Clube não encontrado.");
  if (x.dono !== SESSAO.usuarioId) return falha("permissao", "Somente o dono do clube pode definir o filme da semana.");
  const f = filmePorId(filmeId);
  if (!f) return falha("filme_nao_encontrado", "O filme não foi encontrado. O filme da semana anterior foi mantido.");
  x.filmeSemana = f.id;
  return { ok: true, filme: f };
}

function enviarMensagem(clubeId, texto) {
  const s = exigeSessao(); if (s) return s;
  const x = clubePorId(clubeId);
  if (!x) return falha("clube_nao_encontrado", "Clube não encontrado.");
  if (!x.membros.includes(SESSAO.usuarioId)) {
    return falha("nao_membro", "Você não é membro deste clube. Somente membros podem discutir e votar.", { oferecerEntrar: true });
  }
  texto = (texto || "").trim();
  if (texto.length < 1 || texto.length > 500) return falha("validacao", "A mensagem deve ter de 1 a 500 caracteres.");
  x.mensagens.push({ id: DB.proximoId.mensagem++, autor: SESSAO.usuarioId, texto });
  registrarEvento(`Enviou uma mensagem no clube ${x.nome}`);
  return { ok: true };
}

function votar(clubeId, filmeId) {
  const s = exigeSessao(); if (s) return s;
  const x = clubePorId(clubeId);
  if (!x) return falha("clube_nao_encontrado", "Clube não encontrado.");
  const uid = SESSAO.usuarioId;
  if (!x.membros.includes(uid)) {
    return falha("nao_membro", "Você não é membro deste clube. Somente membros podem discutir e votar.", { oferecerEntrar: true });
  }
  const f = filmePorId(filmeId);
  if (!f) return falha("filme_nao_encontrado", "O filme não foi encontrado. O voto foi recusado.");
  const trocou = x.votos[uid] !== undefined && x.votos[uid] !== filmeId;
  const repetiu = x.votos[uid] === filmeId;
  x.votos[uid] = filmeId;
  registrarEvento(`Votou em ${f.titulo} no clube ${x.nome}`);
  return { ok: true, trocou, repetiu, filme: f };
}

/* ---------- UC-12: feed social ---------- */
function seguindoAlvo(uid, tipo, id) { return DB.seguindo.some((x) => x.usuario === uid && x.tipo === tipo && x.id === id); }

function feed() {
  const s = exigeSessao(); if (s) return s;
  const uid = SESSAO.usuarioId;
  const posts = DB.posts.filter((p) => (p.autor.tipo === "usuario" && p.autor.id === uid) || seguindoAlvo(uid, p.autor.tipo, p.autor.id))
    .map((p) => Object.assign({}, p, {
      nomeAutor: nomeAutor(p.autor), meu: p.autor.tipo === "usuario" && p.autor.id === uid,
      curtiu: p.curtidas.includes(uid), filme: p.filmeId ? filmePorId(p.filmeId) : null,
      comentarios: p.comentarios.map((c) => Object.assign({}, c, { nomeAutor: (usuarioPorId(c.autor) || {}).nome })),
    }));
  const segue = DB.seguindo.filter((x) => x.usuario === uid).length;
  const sugestoes = !segue ? {
    usuarios: DB.usuarios.filter((u) => u.id !== uid).slice(0, 3),
    atores: DB.atores.slice(0, 3),
  } : null;
  return { ok: true, posts, vazio: !posts.length, sugestoes, seguindoQuantos: segue };
}

function publicar(texto, filmeId) {
  const s = exigeSessao(); if (s) return s;
  texto = (texto || "").trim();
  if (texto.length < 1 || texto.length > 500) return falha("validacao", "O texto deve ter de 1 a 500 caracteres.");
  if (filmeId && !filmePorId(filmeId)) return falha("filme_nao_encontrado", "Filme não encontrado.");
  DB.posts.unshift({ id: DB.proximoId.post++, autor: { tipo: "usuario", id: SESSAO.usuarioId }, texto, filmeId: filmeId || null, quando: "agora", curtidas: [], comentarios: [] });
  registrarEvento("Publicou no feed");
  return { ok: true };
}

function comentar(postId, texto) {
  const s = exigeSessao(); if (s) return s;
  const p = DB.posts.find((x) => x.id === postId);
  if (!p) return falha("post_nao_encontrado", "Publicação não encontrada.");
  texto = (texto || "").trim();
  if (texto.length < 1 || texto.length > 500) return falha("validacao", "O comentário deve ter de 1 a 500 caracteres.");
  p.comentarios.push({ id: DB.proximoId.comentario++, autor: SESSAO.usuarioId, texto });
  registrarEvento("Comentou em uma publicação");
  return { ok: true };
}

function curtirPost(postId) {
  const s = exigeSessao(); if (s) return s;
  const p = DB.posts.find((x) => x.id === postId);
  if (!p) return falha("post_nao_encontrado", "Publicação não encontrada.");
  const uid = SESSAO.usuarioId;
  const i = p.curtidas.indexOf(uid);
  if (i >= 0) { p.curtidas.splice(i, 1); return { ok: true, ativo: false }; }
  p.curtidas.push(uid);
  registrarEvento("Curtiu uma publicação");
  return { ok: true, ativo: true };
}

function seguir(tipo, id) {
  const s = exigeSessao(); if (s) return s;
  const uid = SESSAO.usuarioId;
  if (tipo === "usuario" && id === uid) return falha("proprio", "Não é possível seguir a si mesmo.");
  const alvo = tipo === "ator" ? atorPorId(id) : usuarioPorId(id);
  if (!alvo) return falha("alvo_nao_encontrado", "Perfil não encontrado.");
  if (seguindoAlvo(uid, tipo, id)) return { ok: true, jaSegue: true, msg: "Você já segue este perfil. A relação não foi duplicada." };
  DB.seguindo.push({ usuario: uid, tipo, id });
  registrarEvento(`Passou a seguir ${alvo.nome}`);
  return { ok: true, jaSegue: false };
}

function deixarDeSeguir(tipo, id) {
  const s = exigeSessao(); if (s) return s;
  const uid = SESSAO.usuarioId;
  DB.seguindo = DB.seguindo.filter((x) => !(x.usuario === uid && x.tipo === tipo && x.id === id));
  return { ok: true };
}

function perfilPublico(tipo, id) {
  const c = exigeConexao(); if (c) return c;
  const uid = SESSAO.usuarioId;
  const alvo = tipo === "ator" ? atorPorId(id) : usuarioPorId(id);
  if (!alvo) return falha("alvo_nao_encontrado", "Perfil não encontrado.");
  return {
    ok: true, tipo, id, nome: alvo.nome, souEu: tipo === "usuario" && id === uid,
    seguindo: seguindoAlvo(uid, tipo, id),
    publicacoes: DB.posts.filter((p) => p.autor.tipo === tipo && p.autor.id === id).length,
  };
}

/* ---------- ações do painel da demonstração (alteram os dados do "servidor") ---------- */
function removerFilmeDoCatalogo(id) {
  DB.filmes = DB.filmes.filter((f) => f.id !== id);
  DB.clubes.forEach((c) => { c.candidatos = c.candidatos.filter((x) => x !== id); });
}
function removerAtorDoCatalogo(id) { DB.atores = DB.atores.filter((a) => a.id !== id); }
function removerClube(id) { DB.clubes = DB.clubes.filter((c) => c.id !== id); }
