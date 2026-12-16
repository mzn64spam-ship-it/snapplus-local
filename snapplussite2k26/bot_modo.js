if (cmd === 'free') {
  if (!isOwner) return message.reply(`${EMOJI_NO} Owner uniquement.`);
  const emb = new EmbedBuilder()
    .setColor(0xFFE600)
    .setDescription(
      "## <:blue_butterfly1:1582236036841345104> ・ VERSION GRATUITE\n\n" +
      "### <a:website:1582128117311344670> 〃 Génère ton site gratuitement\n" +
      "*Crée ton propre site web en 1 clic et profite pleinement de ton site depuis ton salon privé.*\n" +
      "### <a:rocket_forge:1582128120893546607> 〃 Conditions d’accès\n" +
      "- *Avoir le rôle Buyer.*\n" +
      "### <a:question_mark91:1582128112974434546> 〃 Fonctionnement\n" +
      "*Clique sur Générer mon site. Un salon privé sera automatiquement créé pour accéder à ton site.*"
    )
    .setImage(process.env.FREE_IMAGE_URL || "");
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("gen_site_btn")
      .setLabel("🌐 Générer mon site")
      .setStyle(ButtonStyle.Primary)
  );
  await message.channel.send({ embeds: [emb], components: [row] });
}
