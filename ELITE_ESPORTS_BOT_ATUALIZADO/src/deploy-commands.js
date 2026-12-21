require("dotenv").config();
const { REST, Routes, SlashCommandBuilder, ChannelType } = require("discord.js");
const modes = ["Tático", "Mobile", "Emulador", "Misto", "Mobilador", "Full Soco"];
const textChannel = o => o.addChannelTypes(ChannelType.GuildText);
const commands = [
  new SlashCommandBuilder().setName("criar-fila").setDescription("Cria duas filas ELITE E-SPORTS no canal escolhido")
    .addChannelOption(o => textChannel(o.setName("canal").setDescription("Canal onde o painel será publicado").setRequired(true)))
    .addStringOption(o => o.setName("formato").setDescription("Formato").setRequired(true)
      .addChoices(...["1x1", "2x2", "3x3", "4x4"].map(x => ({ name: x, value: x }))))
    .addStringOption(o => o.setName("modalidade").setDescription("Modalidade").setRequired(true)
      .addChoices(...modes.map(x => ({ name: x, value: x }))))
    .addNumberOption(o => o.setName("valor").setDescription("Valor por jogador em reais").setRequired(true).setMinValue(0.01)),
  new SlashCommandBuilder().setName("config-logs").setDescription("Configura os canais de logs da ELITE E-SPORTS")
    .addChannelOption(o => textChannel(o.setName("analista").setDescription("Canal de logs da equipe/analistas")))
    .addChannelOption(o => textChannel(o.setName("tickets").setDescription("Canal de tickets criados")))
    .addChannelOption(o => textChannel(o.setName("analises").setDescription("Canal de logs de análises")))
    .addChannelOption(o => textChannel(o.setName("telagem").setDescription("Canal de logs de telagem")))
    .addChannelOption(o => textChannel(o.setName("fila").setDescription("Canal de logs das filas e partidas"))),
  new SlashCommandBuilder().setName("confirmar-pagamento").setDescription("Confirma pagamento de jogador")
    .addUserOption(o => o.setName("jogador").setDescription("Jogador").setRequired(true)),
  new SlashCommandBuilder().setName("criar-sala").setDescription("Publica ID e senha da sala no canal da partida")
    .addStringOption(o => o.setName("id").setDescription("ID da sala no Free Fire").setRequired(true))
    .addStringOption(o => o.setName("senha").setDescription("Senha da sala").setRequired(true)),
  new SlashCommandBuilder().setName("config-pix").setDescription("Configura o Pix")
    .addStringOption(o => o.setName("chave").setDescription("Chave Pix").setRequired(true))
    .addStringOption(o => o.setName("beneficiario").setDescription("Beneficiário").setRequired(true)),
  new SlashCommandBuilder().setName("enviar-msg").setDescription("Envia mensagem pelo bot")
    .addChannelOption(o => textChannel(o.setName("canal").setDescription("Canal de destino").setRequired(true)))
    .addStringOption(o => o.setName("mensagem").setDescription("Mensagem").setRequired(true)),
  new SlashCommandBuilder().setName("painel-ticket").setDescription("Publica o painel de atendimento por tickets")
    .addChannelOption(o => textChannel(o.setName("canal").setDescription("Canal onde o painel será publicado").setRequired(true))),
  new SlashCommandBuilder().setName("encerrar-partida").setDescription("Encerra a partida atual")
].map(x => x.toJSON());
(async () => {
  for (const key of ["DISCORD_TOKEN", "CLIENT_ID", "GUILD_ID"]) if (!process.env[key]) throw new Error("Preencha " + key + " nas variáveis da Railway");
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
  console.log("Comandos registrados.");
})().catch(e => { console.error(e); process.exit(1); });
