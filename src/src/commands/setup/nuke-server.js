const { SlashCommandBuilder, ChannelType, EmbedBuilder } = require('discord.js');
const { addConsoleLog } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nuke-server')
        .setDescription('حذف جميع الرومات والرتب وإعادة تصفير السيرفر (للأونر فقط)'),

    async execute(interaction) {
        if (interaction.guild.ownerId !== interaction.user.id) {
            return interaction.reply({
                content: '❌ هذا الأمر مخصص فقط لـ **Owner** السيرفر!',
                ephemeral: true
            });
        }

        await interaction.reply({ content: '💣 جاري تصفير السيرفر وحذف جميع الرومات والرتب...', ephemeral: true });
        const guild = interaction.guild;
        addConsoleLog('WARN', `/nuke-server executed in ${guild.name} by ${interaction.user.tag}`);

        // Delete all channels
        for (const [, channel] of guild.channels.cache) {
            await channel.delete().catch(() => {});
        }

        // Delete all deletable roles
        const botHighest = guild.members.me.roles.highest.position;
        for (const [, role] of guild.roles.cache) {
            if (role.id !== guild.id && !role.managed && role.position < botHighest) {
                await role.delete().catch(() => {});
            }
        }

        // Create a fresh #general channel
        const general = await guild.channels.create({
            name: 'general',
            type: ChannelType.GuildText
        }).catch(() => null);

        if (general) {
            await general.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#ef4444')
                        .setTitle('💥 تم تصفير السيرفر!')
                        .setDescription('تم حذف جميع الرومات والرتب بنجاح.\nيمكنك الآن استخدام `/server-setup` لإعادة بناء السيرفر.')
                        .setTimestamp()
                ]
            }).catch(() => {});
        }
    }
};
