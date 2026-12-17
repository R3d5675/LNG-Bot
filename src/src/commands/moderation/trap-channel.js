const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } = require('discord.js');
const { updateGuildConfig, addConsoleLog } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trap-channel')
        .setDescription('تحديد روم فخ للهكرز: أي شخص يبعت فيها رسالة أو صورة ياخد تايم أوت 3 أيام تلقائياً')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addChannelOption(o =>
            o.setName('channel')
                .setDescription('اختر الروم')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true)
        ),

    async execute(interaction) {
        const channel = interaction.options.getChannel('channel');

        updateGuildConfig(interaction.guild.id, 'automod', {
            trapChannelId: channel.id
        });

        const warnEmbed = new EmbedBuilder()
            .setColor('#ef4444')
            .setTitle('⛔ تحذير أمني | ممنوع الكتابة هنا!')
            .setDescription(
                '⚠️ **هذه الروم مخصصة للحماية من الحسابات المخترقة والسبام.**\n\n' +
                '🚫 **ممنوع تماماً** إرسال أي رسالة، صورة، رابط، أو ملف هنا.\n' +
                '⏱️ أي شخص يرسل أي شيء هنا سيحصل على **Timeout لمدة 3 أيام** تلقائياً وسيتم حذف رسالته فوراً!'
            )
            .setFooter({ text: 'Anti-Hack Security System' })
            .setTimestamp();

        await channel.send({ embeds: [warnEmbed] });
        addConsoleLog('INFO', `Trap channel set to #${channel.name} in ${interaction.guild.name}`);

        return interaction.reply({
            content: `✅ تم تفعيل روم الحماية (الفخ) في ${channel} بنجاح! أي عضو يبعت فيها هياخد تايم أوت 3 أيام تلقائياً.`,
            ephemeral: true
        });
    }
};
