const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getUserData, getGuildConfig, db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('نظام المستويات والـ XP')
        .addSubcommand(sub =>
            sub.setName('rank').setDescription('عرض مستواك أو مستوى عضو')
                .addUserOption(o => o.setName('user').setDescription('العضو'))
        )
        .addSubcommand(sub => sub.setName('leaderboard').setDescription('عرض قائمة المتصدرين في السيرفر')),

    async execute(interaction) {
        const cfg = getGuildConfig(interaction.guild.id);
        if (!cfg.leveling.enabled) return interaction.reply({ content: '❌ نظام المستويات معطل حالياً.', ephemeral: true });

        const sub = interaction.options.getSubcommand();

        if (sub === 'rank') {
            const target = interaction.options.getUser('user') || interaction.user;
            const data = getUserData(interaction.guild.id, target.id);
            const needed = data.level * 100;
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#3b82f6')
                        .setTitle(`📊 مستوى ${target.username}`)
                        .setThumbnail(target.displayAvatarURL())
                        .addFields(
                            { name: 'المستوى (Level)', value: `**${data.level}**`, inline: true },
                            { name: 'الخبرة (XP)', value: `**${data.xp} / ${needed}**`, inline: true }
                        )
                ]
            });
        }

        if (sub === 'leaderboard') {
            const prefix = `${interaction.guild.id}_`;
            const entries = Object.entries(db.users)
                .filter(([k]) => k.startsWith(prefix))
                .map(([k, v]) => ({ userId: k.replace(prefix, ''), ...v }))
                .sort((a, b) => b.level - a.level || b.xp - a.xp)
                .slice(0, 10);

            const desc = entries.length
                ? entries.map((e, i) => `**#${i + 1}** <@${e.userId}> — Level **${e.level}** (${e.xp} XP)`).join('\n')
                : 'لا توجد بيانات بعد.';

            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#f59e0b')
                        .setTitle(`🏆 متصدري ${interaction.guild.name}`)
                        .setDescription(desc)
                ]
            });
        }
    }
};
