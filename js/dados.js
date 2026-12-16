/* Dados de exemplo do protótipo. Tudo é fictício: títulos, pessoas, notas e serviços. */
"use strict";

const GENEROS = ["Ficção científica", "Drama", "Ação", "Romance", "Suspense", "Comédia", "Terror"];

const CORES_POSTER = [
  ["#1f3a73", "#4d7ad6"], ["#3b2a6b", "#8a6fd1"], ["#7a2e2e", "#d9775f"], ["#2e6a5e", "#6fc4a8"],
  ["#5a4a1f", "#d1b25c"], ["#274b66", "#6bb1d6"], ["#5c2a59", "#c26fb9"], ["#2f5a2f", "#7fc27f"],
  ["#6b3a1f", "#d6935c"], ["#233a4d", "#5f8fb3"], ["#4d2330", "#c76f88"], ["#3d4d23", "#a8c25c"],
  ["#2a3b6b", "#6f8ad1"], ["#59302a", "#d6805c"],
];

const FILMES_BASE = [
  { id: 1, titulo: "Neon Horizon", ano: 2021, generos: ["Ficção científica", "Drama"], diretor: "R. Vega", pop: 0.92, atores: [1, 2],
    sinopse: "Em uma cidade costeira iluminada por painéis, uma engenheira descobre que o brilho que sustenta a rede de energia esconde um sinal que ninguém deveria ouvir.",
    notas: { publico: "8,1", critica: "7,6" }, onde: [["CineMais", "assinatura"], ["TelaPlay", "aluguel"]] },
  { id: 2, titulo: "Silent Harbor", ano: 2019, generos: ["Drama"], diretor: "K. Ito", pop: 0.71, atores: [3, 6],
    sinopse: "Dois irmãos reabrem o porto da família após anos de silêncio e precisam decidir o que fazer com o que o pai deixou.",
    notas: { publico: "7,4", critica: "7,9" }, onde: [["FilmeFlix", "assinatura"]] },
  { id: 3, titulo: "Crimson Circuit", ano: 2022, generos: ["Ação", "Ficção científica"], diretor: "R. Vega", pop: 0.85, atores: [2, 4, 7],
    sinopse: "Uma corrida clandestina entre robôs de resgate vira uma disputa pelo controle da energia de uma metrópole inteira.",
    notas: { publico: "7,8", critica: "6,9" }, onde: [["CineMais", "assinatura"], ["TelaPlay", "compra"]] },
  { id: 4, titulo: "Paper Moons", ano: 2018, generos: ["Romance", "Drama"], diretor: "L. Park", pop: 0.64, atores: [3, 9],
    sinopse: "Uma restauradora de cartazes antigos e um projecionista aposentado se encontram durante a reforma de um cinema de bairro.",
    notas: { publico: "7,6", critica: "7,2" }, onde: [["FilmeFlix", "assinatura"], ["TelaPlay", "aluguel"]] },
  { id: 5, titulo: "Gravity Wells", ano: 2023, generos: ["Ficção científica", "Suspense"], diretor: "K. Ito", pop: 0.88, atores: [1, 5, 8],
    sinopse: "A tripulação de uma estação de mineração percebe que os poços de gravidade que exploram não estão onde os mapas indicam.",
    notas: { publico: "8,3", critica: "8,0" }, onde: [["CineMais", "assinatura"]] },
  { id: 6, titulo: "Last Train to Aurora", ano: 2020, generos: ["Suspense", "Drama"], diretor: "M. Duarte", pop: 0.69, atores: [4, 9],
    sinopse: "Durante uma viagem noturna, passageiros de um trem sem paradas começam a notar que ninguém sabe quem comprou as passagens.",
    notas: { publico: "7,2", critica: "7,0" }, onde: [["FilmeFlix", "assinatura"]] },
  { id: 7, titulo: "Sunday Matinee", ano: 2017, generos: ["Comédia", "Romance"], diretor: "L. Park", pop: 0.58, atores: [11, 10],
    sinopse: "Dois vizinhos que brigam por causa da sessão de domingo do cinema da rua descobrem que gostam dos mesmos filmes.",
    notas: { publico: "6,8", critica: "6,4" }, onde: [["TelaPlay", "aluguel"], ["TelaPlay", "compra"]] },
  { id: 8, titulo: "The Hollow Orchard", ano: 2022, generos: ["Terror", "Suspense"], diretor: "S. Mbeki", pop: 0.73, atores: [5, 6],
    sinopse: "Uma família herda um pomar onde as árvores florescem fora de época e as visitas nunca voltam pelo mesmo caminho.",
    notas: { publico: "7,0", critica: "7,3" }, onde: [] },
  { id: 9, titulo: "Iron Tide", ano: 2024, generos: ["Ação"], diretor: "R. Vega", pop: 0.81, atores: [2, 7, 10],
    sinopse: "Uma equipe de salvamento marítimo precisa atravessar uma maré anormal para chegar a uma plataforma isolada.",
    notas: { publico: "7,5", critica: "6,6" }, onde: [["CineMais", "assinatura"], ["FilmeFlix", "aluguel"]] },
  { id: 10, titulo: "Midnight Laughs", ano: 2021, generos: ["Comédia"], diretor: "A. Moreau", pop: 0.62, atores: [11, 8],
    sinopse: "Uma comediante de palco que perdeu a voz precisa fazer a última apresentação da casa de shows sem falar.",
    notas: { publico: "6,9", critica: "6,5" }, onde: [["TelaPlay", "assinatura"]] },
  { id: 11, titulo: "Echoes of Salt", ano: 2016, generos: ["Drama"], diretor: "K. Ito", pop: 0.55, atores: [3, 10],
    sinopse: "Uma cartógrafa volta à vila de pescadores onde cresceu para refazer o mapa de uma costa que mudou.",
    notas: { publico: "7,1", critica: "7,7" }, onde: [["FilmeFlix", "assinatura"]] },
  { id: 12, titulo: "Starlit Detour", ano: 2023, generos: ["Comédia", "Ficção científica"], diretor: "M. Duarte", pop: 0.66, atores: [1, 11],
    sinopse: "Um motorista de aplicativo recebe a corrida mais estranha da carreira: levar um passageiro até uma estrela.",
    notas: { publico: "7,3", critica: "6,8" }, onde: [["CineMais", "aluguel"], ["TelaPlay", "assinatura"]] },
  { id: 13, titulo: "Velvet Static", ano: 2019, generos: ["Terror"], diretor: "S. Mbeki", pop: 0.52, atores: [6, 4],
    sinopse: "Um técnico de rádio passa a captar uma transmissão que descreve, com um dia de antecedência, o que acontece na sua rua.",
    notas: { publico: "6,6", critica: "6,1" }, onde: [] },
  { id: 14, titulo: "Last Light Over Rio", ano: 2024, generos: ["Romance", "Drama"], diretor: "A. Moreau", pop: 0.77, atores: [9, 7],
    sinopse: "Durante um apagão que cobre toda a cidade, uma fotógrafa e um motorista de ônibus atravessam a noite juntos.",
    notas: { publico: "7,9", critica: "7,5" }, onde: [["FilmeFlix", "assinatura"], ["CineMais", "compra"]] },
];

const ATORES_BASE = [
  { id: 1, nome: "Ava Stone" }, { id: 2, nome: "Liam Frost" }, { id: 3, nome: "Mia Chen" },
  { id: 4, nome: "Noah Reyes" }, { id: 5, nome: "Zoe Park" }, { id: 6, nome: "Eli Marsh" },
  { id: 7, nome: "Nina Okafor" }, { id: 8, nome: "Theo Lindqvist" }, { id: 9, nome: "Sara Duval" },
  { id: 10, nome: "Omar Haddad" }, { id: 11, nome: "Lia Moretti" }, { id: 12, nome: "Jonas Weber" },
];

/* Fotos de exemplo da tela Scan. O resultado de cada uma é combinado de antemão. */
const FOTOS_EXEMPLO = [
  { id: "f1", nome: "Retrato 1", tipo: "rosto", cor: "#e9b996", resultado: "A" },
  { id: "f2", nome: "Retrato 2", tipo: "rosto", cor: "#c98f6b", resultado: "B" },
  { id: "f3", nome: "Foto de cena", tipo: "cena", cor: "#f0c9a8", resultado: "C" },
  { id: "f4", nome: "Cartaz de filme", tipo: "cartaz", cor: "#d9a58a", resultado: "D" },
  { id: "f5", nome: "Paisagem", tipo: "paisagem", cor: "#6bb1d6", resultado: "SEM_ROSTO" },
  { id: "f6", nome: "Rosto distante", tipo: "rosto", cor: "#b7b7b7", resultado: "VAZIO_ATORES" },
  { id: "f7", nome: "Arquivo vazio", tipo: "vazio", cor: "#cccccc", resultado: "ARQUIVO_VAZIO" },
];

/* Atores mais próximos por conjunto: [id do ator, score]. */
const CONJUNTOS_SCAN = {
  A: [[1, 0.91], [3, 0.86], [5, 0.79], [7, 0.72], [6, 0.65]],
  B: [[2, 0.89], [4, 0.83], [8, 0.77], [10, 0.70], [12, 0.61]],
  C: [[3, 0.88], [9, 0.81], [11, 0.76], [1, 0.69], [4, 0.60]],
  D: [[4, 0.90], [7, 0.84], [2, 0.78], [9, 0.71], [11, 0.63]],
};

function criarBanco() {
  const copia = (x) => JSON.parse(JSON.stringify(x));
  return {
    proximoId: { usuario: 10, clube: 10, post: 100, comentario: 100, mensagem: 100 },
    usuarios: [
      { id: 1, nome: "Ana Souza", email: "ana@exemplo.com", senha: "123456" },
      { id: 2, nome: "Bruno Lima", email: "bruno@exemplo.com", senha: "123456" },
      { id: 3, nome: "Carla Nunes", email: "carla@exemplo.com", senha: "123456" },
      { id: 4, nome: "Diego Alves", email: "diego@exemplo.com", senha: "123456" },
    ],
    filmes: copia(FILMES_BASE),
    atores: copia(ATORES_BASE),
    avaliacoes: [
      { usuario: 1, filme: 1, nota: 5 }, { usuario: 1, filme: 5, nota: 4.5 },
      { usuario: 1, filme: 4, nota: 4 }, { usuario: 1, filme: 2, nota: 3 },
    ],
    curtidasFilme: [{ usuario: 1, filme: 1 }],
    salvos: [{ usuario: 1, filme: 3 }],
    ocultos: {},
    seguindo: [{ usuario: 1, tipo: "usuario", id: 2 }, { usuario: 1, tipo: "ator", id: 1 }],
    posts: [
      { id: 1, autor: { tipo: "usuario", id: 2 }, texto: "Revi Neon Horizon ontem. A cena do painel de energia continua sendo a melhor do ano.", filmeId: 1, quando: "há 2 h", curtidas: [3], comentarios: [{ id: 1, autor: 3, texto: "Concordo, a trilha ajuda muito." }] },
      { id: 2, autor: { tipo: "ator", id: 1 }, texto: "Último dia de gravação de um projeto novo. Obrigada a quem acompanha.", filmeId: null, quando: "há 5 h", curtidas: [], comentarios: [] },
      { id: 3, autor: { tipo: "usuario", id: 3 }, texto: "Alguém já assistiu Velvet Static? Estou em dúvida se vale a noite.", filmeId: 13, quando: "ontem", curtidas: [2, 4], comentarios: [] },
      { id: 4, autor: { tipo: "usuario", id: 4 }, texto: "Maratona de Crimson Circuit e Iron Tide neste fim de semana.", filmeId: 3, quando: "ontem", curtidas: [], comentarios: [] },
      { id: 5, autor: { tipo: "usuario", id: 2 }, texto: "Silent Harbor merece mais gente falando dele.", filmeId: 2, quando: "há 2 dias", curtidas: [1], comentarios: [] },
    ],
    clubes: [
      { id: 1, nome: "Sessão Sci-Fi", dono: 1, membros: [1, 2, 3, 4], filmeSemana: 1,
        candidatos: [5, 3, 12], votos: { 2: 5, 3: 5, 4: 3 },
        mensagens: [{ id: 1, autor: 2, texto: "Gravity Wells para a próxima?" }, { id: 2, autor: 3, texto: "Voto nele também." }] },
      { id: 2, nome: "Clássicos de Domingo", dono: 2, membros: [1, 2, 4], filmeSemana: 2,
        candidatos: [4, 11, 7], votos: { 2: 11 },
        mensagens: [{ id: 3, autor: 2, texto: "Silent Harbor é a escolha da semana." }] },
      { id: 3, nome: "Terror e Pipoca", dono: 3, membros: [3, 4], filmeSemana: 8,
        candidatos: [13, 8], votos: {}, mensagens: [] },
      { id: 4, nome: "Cinema Nacional", dono: 4, membros: [3, 4], filmeSemana: 14,
        candidatos: [14, 10], votos: {}, mensagens: [{ id: 4, autor: 4, texto: "Quem topa uma sessão com Last Light Over Rio?" }] },
    ],
    eventos: [],
  };
}
