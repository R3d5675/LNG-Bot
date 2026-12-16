const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { buildTicketPanel } = require('../../utils/ticketManager');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('إدارة نظام التذاكر')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addSubcommand(sub => sub.setName('panel').setDescription('إرسال لوحة فتح التذاكر في الروم الحالي'))
        .addSubcommand(sub =>
            sub.setName('add').setDescription('إضافة عضو للتذكرة الحالية')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('remove').setDescription('إزالة عضو من التذكرة الحالية')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'panel') {
            await interaction.channel.send(buildTicketPanel(interaction.guild.id));
            return interaction.reply({ content: '✅ تم إرسال لوحة التذاكر.', ephemeral: true });
        }

        const ticket = db.tickets[interaction.channel.id];
        if (!ticket) return interaction.reply({ content: '❌ هذا الأمر يعمل داخل رومات التذاكر فقط.', ephemeral: true });

        const user = interaction.options.getUser('user');
        if (sub === 'add') {
            await interaction.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true });
            return interaction.reply(`✅ تم إضافة ${user} إلى التذكرة.`);
        }
        if (sub === 'remove') {
            await interaction.channel.permissionOverwrites.delete(user.id);
            return interaction.reply(`✅ تم إزالة ${user} من التذكرة.`);
        }
    }
};
