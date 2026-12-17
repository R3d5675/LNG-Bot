const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { addWarning, getWarnings, getGuildConfig, addConsoleLog } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mod')
        .setDescription('أوامر الإدارة والحماية الكاملة')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addSubcommand(sub =>
            sub.setName('ban').setDescription('حظر عضو من السيرفر')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
                .addStringOption(o => o.setName('reason').setDescription('السبب'))
        )
        .addSubcommand(sub =>
            sub.setName('kick').setDescription('طرد عضو من السيرفر')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
                .addStringOption(o => o.setName('reason').setDescription('السبب'))
        )
        .addSubcommand(sub =>
            sub.setName('timeout').setDescription('إسكات عضو مؤقتاً')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
                .addIntegerOption(o => o.setName('minutes').setDescription('المدة بالدقائق').setRequired(true))
                .addStringOption(o => o.setName('reason').setDescription('السبب'))
        )
        .addSubcommand(sub =>
            sub.setName('warn').setDescription('إعطاء تحذير لعضو')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
                .addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('warnings').setDescription('عرض تحذيرات عضو')
                .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('clear').setDescription('مسح رسائل من الشات')
                .addIntegerOption(o => o.setName('amount').setDescription('العدد (1-100)').setRequired(true).setMinValue(1).setMaxValue(100))
        )
        .addSubcommand(sub => sub.setName('lock').setDescription('قفل الروم الحالي'))
        .addSubcommand(sub => sub.setName('unlock').setDescription('فتح الروم الحالي'))
        .addSubcommand(sub =>
            sub.setName('slowmode').setDescription('تفعيل الوضع البطيء في الروم')
                .addIntegerOption(o => o.setName('seconds').setDescription('الثواني (0 للإلغاء)').setRequired(true).setMinValue(0).setMaxValue(21600))
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const cfg = getGuildConfig(interaction.guild.id);

        const sendModLog = async (title, desc) => {
            if (!cfg.logs.modLogChannelId) return;
            const ch = interaction.guild.channels.cache.get(cfg.logs.modLogChannelId);
            if (ch) {
                await ch.send({
                    embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle(title).setDescription(desc).setTimestamp()]
                }).catch(() => {});
            }
        };

        if (sub === 'ban') {
            const user = interaction.options.getUser('user');
            const reason = interaction.options.getString('reason') || 'بدون سبب';
            const member = await interaction.guild.members.fetch(user.id).catch(() => null);
            if (!member || !member.bannable) return interaction.reply({ content: '❌ لا يمكنني حظر هذا العضو.', ephemeral: true });
            await member.ban({ reason });
            addConsoleLog('INFO', `${interaction.user.tag} banned ${user.tag}`);
            await sendModLog('🔨 Ban', `**العضو:** ${user.tag}\n**بواسطة:** ${interaction.user}\n**السبب:** ${reason}`);
            return interaction.reply(`🔨 تم حظر **${user.tag}** | السبب: ${reason}`);
        }

        if (sub === 'kick') {
            const user = interaction.options.getUser('user');
            const reason = interaction.options.getString('reason') || 'بدون سبب';
            const member = await interaction.guild.members.fetch(user.id).catch(() => null);
            if (!member || !member.kickable) return interaction.reply({ content: '❌ لا يمكنني طرد هذا العضو.', ephemeral: true });
            await member.kick(reason);
            await sendModLog('👢 Kick', `**العضو:** ${user.tag}\n**بواسطة:** ${interaction.user}\n**السبب:** ${reason}`);
            return interaction.reply(`👢 تم طرد **${user.tag}** | السبب: ${reason}`);
        }

        if (sub === 'timeout') {
            const user = interaction.options.getUser('user');
            const minutes = interaction.options.getInteger('minutes');
            const reason = interaction.options.getString('reason') || 'بدون سبب';
            const member = await interaction.guild.members.fetch(user.id).catch(() => null);
            if (!member || !member.moderatable) return interaction.reply({ content: '❌ لا يمكنني إسكات هذا العضو.', ephemeral: true });
            await member.timeout(minutes * 60 * 1000, reason);
            await sendModLog('🔇 Timeout', `**العضو:** ${user.tag}\n**المدة:** ${minutes} دقيقة\n**بواسطة:** ${interaction.user}`);
            return interaction.reply(`🔇 تم إسكات **${user.tag}** لمدة **${minutes}** دقيقة.`);
        }

        if (sub === 'warn') {
            const user = interaction.options.getUser('user');
            const reason = interaction.options.getString('reason');
            const warns = addWarning(interaction.guild.id, user.id, interaction.user.id, reason);
            await sendModLog('⚠️ Warn', `**العضو:** ${user.tag}\n**بواسطة:** ${interaction.user}\n**السبب:** ${reason}`);
            return interaction.reply(`⚠️ تم تحذير **${user.tag}** (إجمالي التحذيرات: ${warns.length}) | السبب: ${reason}`);
        }

        if (sub === 'warnings') {
            const user = interaction.options.getUser('user');
            const warns = getWarnings(interaction.guild.id, user.id);
            if (!warns.length) return interaction.reply(`✅ **${user.tag}** ليس لديه أي تحذيرات.`);
            const list = warns.map((w, i) => `**${i + 1}.** ${w.reason} — <@${w.moderatorId}>`).join('\n');
            return interaction.reply({
                embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle(`⚠️ تحذيرات ${user.tag}`).setDescription(list)]
            });
        }

        if (sub === 'clear') {
            const amount = interaction.options.getInteger('amount');
            const deleted = await interaction.channel.bulkDelete(amount, true);
            return interaction.reply({ content: `🧹 تم مسح **${deleted.size}** رسالة.`, ephemeral: true });
        }

        if (sub === 'lock') {
            await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false });
            return interaction.reply('🔒 تم قفل الروم.');
        }

        if (sub === 'unlock') {
            await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: true });
            return interaction.reply('🔓 تم فتح الروم.');
        }

        if (sub === 'slowmode') {
            const seconds = interaction.options.getInteger('seconds');
            await interaction.channel.setRateLimitPerUser(seconds);
            return interaction.reply(`⏱️ تم ضبط الوضع البطيء على **${seconds}** ثانية.`);
        }
    }
};
