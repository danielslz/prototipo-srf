/* Teste de interface: abre o protótipo com ?teste e confere os fluxos tocando nos botões.
   O resultado aparece na página. Não faz parte do aplicativo. */
"use strict";
(function () {
  UI.rapido = true;
  const cel = $("#celular");
  const linhas = [];
  let falhas = 0;
  const ok = (c, nome) => { linhas.push(`${c ? "ok    " : "FALHOU"} ${nome}`); if (!c) falhas++; };
  const texto = () => cel.textContent.replace(/\s+/g, " ");
  const tem = (t) => texto().includes(t);
  const clicar = (sel) => { const el = typeof sel === "string" ? $(sel, cel) : sel; if (!el) { linhas.push(`FALHOU sem elemento ${sel}`); falhas++; return; } el.click(); };
  const acao = (a, id) => clicar(`[data-acao="${a}"]${id != null ? `[data-id="${id}"]` : ""}`);
  const digitar = (sel, v) => { const el = $(sel, cel); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
  const enviarForm = () => $("form", cel).dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

  /* UC-01 */
  reiniciarDemonstracao(); abrirEntrada();
  acao("modoAuth", "criar");
  digitar('[data-campo="nome"]', "Teste"); digitar('[data-campo="email"]', "ana@exemplo.com"); digitar('[data-campo="senha"]', "abcdef");
  enviarForm();
  ok(tem("já está cadastrado") && tem("Entrar com esta conta"), "UC-01 A1: e-mail repetido sugere entrar");
  digitar('[data-campo="email"]', "novo@exemplo.com"); enviarForm();
  ok(tem("Conta criada"), "UC-01: conta criada");
  digitar('[data-campo="email"]', "novo@exemplo.com"); digitar('[data-campo="senha"]', "errada"); enviarForm();
  ok(tem("E-mail ou senha inválidos."), "UC-01 A2: mensagem genérica");
  SIM.offline = true; digitar('[data-campo="senha"]', "abcdef"); enviarForm();
  ok(tem("Sem conexão") && tem("Tentar novamente"), "UC-01 E1: sem conexão com nova tentativa");
  SIM.offline = false; acao("enviarAuth");
  ok(tem("Filmes") && $(".abas", cel) !== null, "UC-01: login abre o aplicativo");

  /* UC-06 e UC-05 */
  ok(cel.querySelectorAll(".card-filme").length === 14, "UC-06: 14 filmes em grade");
  acao("filtro", "Terror");
  ok(cel.querySelectorAll(".card-filme").length === 2, "UC-06: filtro por gênero");
  acao("filtro", "");
  acao("abrirFicha", 1);
  ok(tem("Sinopse") && tem("Onde assistir") && tem("Notas externas"), "UC-05: ficha completa");
  clicar('[data-acao="nota"][data-nota="4.5"]');
  ok(tem("Sua nota: 4,5"), "UC-07: avaliar com meia estrela");
  digitar('[data-campo="notaDigitada"]', "7"); acao("notaDigitada", 1);
  ok(tem("entre 0,5 e 5,0") || $("#toast").textContent.includes("entre 0,5 e 5,0"), "UC-07 A2: nota fora da faixa");
  acao("curtirFilme", 1); acao("salvarFilme", 1);
  ok(tem("Curtido") && tem("Salvo"), "UC-07: curtir e salvar");
  SIM.fonteExternaIndisponivel = true; abrirAba("filmes"); acao("abrirFicha", 2);
  ok(tem("não estão disponíveis agora"), "UC-05 A1: fonte externa indisponível");
  SIM.fonteExternaIndisponivel = false;
  abrirAba("filmes"); acao("abrirFicha", 8);
  ok(tem("Não há dados de disponibilidade"), "UC-05: filme sem dados de disponibilidade");
  /* filme removido depois de a lista ser carregada */
  abrirAba("filmes"); removerFilmeDoCatalogo(9); acao("abrirFicha", 9);
  ok($("#toast").textContent.includes("Filme não encontrado") && cel.querySelectorAll(".card-filme").length === 13, "UC-06 A2: filme removido atualiza a lista");
  SIM.catalogoVazio = true; abrirAba("filmes");
  ok(tem("Ainda não há filmes"), "UC-06 A1: catálogo vazio");
  SIM.catalogoVazio = false;

  /* UC-02, UC-03 e UC-04 */
  abrirAba("scan");
  SIM.cameraNegada = true; acao("tirarFoto");
  ok(tem("permissão de câmera foi negada"), "UC-02 A1: câmera negada oferece a galeria");
  SIM.cameraNegada = false; acao("tirarFoto");
  ok(cel.querySelectorAll(".foto-opcao").length === 7, "UC-02: câmera simulada com 7 opções");
  acao("escolherFoto", "f7"); acao("enviarFoto");
  ok(tem("A imagem está vazia"), "UC-02 A2: imagem vazia");
  acao("voltar"); acao("escolherFoto", "f1"); acao("enviarFoto");
  ok(cel.querySelectorAll(".linha-ator").length === 5 && tem("não identificação"), "UC-03: cinco atores com score");
  ok(UI.foto === null, "UC-03: foto descartada após o processamento");
  acao("verAtor", 1);
  ok(tem("Neon Horizon") && tem("Correspondência visual"), "UC-04: página do ator com filmes");
  acao("seguir"); ok(tem("Seguindo"), "UC-12: seguir ator");
  abrirAba("scan"); acao("galeria"); acao("escolherFoto", "f5"); acao("enviarFoto");
  ok(tem("Nenhum rosto foi detectado"), "UC-03 A1: sem rosto");
  abrirAba("scan"); acao("galeria"); acao("escolherFoto", "f6"); acao("enviarFoto");
  ok(tem("Nenhum ator ficou semelhante"), "UC-03 A2: nenhum ator semelhante");
  abrirAba("scan"); acao("galeria"); acao("escolherFoto", "f1"); SIM.mlIndisponivel = true; acao("enviarFoto");
  ok(tem("serviço de visão não está disponível") && tem("Tentar de novo"), "UC-03 E1: serviço de visão indisponível");
  SIM.mlIndisponivel = false; acao("tentarDeNovo");
  ok(cel.querySelectorAll(".linha-ator").length === 5, "UC-03: nova tentativa funciona");
  removerAtorDoCatalogo(1);
  abrirAba("scan"); acao("galeria"); acao("escolherFoto", "f1"); acao("enviarFoto");
  ok(cel.querySelectorAll(".linha-ator").length === 4, "UC-04: ator removido sai do resultado");

  /* UC-08 e UC-13 */
  abrirAba("paravoce");
  ok(tem("Você avaliou bem") || tem("Você ainda não avaliou"), "UC-08: recomendações com motivo");
  abrirAba("scan"); ACOES.recomAtor({ dataset: { id: 4 } });
  ok(tem("Com base em Noah Reyes") && tem("Noah Reyes no elenco"), "UC-08 A2: recomendações a partir de um ator");
  ACOES.abrirPerfil(); ACOES.meuGosto();
  ok(tem("Gêneros que mais pesam") && tem("patrocínio oculto"), "UC-13: tela de perfil de gosto");
  acao("ocultar", "Terror"); ok(tem("Terror (oculto)"), "UC-13: ocultar gênero");
  acao("zerarPerfil"); acao("fecharModal");
  ok(tem("Gêneros que mais pesam"), "UC-13 A2: cancelar não apaga");
  SIM.falhaGravar = true; acao("zerarPerfil"); acao("confirmarZerar");
  ok($("#toast").textContent.includes("Não foi possível gravar"), "UC-13 E1: falha ao gravar");
  SIM.falhaGravar = false; acao("zerarPerfil"); acao("confirmarZerar");
  ok(tem("Seu perfil está vazio"), "UC-13: perfil zerado");

  /* UC-09, UC-10 e UC-11 (conta de exemplo) */
  UI.rascunho = {};
  sair(); entrar("ana@exemplo.com", "123456");
  abrirAba("clubes");
  ok(tem("Sessão Sci-Fi") && tem("Terror e Pipoca") && cel.querySelector('[data-acao="entrarClube"]'), "UC-09: lista de clubes");
  acao("criarClubeAbrir"); digitar('[data-campo="nomeClube"]', "x".repeat(121)); acao("criarClube");
  ok(tem("de 1 a 120 caracteres") && $("#contador-clube").textContent === "121/120", "UC-09: nome acima de 120");
  digitar('[data-campo="nomeClube"]', "Clube da Ana"); acao("criarClube");
  ok(tem("Clube da Ana") && tem("Definir filme da semana"), "UC-09: clube criado e aberto");
  voltar(); abrirAba("clubes"); acao("entrarClube", 3);
  ok(tem("Você entrou no clube") || cel.querySelectorAll(".selo").length > 0, "UC-09 A1: entrar em clube");
  ACOES_PAINEL.entrarDeNovo();
  ok($("#toast").textContent.includes("não foi duplicada"), "UC-09 A2: já é membro");
  removerClube(2); acao("abrirClube", 2);
  ok($("#toast").textContent.includes("Clube não encontrado") && !tem("Clássicos de Domingo"), "UC-09 A3: clube removido");
  acao("abrirClube", 1);
  acao("definirFilmeAbrir"); acao("definirFilme", 5);
  ok(tem("Gravity Wells"), "UC-10: dono define o filme da semana");
  abrirAba("clubes"); acao("abrirClube", 3);
  ok(tem("Você entrou") === false && !tem("Você não é membro"), "UC-11: Ana agora é membro do clube 3");
  /* não membro: usa o clube 3 depois de sair dele */
  DB.clubes.find((c) => c.id === 3).membros = [3, 4];
  abrirAba("clubes"); acao("abrirClube", 3);
  ok(tem("Você não é membro"), "UC-11 A1: aviso para não membro");
  acao("votar", 13);
  ok(tem("Deseja entrar agora?"), "UC-11 A1: oferta de entrar ao votar");
  acao("fecharModal");
  abrirAba("clubes"); acao("abrirClube", 2 === 2 ? 1 : 1);
  acao("votar", 3);
  ok(tem("Seu voto") && tem("Voto trocado") || $("#toast").textContent.includes("Voto"), "UC-11: voto registrado");
  digitar('[data-campo="msg"]', "Mensagem de teste"); acao("enviarMsg");
  ok(tem("Mensagem de teste"), "UC-11: mensagem publicada");
  removerFilmeDoCatalogo(12); acao("votar", 12);
  ok($("#toast").textContent.includes("não foi encontrado"), "UC-11 A2: voto em filme removido");
  acao("definirFilmeAbrir"); removerFilmeDoCatalogo(14); acao("definirFilme", 14);
  ok($("#toast").textContent.includes("anterior foi mantido"), "UC-10 A2: filme removido mantém o anterior");
  abrirAba("clubes"); acao("abrirClube", 2 === 2 ? 1 : 1);

  /* UC-12 */
  abrirAba("feed");
  ok(cel.querySelectorAll(".post").length >= 2, "UC-12: feed com publicações de quem a Ana segue");
  digitar('[data-campo="post"]', "x".repeat(501)); acao("publicar");
  ok($("#toast").textContent.includes("1 a 500") && $("#contador-post").textContent === "501/500", "UC-12 A2: texto acima de 500");
  digitar('[data-campo="post"]', "Meu post de teste"); acao("publicar");
  ok(tem("Meu post de teste"), "UC-12: publicar");
  SIM.offline = true; digitar('[data-campo="post"]', "Texto mantido"); acao("publicar");
  ok($("#toast").textContent.includes("O texto foi mantido") && $('[data-campo="post"]').value === "Texto mantido", "UC-12 E1: texto mantido sem conexão");
  SIM.offline = false;
  ACOES_PAINEL.seguirMim();
  ok($("#toast").textContent.includes("si mesmo"), "UC-12 A3: não seguir a si mesmo");
  ACOES_PAINEL.seguirDeNovo();
  ok($("#toast").textContent.includes("já segue"), "UC-12 A4: seguir duas vezes");
  acao("verPerfil", 2); acao("deixarSeguir");
  abrirAba("feed");
  ok(!tem("Revi Neon Horizon"), "UC-12 A5: deixar de seguir tira as publicações do feed");
  const antes = cel.querySelectorAll(".post").length;
  clicar(cel.querySelector('[data-acao="curtirPost"]'));
  ok(cel.querySelectorAll(".post").length === antes, "UC-12: curtir mantém o feed");
  acao("abrirPost", cel.querySelector('[data-acao="abrirPost"]').dataset.id);
  digitar('[data-campo="comentario"]', "Comentário de teste"); ACOES.comentar({ dataset: { id: telaAtual().params.id } });
  ok(tem("Comentário de teste"), "UC-12: comentar");
  /* sessão expirada */
  SIM.sessaoExpirada = true; abrirAba("paravoce");
  ok(tem("sessão expirou") && tem("Entrar"), "UC-08 E1: sessão expirada leva à entrada");

  const pre = document.createElement("pre");
  pre.id = "resultado-teste";
  pre.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;margin:0;padding:8px;background:#fff;color:#111;font-size:11px;z-index:99;overflow:auto";
  pre.textContent = `${linhas.length - falhas} de ${linhas.length} verificações passaram\n` + linhas.filter((l) => l.startsWith("FALHOU")).join("\n") + "\n\n" + linhas.join("\n");
  document.body.appendChild(pre);
})();
