const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionFlagsBits
} = require('discord.js');
const { getGuildConfig, saveDb, db, addConsoleLog } = require('../database/db');

function buildTicketPanel(guildId) {
    const cfg = getGuildConfig(guildId);
    const embed = new EmbedBuilder()
        .setColor('#10b981')
        .setTitle(cfg.tickets.panelTitle || '🎫 نظام التذاكر | Support Tickets')
        .setDescription(
            (cfg.tickets.panelDescription || 'اضغط على الزر بالأسفل لفتح تذكرة جديدة.') +
            '\n\n**اختر نوع التذكرة:**\n🛠️ دعم فني | Support\n🚨 بلاغ | Report\n🤝 شراكة / إدارة | Partnership'
        )
        .setFooter({ text: 'Gaming Server System • Ticket Panel' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_create_support')
            .setLabel('دعم فني | Support')
            .setEmoji('🛠️')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('ticket_create_report')
            .setLabel('بلاغ | Report')
            .setEmoji('🚨')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('ticket_create_partner')
            .setLabel('إدارة / شراكة | Staff')
            .setEmoji('🤝')
            .setStyle(ButtonStyle.Primary)
    );

    return { embeds: [embed], components: [row] };
}

async function handleTicketCreate(interaction, type) {
    const cfg = getGuildConfig(interaction.guild.id);
    if (!cfg.tickets.enabled) {
        return interaction.reply({ content: '❌ نظام التذاكر معطل حالياً.', ephemeral: true });
    }

    // Check if user already has an open ticket
    const existing = Object.values(db.tickets).find(
        t => t.guildId === interaction.guild.id && t.userId === interaction.user.id && t.status === 'open'
    );
    if (existing) {
        return interaction.reply({
            content: `❌ لديك تذكرة مفتوحة بالفعل: <#${existing.channelId}>`,
            ephemeral: true
        });
    }

    await interaction.deferReply({ ephemeral: true });

    cfg.tickets.counter = (cfg.tickets.counter || 0) + 1;
    const ticketNum = String(cfg.tickets.counter).padStart(4, '0');
    const channelName = `ticket-${ticketNum}`;

    const permissionOverwrites = [
        {
            id: interaction.guild.id,
            deny: [PermissionFlagsBits.ViewChannel]
        },
        {
            id: interaction.user.id,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.AttachFiles
            ]
        }
    ];

    if (cfg.tickets.supportRoleId) {
        permissionOverwrites.push({
            id: cfg.tickets.supportRoleId,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.ManageChannels
            ]
        });
    }

    const ticketChannel = await interaction.guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: cfg.tickets.categoryId || null,
        permissionOverwrites
    });

    db.tickets[ticketChannel.id] = {
        id: ticketNum,
        guildId: interaction.guild.id,
        channelId: ticketChannel.id,
        userId: interaction.user.id,
        type,
        status: 'open',
        claimedBy: null,
        createdAt: Date.now()
    };
    saveDb();

    const typeLabels = {
        support: '🛠️ دعم فني | Support',
        report: '🚨 بلاغ | Report',
        partner: '🤝 إدارة / شراكة | Staff'
    };

    const embed = new EmbedBuilder()
        .setColor('#10b981')
        .setTitle(`🎫 تذكرة رقم #${ticketNum}`)
        .setDescription(
            `أهلاً بك ${interaction.user}!\n` +
            `**نوع التذكرة:** ${typeLabels[type] || type}\n\n` +
            `يرجى شرح مشكلتك أو طلبك بالتفصيل وسيتواصل معك فريق الإدارة قريباً.`
        )
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_claim')
            .setLabel('استلام التذكرة | Claim')
            .setEmoji('✋')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('ticket_close')
            .setLabel('إغلاق التذكرة | Close')
            .setEmoji('🔒')
            .setStyle(ButtonStyle.Danger)
    );

    const mention = cfg.tickets.supportRoleId ? `<@&${cfg.tickets.supportRoleId}> | ${interaction.user}` : `${interaction.user}`;
    await ticketChannel.send({ content: mention, embeds: [embed], components: [row] });

    addConsoleLog('INFO', `Ticket #${ticketNum} opened by ${interaction.user.tag} in ${interaction.guild.name}`);
    await interaction.editReply({ content: `✅ تم إنشاء تذكرتك بنجاح: ${ticketChannel}` });
}

async function handleTicketClaim(interaction) {
    const ticket = db.tickets[interaction.channel.id];
    if (!ticket) return interaction.reply({ content: '❌ هذه ليست قناة تذكرة.', ephemeral: true });

    if (ticket.claimedBy) {
        return interaction.reply({ content: `⚠️ تم استلام هذه التذكرة بالفعل بواسطة <@${ticket.claimedBy}>.`, ephemeral: true });
    }

    ticket.claimedBy = interaction.user.id;
    saveDb();

    const embed = new EmbedBuilder()
        .setColor('#3b82f6')
        .setDescription(`✋ تم استلام التذكرة بواسطة ${interaction.user}`);

    await interaction.reply({ embeds: [embed] });
}

async function handleTicketClose(interaction) {
    const ticket = db.tickets[interaction.channel.id];
    if (!ticket) return interaction.reply({ content: '❌ هذه ليست قناة تذكرة.', ephemeral: true });

    ticket.status = 'closed';
    saveDb();

    await interaction.reply('🔒 جاري إغلاق التذكرة وحذف الروم خلال 5 ثوانٍ...');

    const cfg = getGuildConfig(interaction.guild.id);
    if (cfg.tickets.logChannelId) {
        const logCh = interaction.guild.channels.cache.get(cfg.tickets.logChannelId);
        if (logCh) {
            const logEmbed = new EmbedBuilder()
                .setColor('#ef4444')
                .setTitle(`🎫 إغلاق تذكرة #${ticket.id}`)
                .addFields(
                    { name: 'صاحب التذكرة', value: `<@${ticket.userId}>`, inline: true },
                    { name: 'أغلقت بواسطة', value: `${interaction.user}`, inline: true },
                    { name: 'النوع', value: ticket.type, inline: true }
                )
                .setTimestamp();
            await logCh.send({ embeds: [logEmbed] }).catch(() => {});
        }
    }

    addConsoleLog('INFO', `Ticket #${ticket.id} closed by ${interaction.user.tag}`);
    setTimeout(() => {
        interaction.channel.delete().catch(() => {});
    }, 5000);
}

module.exports = {
    buildTicketPanel,
    handleTicketCreate,
    handleTicketClaim,
    handleTicketClose
};
