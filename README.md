# Protótipo navegável em HTML

Protótipo das telas do aplicativo do Sistema de Recomendação de Filmes (Entrega 10).
Não tem servidor nem dependências: são arquivos estáticos (HTML, CSS e JavaScript).

## Como abrir

- Abra `index.html` no navegador, ou
- rode `python3 -m http.server 8765` nesta pasta e acesse `http://127.0.0.1:8765/`.

Conta de exemplo: `ana@exemplo.com`, senha `123456`. Uma conta nova começa sem histórico.
O painel ao lado da moldura do celular simula condições do sistema (sem conexão, sessão
expirada, serviço de visão indisponível, filme removido e outras) para mostrar os cenários
alternativos e de exceção. No celular, o painel abre pelo botão Painel.

## Arquivos

- `js/dados.js`: dados de exemplo (filmes, atores, usuários, clubes, publicações).
- `js/regras.js`: regras do sistema simuladas no navegador (uma função por caso de uso).
- `js/ui.js`, `js/telas.js`, `js/acoes.js`, `js/iniciar.js`: interface, telas e ações.
- `js/teste.js`: teste de interface, executado com `index.html?teste=1`.
- `teste/regras.test.js`: teste das regras, executado com `node teste/regras.test.js`.

## Atalhos de endereço (para conferir telas)

`?u=ana` entra com a conta de exemplo, `?u=novo` entra com uma conta nova e
`?ir=ficha:1` ou `?ir=scan,previa:f1,enviar` abre telas em sequência.
`?sim=offline` liga uma condição simulada.

## Publicação

Qualquer hospedagem de arquivos estáticos serve (Netlify, Cloudflare Pages, Vercel,
GitHub Pages em repositório público).
