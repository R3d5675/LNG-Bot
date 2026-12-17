const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getUserData, updateUserData, getGuildConfig } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('eco')
        .setDescription('نظام الاقتصاد والعملات')
        .addSubcommand(sub =>
            sub.setName('balance').setDescription('عرض رصيدك أو رصيد عضو')
                .addUserOption(o => o.setName('user').setDescription('العضو'))
        )
        .addSubcommand(sub => sub.setName('daily').setDescription('استلام المكافأة اليومية'))
        .addSubcommand(sub => sub.setName('work').setDescription('العمل لكسب عملات'))
        .addSubcommand(sub =>
            sub.setName('pay').setDescription('تحويل عملات لعضو آخر')
                .addUserOption(o => o.setName('user').setDescription('المستلم').setRequired(true))
                .addIntegerOption(o => o.setName('amount').setDescription('المبلغ').setRequired(true).setMinValue(1))
        ),

    async execute(interaction) {
        const cfg = getGuildConfig(interaction.guild.id);
        if (!cfg.economy.enabled) return interaction.reply({ content: '❌ نظام الاقتصاد معطل حالياً.', ephemeral: true });

        const sub = interaction.options.getSubcommand();
        const emoji = cfg.economy.currencyEmoji || '🪙';
        const name = cfg.economy.currencyName || 'Coins';

        if (sub === 'balance') {
            const target = interaction.options.getUser('user') || interaction.user;
            const data = getUserData(interaction.guild.id, target.id);
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#10b981')
                        .setTitle(`${emoji} رصيد ${target.username}`)
                        .setDescription(`الرصيد الحالي: **${data.coins.toLocaleString()} ${name}**`)
                ]
            });
        }

        if (sub === 'daily') {
            const data = getUserData(interaction.guild.id, interaction.user.id);
            const now = Date.now();
            const cooldown = 24 * 60 * 60 * 1000;
            if (now - data.lastDaily < cooldown) {
                const rem = Math.ceil((cooldown - (now - data.lastDaily)) / (60 * 60 * 1000));
                return interaction.reply({ content: `⏳ يمكنك استلام المكافأة اليومية بعد **${rem}** ساعة.`, ephemeral: true });
            }
            const amount = cfg.economy.dailyAmount || 250;
            updateUserData(interaction.guild.id, interaction.user.id, { coins: data.coins + amount, lastDaily: now });
            return interaction.reply(`${emoji} تم استلام مكافأتك اليومية: **+${amount} ${name}**!`);
        }

        if (sub === 'work') {
            const data = getUserData(interaction.guild.id, interaction.user.id);
            const now = Date.now();
            const cooldown = 30 * 60 * 1000;
            if (now - data.lastWork < cooldown) {
                const rem = Math.ceil((cooldown - (now - data.lastWork)) / 60000);
                return interaction.reply({ content: `⏳ يمكنك العمل مرة أخرى بعد **${rem}** دقيقة.`, ephemeral: true });
            }
            const earned = Math.floor(Math.random() * 120) + 50;
            updateUserData(interaction.guild.id, interaction.user.id, { coins: data.coins + earned, lastWork: now });
            return interaction.reply(`💼 عملت بجد وحصلت على **+${earned} ${name}** ${emoji}`);
        }

        if (sub === 'pay') {
            const target = interaction.options.getUser('user');
            const amount = interaction.options.getInteger('amount');
            if (target.id === interaction.user.id) return interaction.reply({ content: '❌ لا يمكنك التحويل لنفسك.', ephemeral: true });

            const senderData = getUserData(interaction.guild.id, interaction.user.id);
            if (senderData.coins < amount) return interaction.reply({ content: '❌ رصيدك غير كافٍ.', ephemeral: true });

            const receiverData = getUserData(interaction.guild.id, target.id);
            updateUserData(interaction.guild.id, interaction.user.id, { coins: senderData.coins - amount });
            updateUserData(interaction.guild.id, target.id, { coins: receiverData.coins + amount });
            return interaction.reply(`💸 تم تحويل **${amount} ${name}** ${emoji} إلى ${target}.`);
        }
    }
};
