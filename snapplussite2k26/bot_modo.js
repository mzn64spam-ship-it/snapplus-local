const { Client, GatewayIntentBits, Partials, EmbedBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || '.';
const DB_FILE = path.join(DATA_DIR, 'db.json');

const GUILD_ID = process.env.GUILD_ID;
const OWNER_ID = process.env.OWNER_ID;
const ROLE_BUYER_ID = process.env.ROLE_BUYER_ID;
const PUBLIC_URL = (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');
const CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;

const EMOJI_NO = '<a:non:1582453265532981378>';

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { sites: {}, invites: {} }; }
}
function saveDB(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}
let DB = loadDB();

function getSiteByUser(userId) { return Object.values(DB.sites).find(s => s.userId === userId); }
function getSiteByChannel(channelId) { return Object.values(DB.sites).find(s => s.channelId === channelId); }
function slugExists(slug) { return !!DB.sites[slug]; }
function closeSite(slug) { if (DB.sites[slug]) { DB.sites[slug].closed = 1; saveDB(DB); } }
function restoreSite(slug) { if (DB.sites[slug]) { DB.sites[slug].closed = 0; saveDB(DB); } }

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel]
});

const PENDING_CLOSE = new Map();

client.once('ready', () => {
  console.log('Bot modo prêt:', client.user.tag);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild || message.guild.id !== GUILD_ID) return;
  if (!message.content.startsWith('+')) return;
  const args = message.content.slice(1).trim().split(/\s+/);
  const cmd = args.shift().toLowerCase();
  const isOwner = message.author.id === OWNER_ID;

  if (cmd === 'free') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const emb = new EmbedBuilder()
      .setColor(0xFFE600)
      .setImage(process.env.FREE_IMAGE_URL || '');
    await message.channel.send({ embeds: [emb] });
  }

  if (cmd === 'close') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const chId = message.channel.id;
    if (PENDING_CLOSE.has(chId)) return message.reply('Suppression déjà en cours.');
    const msg = await message.channel.send('🗑️ **Suppression du ticket dans 5s...** (tape `+unclose` pour annuler)');
    const task = (async () => {
      try {
        for (let i = 4; i >= 1; i--) {
          await new Promise(r => setTimeout(r, 1000));
          await msg.edit(`🗑️ **Suppression du ticket dans ${i}s...**`).catch(()=>{});
        }
        await message.channel.delete();
      } catch {}
      PENDING_CLOSE.delete(chId);
    })();
    PENDING_CLOSE.set(chId, task);
  }

  if (cmd === 'unclose') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    if (!PENDING_CLOSE.has(message.channel.id)) return message.reply('Aucune suppression en cours.');
    PENDING_CLOSE.delete(message.channel.id);
    await message.reply('✅ Suppression annulée.');
  }

  if (cmd === 'closesite') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const site = getSiteByChannel(message.channel.id) || getSiteByUser(message.author.id);
    if (!site) return message.reply(`${EMOJI_NO} Aucun site trouvé.`);
    closeSite(site.slug);
    await message.reply(`✅ Site \`/u/${site.slug}\` désactivé.`);
  }

  if (cmd === 'unclosesite') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const site = getSiteByChannel(message.channel.id);
    if (!site) return message.reply(`${EMOJI_NO} Aucun site trouvé dans ce salon.`);
    restoreSite(site.slug);
    await message.reply(`✅ Site réactivé : ${PUBLIC_URL}/u/${site.slug}`);
  }

  if (cmd === 'help') {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const emb = new EmbedBuilder()
      .setTitle('📖 Commandes disponibles')
      .setColor(0xFFE600)
      .setDescription([
        '`+free` — Poste le panneau gratuit',
        '`+close` — Supprime le ticket (5s)',
        '`+unclose` — Annule la suppression',
        '`+closesite` — Désactive le site du salon',
        '`+unclosesite` — Réactive le site du salon'
      ].join('\n'));
    await message.channel.send({ embeds: [emb] });
  }
});

// Bouton "Générer mon site" via interaction
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  if (interaction.customId !== 'gen_site_btn') return;

  if (interaction.guildId !== GUILD_ID) {
    return interaction.reply({ content: `${EMOJI_NO} Serveur non autorisé.`, ephemeral: true });
  }

  const member = interaction.member;
  if (!member.roles.cache.has(ROLE_BUYER_ID)) {
    return interaction.reply({ content: `${EMOJI_NO} Tu dois avoir le rôle Buyer pour générer ton site.`, ephemeral: true });
  }

  const existing = getSiteByUser(interaction.user.id);
  if (existing) {
    return interaction.reply({ content: `${EMOJI_NO} Tu as déjà un site : ${PUBLIC_URL}/u/${existing.slug}`, ephemeral: true });
  }

  let base = interaction.user.username.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user';
  let slug = base;
  let i = 1;
  while (slugExists(slug)) slug = base + (i++);

  const channel = await interaction.guild.channels.create({
    name: `🌐-${slug}`,
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
    ]
  });

  DB.sites[slug] = { slug, userId: interaction.user.id, channelId: channel.id, closed: 0 };
  saveDB(DB);

  const url = `${PUBLIC_URL}/u/${slug}`;
  const emb = new EmbedBuilder()
    .setTitle('✅ Ton site personnel est prêt !')
    .setColor(0x4ADE80)
    .setDescription(`Ton lien : **${url}**\n\nLes numéros arriveront dans ce salon.`);
  await channel.send({ embeds: [emb] });

  return interaction.reply({ content: `✅ Salon créé : ${channel}\n${url}`, ephemeral: true });
});

client.login(process.env.DISCORD_BOT_TOKEN);

module.exports = { client, DB, saveDB, getSiteByChannel };
