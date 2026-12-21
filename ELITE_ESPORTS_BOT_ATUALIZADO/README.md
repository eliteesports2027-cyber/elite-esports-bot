# ELITE E-SPORTS Bot

## Instalação
1. Use Node.js 20 ou superior.
2. Instale dependências com `npm install`.
3. Configure as variáveis na Railway (não publique o DISCORD_TOKEN).
4. O comando de inicialização pode ser `npm run deploy && npm start`.

## Variáveis necessárias
- `DISCORD_TOKEN`
- `CLIENT_ID`
- `GUILD_ID`
- `ADMIN_ROLE_ID`
- `CAT_TATICO`, `CAT_MOBILE`, `CAT_EMULADOR`, `CAT_MISTO`, `CAT_MOBILADOR`, `CAT_FULL_SOCO` (IDs das categorias onde as partidas privadas serão criadas)
- `PIX_KEY` e `PIX_BENEFICIARY` são opcionais; podem ser definidos com `/config-pix`.

Os canais das filas agora são escolhidos diretamente em `/criar-fila`. Não configure `QUEUE_*`.

## Comandos
- `/criar-fila canal formato modalidade valor`: publica duas filas independentes no canal escolhido (Gel Normal e Gel Inf).
- `/config-logs`: configura um ou mais canais de log.
- `/painel-ticket canal`
- `/confirmar-pagamento jogador` (dentro do canal privado da partida)
- `/criar-sala id senha` (dentro do canal privado da partida, após confirmar todos os pagamentos)
- `/config-pix chave beneficiario`
- `/enviar-msg canal mensagem`
- `/encerrar-partida` (dentro do canal da partida)

Pagamentos são confirmados manualmente. A criação da sala no Free Fire continua sendo feita fora do Discord; o bot publica o ID e a senha informados pela administração.
