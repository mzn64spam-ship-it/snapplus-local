const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} = require("discord.js");
const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.DATA_DIR || ".";
const DB_FILE = path.join(DATA_DIR, "db.json");

const GUILD_ID = process.env.GUILD_ID;
const OWNER_ID = process.env.OWNER_ID;
const ROLE_BUYER_ID = process.env.ROLE_BUYER_ID;
const PUBLIC_URL = (process.env.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, "");

const EMOJI_NO = "<a:non:1582453265532981378>";

const PREMIUM_IMAGE_1 =
  "https://media.discordapp.net/attachments/1582235041281347697/1582843736587509860/F6F57962-0092-4584-8CB5-BE4C90C0AB5F.png?ex=6b24399a&is=6b22e81a&hm=7521e97af4e94f1f604d27e5d823896a350f7a20cc3ff4ee1cc099e6590e86cd&format=webp&quality=lossless&width=1280&height=724";

const PREMIUM_IMAGE_2 =
  "https://media.discordapp.net/attachments/1582235041281347697/1582843737032097873/3274DFE5-49FC-480C-9391-EA56A371A27D.png?ex=6b24399a&is=6b22e81a&hm=a25714c0201969a31f396f21f7a386221f9b97bd7d45247063e2ac68cd2e1e65&format=webp&quality=lossless&width=1280&height=722";

const SESSIONS = new Map();

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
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

async function fetchImageBuffer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Image fetch failed: " + r.status);
  return Buffer.from(await r.arrayBuffer());
}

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

client.once("ready", () => {
  console.log("Bot modo prêt:", client.user.tag);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.guild || message.guild.id !== GUILD_ID) return;
  if (!message.content.startsWith("+")) return;

  const args = message.content.slice(1).trim().split(/\s+/);
  const cmd = args.shift().toLowerCase();
  const isOwner = message.author.id === OWNER_ID;

  if (cmd === "free") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);

    const emb = new EmbedBuilder()
      .setColor(0xFFE600)
      .setDescription(
        "## <:RainyMM_Premiumpass:1582137841876602971> ・ VERSION PREMIUM :\n" +
        "### <a:website:1582128117311344670> 〃 Génère ton site Premium\n" +
        "*La version Premium promet une expérience améliorée, un design exclusif, une personnalisation complète et des fonctionnalités avancées.*\n" +
        "### <a:rocket_forge:1582128120893546607> 〃 Conditions d’accès\n" +
        "- *L’accès à la version premium est fixé à 10€.*\n" +
        "### <a:question_mark91:1582128112974434546> 〃 Fonctionnement\n" +
        "*Une fois le paiement effectué, clique sur Générer mon site. Un salon privé sera automatiquement créé pour accéder à ton site.*"
      )
      .setFooter({ text: "Voici un exemple d’un site premium ci-dessus ⬆️" });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("gen_site_btn")
        .setLabel("🌐 Générer mon site")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("more_examples_btn")
        .setLabel("📸 Plus d'exemples")
        .setStyle(ButtonStyle.Secondary)
    );

    await message.channel.send({ embeds: [emb], components: [row] });
    return;
  }

  if (cmd === "close") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const chId = message.channel.id;
    if (PENDING_CLOSE.has(chId)) return message.reply("Suppression déjà en cours.");
    const msg = await message.channel.send("🗑️ **Suppression du ticket dans 5s...** (tape `+unclose` pour annuler)");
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
    return;
  }

  if (cmd === "unclose") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    if (!PENDING_CLOSE.has(message.channel.id)) return message.reply(`${EMOJI_NO} Aucune suppression en cours.`);
    PENDING_CLOSE.delete(message.channel.id);
    await message.reply("✅ Suppression annulée.");
    return;
  }

  if (cmd === "closesite") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const site = getSiteByChannel(message.channel.id) || getSiteByUser(message.author.id);
    if (!site) return message.reply(`${EMOJI_NO} Aucun site trouvé.`);
    closeSite(site.slug);
    await message.reply(`✅ Site \`/u/${site.slug}\` désactivé.`);
    return;
  }

  if (cmd === "unclosesite") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const site = getSiteByChannel(message.channel.id);
    if (!site) return message.reply(`${EMOJI_NO} Aucun site trouvé dans ce salon.`);
    restoreSite(site.slug);
    await message.reply(`✅ Site réactivé : ${PUBLIC_URL}/u/${site.slug}`);
    return;
  }

  if (cmd === "help") {
    if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
    const emb = new EmbedBuilder()
      .setTitle("📖 Commandes disponibles")
      .setColor(0xFFE600)
      .setDescription([
        "`+free` — Poste le panneau premium",
        "`+close` — Supprime le ticket (5s)",
        "`+unclose` — Annule la suppression",
        "`+closesite` — Désactive le site du salon",
        "`+unclosesite` — Réactive le site du salon"
      ].join("\n"));
    await message.channel.send({ embeds: [emb] });
    return;
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  // Bouton Plus d'exemples
  if (interaction.customId === "more_examples_btn") {
    await interaction.deferReply();
    try {
      const [buf1, buf2] = await Promise.all([
        fetchImageBuffer(PREMIUM_IMAGE_1),
        fetchImageBuffer(PREMIUM_IMAGE_2)
      ]);
      const f1 = new AttachmentBuilder(buf1, { name: "exemple1.png" });
      const f2 = new AttachmentBuilder(buf2, { name: "exemple2.png" });
      await interaction.channel.send({ files: [f1, f2] });
    } catch (e) {
      console.error("Erreur envoi images:", e);
    }
    await interaction.deleteReply().catch(()=>{});
    return;
  }

  // Bouton Générer mon site
  if (interaction.customId === "gen_site_btn") {
    if (interaction.guildId !== GUILD_ID)
      return interaction.reply({ content: `${EMOJI_NO} Serveur non autorisé.`, ephemeral: true });

    if (!interaction.member.roles.cache.has(ROLE_BUYER_ID))
      return interaction.reply({ content: `${EMOJI_NO} Tu dois avoir le rôle Buyer pour générer ton site.`, ephemeral: true });

    const existing = getSiteByUser(interaction.user.id);
    if (existing)
      return interaction.reply({ content: `${EMOJI_NO} Tu as déjà un site : ${PUBLIC_URL}/u/${existing.slug}`, ephemeral: true });

    let base = interaction.user.username.toLowerCase().replace(/[^a-z0-9_]/g, "") || "user";
    let slug = base, i = 1;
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
      .setTitle("✅ Ton site personnel est prêt !")
      .setColor(0x4ADE80)
      .setDescription(`Ton lien : **${url}**\n\nLes numéros arriveront dans ce salon.`);
    await channel.send({ embeds: [emb] });

    return interaction.reply({ content: `✅ Salon créé : ${channel}\n${url}`, ephemeral: true });
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);

module.exports = {
  client,
  DB,
  saveDB,
  getSiteByChannel,
  SESSIONS
};
