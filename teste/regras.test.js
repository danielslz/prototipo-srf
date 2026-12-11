/* Testa as regras do protótipo (cenários da Entrega 7) sem navegador.
   Uso: node prototipo-html/teste/regras.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = path.join(__dirname, "..", "js");
const ctx = vm.createContext({ console });
for (const f of ["dados.js", "regras.js"]) vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f });
const run = (codigo) => vm.runInContext(codigo, ctx);

let total = 0, falhas = 0;
function ok(cond, nome) {
  total++;
  if (!cond) { falhas++; console.log("FALHOU:", nome); }
}
function limpar() { run("reiniciarDemonstracao()"); }
function comoAna() { limpar(); run('entrar("ana@exemplo.com","123456")'); }
function novo() {
  limpar();
  run('registrar("Novo","novo@exemplo.com","123456"); entrar("novo@exemplo.com","123456")');
}
const J = (c) => JSON.parse(JSON.stringify(run(`(${c})`)));

/* UC-01 */
limpar();
let r = J('registrar("Teste","Teste@Exemplo.com","abcdef")');
ok(r.ok && r.usuario.email === "teste@exemplo.com", "UC-01 principal: e-mail em minúsculas");
r = J('registrar("Outro","TESTE@exemplo.com","abcdef")');
ok(!r.ok && r.erro === "email_existente", "UC-01 A1: e-mail já cadastrado");
r = J('entrar("teste@exemplo.com","errada")');
ok(!r.ok && r.msg === "E-mail ou senha inválidos.", "UC-01 A2: mensagem genérica");
r = J('entrar("naoexiste@exemplo.com","abcdef")');
ok(!r.ok && r.msg === "E-mail ou senha inválidos.", "UC-01 A2: mesma mensagem para e-mail inexistente");
ok(J('entrar("teste@exemplo.com","abcdef")').ok, "UC-01 principal: login");
ok(!J('registrar("","a@b.co","123456")').ok && !J('registrar("x","a@b.co","123")').ok, "UC-01: validações de nome e senha");
run("SIM.offline = true");
ok(J('entrar("teste@exemplo.com","abcdef")').erro === "conexao", "UC-01 E1: sem conexão");
run("SIM.offline = false");

/* UC-02 e UC-03 */
comoAna();
const f = (id) => run(`FOTOS_EXEMPLO.find(x=>x.id==="${id}")`);
ok(J(`enviarFoto(${JSON.stringify(f("f1"))})`).ok, "UC-02 principal");
ok(J(`enviarFoto(${JSON.stringify(f("f7"))})`).erro === "imagem_vazia", "UC-02 A2: imagem vazia");
run("SIM.sessaoExpirada = true");
ok(J(`enviarFoto(${JSON.stringify(f("f1"))})`).erro === "sessao", "UC-02 E1: sessão expirada");
run("SIM.sessaoExpirada = false");
r = J(`descobrir(${JSON.stringify(f("f1"))})`);
ok(r.ok && r.atores.length === 5, "UC-03: até 5 atores");
ok(r.atores.every((x, i, a) => x.score >= 0 && x.score <= 1 && (i === 0 || a[i - 1].score >= x.score)), "UC-03: scores entre 0 e 1 e decrescentes");
const r2 = J(`descobrir(${JSON.stringify(f("f1"))})`);
ok(JSON.stringify(r.atores) === JSON.stringify(r2.atores), "UC-03: mesma foto, mesmo resultado");
ok(J(`descobrir(${JSON.stringify(f("f5"))})`).erro === "sem_rosto", "UC-03 A1: sem rosto");
r = J(`descobrir(${JSON.stringify(f("f6"))})`);
ok(r.ok && r.atores.length === 0 && r.aviso, "UC-03 A2: nenhum ator acima do limiar");
run("SIM.mlIndisponivel = true");
ok(J(`descobrir(${JSON.stringify(f("f1"))})`).erro === "ml", "UC-03 E1: serviço de visão indisponível");
run("SIM.mlIndisponivel = false");
ok(run("DB.eventos[0].texto").startsWith("Visualizou o ator"), "UC-03: visualização do ator registrada");

/* UC-04 */
r = J("paginaAtor(1)");
ok(r.ok && r.filmes.length > 0, "UC-04 principal");
ok(J("paginaAtor(99)").erro === "ator_nao_encontrado", "UC-04 A1: ator inexistente");
r = J("paginaAtor(12)");
ok(r.ok && r.filmes.length === 0, "UC-04 A2: ator sem filmes");

/* UC-05 e UC-06 */
r = J("ficha(1)");
ok(r.ok && r.notas && r.onde.length > 0, "UC-05 principal");
run("SIM.fonteExternaIndisponivel = true");
r = J("ficha(1)");
ok(r.ok && r.notas === null && r.onde === null && r.externaIndisponivel, "UC-05 A1: fonte externa indisponível");
run("SIM.fonteExternaIndisponivel = false");
ok(J("ficha(8)").onde.length === 0, "UC-05: filme sem dados de disponibilidade");
ok(J("ficha(99)").erro === "filme_nao_encontrado", "UC-05 E1: filme inexistente");
ok(J("catalogo()").filmes.length === 14, "UC-06 principal: catálogo");
run("SIM.catalogoVazio = true");
ok(J("catalogo()").filmes.length === 0, "UC-06 A1: catálogo vazio");
run("SIM.catalogoVazio = false");

/* UC-07 */
comoAna();
ok(J("avaliar(7, 3.5)").ok, "UC-07 principal: avaliar");
ok(J("avaliar(7, 5.5)").erro === "validacao" && J("avaliar(7, 0)").erro === "validacao", "UC-07 A2: nota fora da faixa");
ok(J("avaliar(99, 4)").erro === "filme_nao_encontrado", "UC-07 A1: filme inexistente");
const antes = run("DB.eventos.length");
J("avaliar(99, 4)");
ok(run("DB.eventos.length") === antes, "UC-07 A1: nenhum evento criado");
ok(J("curtirFilme(7)").ativo === true && J("salvarFilme(7)").ativo === true, "UC-07: curtir e salvar");
ok(run("DB.eventos.length") > antes, "UC-07: cada ação gera um evento");
run("SIM.sessaoExpirada = true");
ok(J("avaliar(7, 4)").erro === "sessao", "UC-07 E1: sessão expirada");
run("SIM.sessaoExpirada = false");

/* UC-08 */
novo();
r = J("recomendar(null)");
ok(r.ok && r.semHistorico && r.itens[0].filme.pop >= r.itens[1].filme.pop, "UC-08 A1: sem histórico, popularidade");
ok(/Popular/.test(r.itens[0].motivo), "UC-08: motivo informa popularidade");
J("avaliar(1, 5)");
r = J("recomendar(null)");
ok(!r.semHistorico && r.itens.every((x) => x.filme.id !== 1), "UC-08: avaliação muda a lista e some o já avaliado");
ok(r.itens.some((x) => /Ficção científica/.test(x.motivo)), "UC-08: motivo cita o gênero bem avaliado");
r = J("recomendar(5)");
ok(/Zoe Park/.test(r.itens[0].motivo) || r.itens.some((x) => /Zoe Park/.test(x.motivo)), "UC-08 A2: filmes do ator citam o ator");
run("SIM.sessaoExpirada = true");
ok(J("recomendar(null)").erro === "sessao", "UC-08 E1: sessão expirada");
run("SIM.sessaoExpirada = false");

/* UC-08: comunidade */
comoAna();
J("definirFilmeDaSemana(1, 9)");
r = J("recomendar(null)");
ok(r.itens.find((x) => x.filme.id === 9).motivo.includes("filme da semana do clube"), "UC-08: filme da semana do clube entra com motivo");

/* UC-13 */
novo();
r = J("perfilDeGosto()");
ok(r.ok && r.vazio, "UC-13 A1: perfil vazio");
J("avaliar(1, 5)"); J("avaliar(3, 4.5)");
r = J("perfilDeGosto()");
ok(!r.vazio && r.generos.length > 0 && r.pesaram.length === 2, "UC-13 principal: gêneros e filmes que pesaram");
ok(J('ajustarGeneroOculto("Terror", true)').ok, "UC-13: ocultar gênero");
J('ajustarGeneroOculto("Ficção científica", true)');
r = J("recomendar(null)");
ok(r.itens.every((x) => !x.filme.generos.every((g) => ["Terror", "Ficção científica"].includes(g))), "UC-13: gênero oculto não aparece sozinho");
run("SIM.falhaGravar = true");
ok(J("zerarPerfil()").erro === "gravar", "UC-13 E1: falha ao gravar");
ok(run("DB.avaliacoes.filter(a=>a.usuario===SESSAO.usuarioId).length") === 2, "UC-13 E1: perfil anterior mantido");
run("SIM.falhaGravar = false");
ok(J("zerarPerfil()").ok && J("perfilDeGosto()").vazio, "UC-13 principal: zerar perfil");
ok(run("usuarioAtual() !== null"), "UC-13: conta preservada");
ok(J("recomendar(null)").semHistorico, "UC-13: após zerar, volta à popularidade");

/* UC-09 */
novo();
ok(J('criarClube("")').erro === "validacao" && J('criarClube("x".repeat(121))').erro === "validacao", "UC-09: nome de 1 a 120");
r = J('criarClube("Meu clube")');
ok(r.ok && r.clube.dono === run("SESSAO.usuarioId") && r.clube.membros.length === 1, "UC-09 principal: criador é dono e membro");
r = J("entrarNoClube(1)");
ok(r.ok && !r.jaMembro, "UC-09 A1: entrar em clube");
r = J("entrarNoClube(1)");
ok(r.ok && r.jaMembro && run("DB.clubes[0].membros.filter(m=>m===SESSAO.usuarioId).length") === 1, "UC-09 A2: não duplica a participação");
ok(J("entrarNoClube(99)").erro === "clube_nao_encontrado", "UC-09 A3: clube inexistente");

/* UC-10 */
comoAna();
ok(J("definirFilmeDaSemana(1, 5)").ok, "UC-10 principal: dono define");
ok(J("definirFilmeDaSemana(2, 5)").erro === "permissao", "UC-10 A1: não é o dono");
ok(J("definirFilmeDaSemana(1, 99)").erro === "filme_nao_encontrado" && run("DB.clubes[0].filmeSemana") === 5, "UC-10 A2: filme inexistente mantém o anterior");

/* UC-11 */
comoAna();
r = J("votar(1, 5)");
ok(r.ok && !r.trocou, "UC-11 principal: voto");
const votosAntes = run("Object.keys(DB.clubes[0].votos).length");
r = J("votar(1, 3)");
ok(r.ok && r.trocou && run("Object.keys(DB.clubes[0].votos).length") === votosAntes, "UC-11 A3: troca de voto não aumenta a contagem");
ok(J("votar(1, 99)").erro === "filme_nao_encontrado", "UC-11 A2: filme inexistente");
ok(J('enviarMensagem(1, "Olá")').ok, "UC-11 principal: mensagem");
r = J('enviarMensagem(3, "Posso?")');
ok(r.erro === "nao_membro" && r.oferecerEntrar, "UC-11 A1: não membro, com oferta de entrar");
ok(J("votar(3, 8)").erro === "nao_membro", "UC-11 A1: não membro não vota");

/* UC-12 */
novo();
r = J("feed()");
ok(r.ok && r.vazio && r.sugestoes, "UC-12 A1: feed vazio com sugestões");
ok(J('publicar("", null)').erro === "validacao" && J('publicar("x".repeat(501), null)').erro === "validacao", "UC-12 A2: texto de 1 a 500");
ok(J('publicar("Meu primeiro post", 1)').ok && J("feed()").posts[0].texto === "Meu primeiro post", "UC-12 principal: post no topo");
const pid = run("DB.posts[0].id");
ok(J(`comentar(${pid}, "Comentário")`).ok && J(`curtirPost(${pid})`).ativo === true, "UC-12: comentar e curtir");
ok(J(`seguir("usuario", ${run("SESSAO.usuarioId")})`).erro === "proprio", "UC-12 A3: não seguir a si mesmo");
ok(J(`seguir("usuario", 2)`).ok, "UC-12: seguir");
ok(J('seguir("usuario", 2)').jaSegue === true && run("DB.seguindo.filter(s=>s.usuario===SESSAO.usuarioId&&s.id===2&&s.tipo==='usuario').length") === 1, "UC-12 A4: seguir duas vezes não duplica");
ok(J("feed()").posts.some((p) => p.autor.id === 2), "UC-12: publicações do seguido entram no feed");
J('deixarDeSeguir("usuario", 2)');
ok(!J("feed()").posts.some((p) => p.autor.id === 2 && p.autor.tipo === "usuario"), "UC-12 A5: deixar de seguir tira do feed");
run("SIM.offline = true");
ok(J('publicar("texto", null)').erro === "conexao", "UC-12 E1: sem conexão");
run("SIM.offline = false");

console.log(`${total - falhas} de ${total} verificações passaram`);
process.exit(falhas ? 1 : 0);
