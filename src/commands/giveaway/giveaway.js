const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { db, saveDb } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('نظام الجيف أواي والمسابقات')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(sub =>
            sub.setName('start').setDescription('بدء جيف أواي جديد')
                .addStringOption(o => o.setName('prize').setDescription('الجائزة').setRequired(true))
                .addIntegerOption(o => o.setName('minutes').setDescription('المدة بالدقائق').setRequired(true).setMinValue(1))
                .addIntegerOption(o => o.setName('winners').setDescription('عدد الفائزين').setMinValue(1).setMaxValue(10))
        )
        .addSubcommand(sub =>
            sub.setName('end').setDescription('إنهاء جيف أواي فوراً')
                .addStringOption(o => o.setName('message_id').setDescription('ID رسالة الجيف أواي').setRequired(true))
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'start') {
            const prize = interaction.options.getString('prize');
            const minutes = interaction.options.getInteger('minutes');
            const winnersCount = interaction.options.getInteger('winners') || 1;
            const endAt = Date.now() + minutes * 60 * 1000;

            const embed = new EmbedBuilder()
                .setColor('#a855f7')
                .setTitle(`🎉 GIVEAWAY: ${prize}`)
                .setDescription(
                    `اضغط على زر 🎉 بالأسفل للمشاركة!\n\n` +
                    `**عدد الفائزين:** ${winnersCount}\n` +
                    `**ينتهي:** <t:${Math.floor(endAt / 1000)}:R>\n` +
                    `**المشاركون:** 0`
                )
                .setFooter({ text: `Hosted by ${interaction.user.tag}` })
                .setTimestamp(endAt);

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('giveaway_join').setLabel('مشاركة | Join (0)').setEmoji('🎉').setStyle(ButtonStyle.Primary)
            );

            const msg = await interaction.channel.send({ embeds: [embed], components: [row] });
            db.giveaways[msg.id] = {
                messageId: msg.id,
                channelId: interaction.channel.id,
                guildId: interaction.guild.id,
                prize,
                winnersCount,
                endAt,
                participants: [],
                ended: false
            };
            saveDb();

            return interaction.reply({ content: '✅ تم بدء الجيف أواي!', ephemeral: true });
        }

        if (sub === 'end') {
            const msgId = interaction.options.getString('message_id');
            const g = db.giveaways[msgId];
            if (!g || g.ended) return interaction.reply({ content: '❌ لم يتم العثور على جيف أواي نشط بهذا الـ ID.', ephemeral: true });

            g.ended = true;
            saveDb();

            const pool = [...g.participants];
            const winners = [];
            for (let i = 0; i < g.winnersCount && pool.length > 0; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                winners.push(`<@${pool.splice(idx, 1)[0]}>`);
            }

            const resultText = winners.length ? `🎉 مبروك للفائزين: ${winners.join(', ')} بجائزة **${g.prize}**!` : '❌ لم يشارك أحد في الجيف أواي.';
            await interaction.channel.send(resultText);
            return interaction.reply({ content: '✅ تم إنهاء الجيف أواي.', ephemeral: true });
        }
    }
};
