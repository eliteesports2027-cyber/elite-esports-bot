const {
  Client, GatewayIntentBits, PermissionFlagsBits, ChannelType,
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle
} = require("discord.js");
const config = require("./config");
const { state, save } = require("./store");
const { isAdmin } = require("./permissions");
if (!config.token) throw new Error("Configure DISCORD_TOKEN nas variáveis da Railway");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const COLOR = 0x16CFE0;
const brl = n => "R$ " + Number(n).toFixed(2).replace(".", ",");
const maxPlayers = format => Number(format[0]) * 2;
const modeKey = { "Tático": "TATICO", "Mobile": "MOBILE", "Emulador": "EMULADOR", "Misto": "MISTO", "Mobilador": "MOBILADOR", "Full Soco": "FULL_SOCO" };
const logo = config.logoUrl;
function branded(title, description) {
  const e = new EmbedBuilder().setColor(COLOR).setTitle(title).setDescription(description);
  if (logo) e.setThumbnail(logo);
  return e;
}
function queueDescription(panel) {
  const lines = [
    `**Formato:** ${panel.format}  •  **Modalidade:** ${panel.mode}`,
    `**Valor por jogador:** ${brl(panel.value)}`,
    "",
    `**GEL NORMAL — ${panel.normal.players.length}/${panel.max}**`,
    panel.normal.players.map((id, n) => `${n + 1}. <@${id}>`).join("\n") || "Fila vazia.",
    "",
    `**GEL INF — ${panel.inf.players.length}/${panel.max}**`,
    panel.inf.players.map((id, n) => `${n + 1}. <@${id}>`).join("\n") || "Fila vazia.",
    "",
    "Escolha o tipo de gel para entrar. Use **Sair** para deixar a fila em que está."
  ];
  return lines.join("\n");
}
function queueButtons(panel) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`qjoin:normal:${panel.id}`).setLabel("Gel Normal").setStyle(ButtonStyle.Primary).setDisabled(panel.normal.status !== "open"),
    new ButtonBuilder().setCustomId(`qjoin:inf:${panel.id}`).setLabel("Gel Inf").setStyle(ButtonStyle.Primary).setDisabled(panel.inf.status !== "open"),
    new ButtonBuilder().setCustomId(`qleave:${panel.id}`).setLabel("Sair").setStyle(ButtonStyle.Secondary)
  );
}
function matchEmbed(m) {
  const paymentLines = m.players.map(id => `${m.paid.includes(id) ? "✅" : "⌛"} <@${id}>`).join("\n");
  return branded("ELITE E-SPORTS | PARTIDA", `**Formato:** ${m.format}\n**Modalidade:** ${m.mode}\n**Valor por jogador:** ${brl(m.value)}\n**Gel:** ${m.gel}\n\n**Jogadores:**\n${m.players.map(x => `<@${x}>`).join("\n")}\n\n**Pagamentos:**\n${paymentLines}\n\n**Pix:** \`${state.pixKey || "Aguardando configuração"}\`\n**Beneficiário:** ${state.pixBeneficiary || "ELITE E-SPORTS"}`);
}
async function logTo(guild, key, title, description) {
  const id = state.logChannels?.[key];
  if (!id) return;
  try {
    const channel = await guild.channels.fetch(id);
    if (channel?.isTextBased()) await channel.send({ embeds: [branded(title, description)] });
  } catch (e) { console.error(`Falha ao enviar log ${key}:`, e.message); }
}
async function createMatch(guild, q) {
  const modeConfig = config.modes[q.mode];
  if (!modeConfig?.category) throw new Error(`Configure a categoria CAT_${modeKey[q.mode]} nas variáveis da Railway.`);
  const category = await guild.channels.fetch(modeConfig.category).catch(() => null);
  if (!category || category.type !== ChannelType.GuildCategory) throw new Error(`A categoria da modalidade ${q.mode} não foi encontrada.`);
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] },
    ...q.players.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }))
  ];
  if (config.adminRoleId) overwrites.push({ id: config.adminRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
  const ch = await guild.channels.create({
    name: `partida-${modeKey[q.mode].toLowerCase()}-${q.format}-${q.gel === "Gel Inf" ? "inf" : "normal"}-${q.id.slice(-4)}`,
    type: ChannelType.GuildText, parent: category.id, permissionOverwrites: overwrites
  });
  const match = { ...q, channelId: ch.id, paid: [], status: "aguardando_pagamento" };
  state.matches[ch.id] = match;
  save();
  await ch.send({ content: q.players.map(id => `<@${id}>`).join(" "), embeds: [matchEmbed(match)] });
  await ch.send("Façam o pagamento e aguardem a confirmação da administração. Depois que todos forem confirmados, um administrador publica os dados da sala com `/criar-sala`.");
  await logTo(guild, "fila", "PARTIDA CRIADA", `Canal: ${ch}\nFormato: ${q.format}\nModalidade: ${q.mode}\nGel: ${q.gel}\nJogadores: ${q.players.map(id => `<@${id}>`).join(", ")}`);
  return ch;
}
client.once("ready", () => console.log(`ELITE E-SPORTS online: ${client.user.tag}`));
client.on("interactionCreate", async i => {
  try {
    if (i.isChatInputCommand()) {
      const cmd = i.commandName;
      if (!isAdmin(i)) return i.reply({ content: "Você não tem permissão para isso.", ephemeral: true });
      if (cmd === "criar-fila") {
        const channel = i.options.getChannel("canal", true);
        const format = i.options.getString("formato", true);
        const mode = i.options.getString("modalidade", true);
        const value = i.options.getNumber("valor", true);
        if (!channel.isTextBased() || channel.type !== ChannelType.GuildText) return i.reply({ content: "Escolha um canal de texto deste servidor.", ephemeral: true });
        if (!config.modes[mode]?.category) return i.reply({ content: `Configure a categoria CAT_${modeKey[mode]} nas variáveis da Railway.`, ephemeral: true });
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        const panel = {
          id, format, mode, value, max: maxPlayers(format), channelId: channel.id,
          normal: { id: `${id}n`, gel: "Gel Normal", players: [], status: "open" },
          inf: { id: `${id}i`, gel: "Gel Inf", players: [], status: "open" },
          status: "open"
        };
        state.panels[id] = panel;
        save();
        const embed = branded("ELITE E-SPORTS | FILAS", queueDescription(panel));
        const msg = await channel.send({ embeds: [embed], components: [queueButtons(panel)] });
        panel.messageId = msg.id;
        save();
        await logTo(i.guild, "fila", "FILA PUBLICADA", `Painel: ${msg.url}\nFormato: ${format}\nModalidade: ${mode}\nValor: ${brl(value)}\nCanal: ${channel}`);
        return i.reply({ content: `Painel de filas publicado em ${channel}.`, ephemeral: true });
      }
      if (cmd === "config-logs") {
        const fields = ["analista", "tickets", "analises", "telagem", "fila"];
        const updated = [];
        for (const field of fields) {
          const ch = i.options.getChannel(field);
          if (ch) { state.logChannels[field] = ch.id; updated.push(`${field}: ${ch}`); }
        }
        if (!updated.length) return i.reply({ content: "Selecione pelo menos um canal de log para configurar.", ephemeral: true });
        save();
        return i.reply({ content: `Canais de logs atualizados:\n${updated.join("\n")}`, ephemeral: true });
      }
      if (cmd === "confirmar-pagamento") {
        const m = state.matches[i.channelId];
        const user = i.options.getUser("jogador", true);
        if (!m) return i.reply({ content: "Use dentro do canal privado da partida.", ephemeral: true });
        if (!m.players.includes(user.id)) return i.reply({ content: "Esse jogador não participa desta partida.", ephemeral: true });
        if (!m.paid.includes(user.id)) m.paid.push(user.id);
        save();
        await i.channel.send({ embeds: [matchEmbed(m)] });
        await logTo(i.guild, "analista", "PAGAMENTO CONFIRMADO", `Administrador: ${i.user}\nJogador: ${user}\nPartida: ${i.channel}`);
        return i.reply({ content: `Pagamento de ${user} confirmado manualmente.`, ephemeral: true });
      }
      if (cmd === "criar-sala") {
        const m = state.matches[i.channelId];
        if (!m) return i.reply({ content: "Use dentro do canal privado da partida.", ephemeral: true });
        if (m.paid.length !== m.players.length) return i.reply({ content: "Ainda faltam pagamentos para confirmar.", ephemeral: true });
        const room = i.options.getString("id", true);
        const pass = i.options.getString("senha", true);
        m.room = { id: room, password: pass };
        m.status = "sala_publicada";
        save();
        await i.channel.send({ embeds: [branded("SALA LIBERADA | ELITE E-SPORTS", `**ID:** \`${room}\`\n**Senha:** \`${pass}\`\n\nEntrem na sala e aguardem as instruções.`)] });
        return i.reply({ content: "ID e senha publicados.", ephemeral: true });
      }
      if (cmd === "config-pix") {
        state.pixKey = i.options.getString("chave", true);
        state.pixBeneficiary = i.options.getString("beneficiario", true);
        save();
        return i.reply({ content: "Pix atualizado.", ephemeral: true });
      }
      if (cmd === "enviar-msg") {
        const ch = i.options.getChannel("canal", true);
        await ch.send(i.options.getString("mensagem", true));
        return i.reply({ content: "Mensagem enviada.", ephemeral: true });
      }
      if (cmd === "painel-ticket") {
        const ch = i.options.getChannel("canal", true);
        const panelEmbed = branded("🎟️ Atendimento ELITE E-SPORTS", "Antes de abrir um ticket, veja se sua dúvida já foi respondida no FAQ. Isso agiliza o atendimento.");
        const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:open").setLabel("Abrir Ticket").setStyle(ButtonStyle.Success));
        await ch.send({ embeds: [panelEmbed], components: [row] });
        return i.reply({ content: `Painel de tickets publicado em ${ch}.`, ephemeral: true });
      }
      if (cmd === "encerrar-partida") {
        if (!state.matches[i.channelId]) return i.reply({ content: "Este canal não é uma partida registrada.", ephemeral: true });
        state.matches[i.channelId].status = "encerrada";
        save();
        await i.reply({ content: "Partida encerrada. O canal será renomeado.", ephemeral: true });
        await i.channel.setName("encerrada-" + i.channel.name.slice(0, 80)).catch(() => {});
        await logTo(i.guild, "fila", "PARTIDA ENCERRADA", `Partida: ${i.channel}\nEncerrada por: ${i.user}`);
      }
    }

    if (i.isButton() && i.customId === "ticket:open") {
      const safe = i.user.username.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 18) || "usuario";
      const existing = i.guild.channels.cache.find(c => c.name.startsWith(`ticket-${safe}-${i.user.id.slice(-4)}`));
      if (existing) return i.reply({ content: `Você já possui um ticket aberto: ${existing}`, ephemeral: true });
      const choices = branded("🎟️ Bem-vindo ao Atendimento!", `Olá, ${i.user}! Escolha a opção do seu problema:\n\n1 · Pagamento / Reembolso\n2 · Hacks / Tela\n3 · Dúvidas gerais\n4 · Vagas\n5 · Eventos\n6 · HUD / Sensibilidade`);
      const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("ticketcat:Pagamento-Reembolso").setLabel("1 · Pagamento / Reembolso").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("ticketcat:Hacks-Tela").setLabel("2 · Hacks / Tela").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("ticketcat:Duvidas-gerais").setLabel("3 · Dúvidas gerais").setStyle(ButtonStyle.Secondary));
      const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("ticketcat:Vagas").setLabel("4 · Vagas").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("ticketcat:Eventos").setLabel("5 · Eventos").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("ticketcat:HUD-Sensibilidade").setLabel("6 · HUD / Sensibilidade").setStyle(ButtonStyle.Secondary));
      return i.reply({ embeds: [choices], components: [row1, row2], ephemeral: true });
    }
    if (i.isButton() && i.customId.startsWith("ticketcat:")) {
      const topic = i.customId.slice("ticketcat:".length);
      const safe = i.user.username.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 18) || "usuario";
      const name = `ticket-${safe}-${i.user.id.slice(-4)}`;
      const existing = i.guild.channels.cache.find(c => c.name === name);
      if (existing) return i.reply({ content: `Você já possui um ticket aberto: ${existing}`, ephemeral: true });
      const overwrites = [
        { id: i.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] }
      ];
      if (config.adminRoleId) overwrites.push({ id: config.adminRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
      const t = await i.guild.channels.create({ name, type: ChannelType.GuildText, permissionOverwrites: overwrites });
      const welcome = branded("🎟️ Atendimento iniciado", `Olá, ${i.user}. Sua solicitação foi registrada na categoria **${topic.replaceAll("-", " / ")}**.\nProtocolo: \`${t.id.slice(-6)}\`\nA equipe responderá assim que possível.`);
      const controls = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`ticketclaim:${i.user.id}`).setLabel("🎧 Assumir Ticket").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`ticketresolve:${i.user.id}`).setLabel("✔ Resolvido").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`ticketpanel:${i.user.id}`).setLabel("▦ Painel").setStyle(ButtonStyle.Secondary));
      await t.send({ content: `${i.user} ${config.adminRoleId ? `<@&${config.adminRoleId}>` : ""}`, embeds: [welcome], components: [controls] });
      await logTo(i.guild, "tickets", "TICKET CRIADO", `Canal: ${t}\nUsuário: ${i.user}\nAssunto: ${topic.replaceAll("-", " / ")}`);
      return i.reply({ content: `Seu ticket foi criado: ${t}`, ephemeral: true });
    }
    if (i.isButton() && i.customId.startsWith("ticketclaim:")) {
      if (!isAdmin(i)) return i.reply({ content: "Somente a equipe pode assumir este ticket.", ephemeral: true });
      await logTo(i.guild, "analista", "TICKET ASSUMIDO", `Responsável: ${i.user}\nCanal: ${i.channel}`);
      return i.reply({ content: `🎧 Ticket assumido por ${i.user}.` });
    }
    if (i.isButton() && i.customId.startsWith("ticketresolve:")) {
      if (!isAdmin(i)) return i.reply({ content: "Somente a equipe pode resolver este ticket.", ephemeral: true });
      await i.reply({ content: "Ticket marcado como resolvido. O canal será fechado em alguns segundos." });
      await i.channel.setName("resolvido-" + i.channel.name.slice(0, 80)).catch(() => {});
      await logTo(i.guild, "tickets", "TICKET RESOLVIDO", `Responsável: ${i.user}\nCanal: ${i.channel}`);
      return;
    }
    if (i.isButton() && i.customId.startsWith("ticketpanel:")) {
      if (!isAdmin(i)) return i.reply({ content: "Somente a equipe pode acessar o painel.", ephemeral: true });
      return i.reply({ content: "Painel de administração do ticket: use **Assumir Ticket** para registrar o atendimento ou **Resolvido** para encerrar.", ephemeral: true });
    }

    if (i.isButton() && (i.customId.startsWith("qjoin:") || i.customId.startsWith("qleave:"))) {
      const parts = i.customId.split(":");
      const panelId = parts.at(-1);
      const panel = state.panels[panelId];
      if (!panel || panel.status !== "open") return i.reply({ content: "Este painel de filas não está disponível.", ephemeral: true });
      if (i.customId.startsWith("qjoin:")) {
        const type = parts[1];
        const queue = type === "normal" ? panel.normal : panel.inf;
        if (!queue || queue.status !== "open") return i.reply({ content: "Essa fila já está completa.", ephemeral: true });
        if (panel.normal.players.includes(i.user.id) || panel.inf.players.includes(i.user.id)) return i.reply({ content: "Você já está em uma das filas deste painel. Saia primeiro para trocar de gel.", ephemeral: true });
        if (queue.players.length >= panel.max) return i.reply({ content: "Fila completa.", ephemeral: true });
        queue.players.push(i.user.id);
        if (queue.players.length === panel.max) queue.status = "full";
        save();
        await i.update({ embeds: [branded("ELITE E-SPORTS | FILAS", queueDescription(panel))], components: [queueButtons(panel)] });
        await logTo(i.guild, "fila", "JOGADOR ENTROU NA FILA", `Jogador: ${i.user}\nFormato: ${panel.format}\nModalidade: ${panel.mode}\nGel: ${queue.gel}`);
        if (queue.status === "full") {
          const matchChannel = await createMatch(i.guild, { id: queue.id, format: panel.format, mode: panel.mode, value: panel.value, gel: queue.gel, max: panel.max, players: [...queue.players] });
          await i.followUp({ content: `Fila ${queue.gel} completa! Partida criada: ${matchChannel}`, ephemeral: true });
        } else {
          await i.followUp({ content: `Você entrou na fila ${queue.gel}.`, ephemeral: true });
        }
        return;
      }
      if (i.customId.startsWith("qleave:")) {
        const queue = [panel.normal, panel.inf].find(q => q.players.includes(i.user.id));
        if (!queue) return i.reply({ content: "Você não está em nenhuma fila deste painel.", ephemeral: true });
        if (queue.status !== "open") return i.reply({ content: "Essa fila já foi fechada porque completou.", ephemeral: true });
        queue.players = queue.players.filter(id => id !== i.user.id);
        save();
        await i.update({ embeds: [branded("ELITE E-SPORTS | FILAS", queueDescription(panel))], components: [queueButtons(panel)] });
        await logTo(i.guild, "fila", "JOGADOR SAIU DA FILA", `Jogador: ${i.user}\nFormato: ${panel.format}\nModalidade: ${panel.mode}\nGel: ${queue.gel}`);
        return;
      }
    }
  } catch (e) {
    console.error(e);
    const message = e.message?.includes("CAT_") ? e.message : "Ocorreu um erro. Confira as permissões do bot e os IDs das categorias na Railway.";
    if (i.isRepliable() && !i.replied && !i.deferred) await i.reply({ content: message, ephemeral: true }).catch(() => {});
    else if (i.isRepliable()) await i.followUp({ content: message, ephemeral: true }).catch(() => {});
  }
});
client.login(config.token);
