const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    ChannelType,
    EmbedBuilder
} = require('discord.js');
const { updateGuildConfig, addConsoleLog } = require('../../database/db');
const { buildTicketPanel } = require('../../utils/ticketManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('server-setup')
        .setDescription('إنشاء سيرفر Gaming متكامل بكل الرومات والرتب والأنظمة (للأونر والأدمن فقط)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const isOwner = interaction.guild.ownerId === interaction.user.id;
        const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!isOwner && !isAdmin) {
            return interaction.reply({
                content: '❌ هذا الأمر مخصص فقط لـ **Owner** السيرفر أو من لديه صلاحية **Administrator**!',
                ephemeral: true
            });
        }

        await interaction.deferReply();

        const guild = interaction.guild;
        addConsoleLog('INFO', `Starting /server-setup in ${guild.name} by ${interaction.user.tag}`);

        try {
            // 1. Create Roles
            const roleDefs = [
                { name: '👑・Owner', color: '#f59e0b', permissions: [PermissionFlagsBits.Administrator], hoist: true },
                { name: '🛡️・Admin', color: '#ef4444', permissions: [PermissionFlagsBits.Administrator], hoist: true },
                { name: '⚔️・Moderator', color: '#3b82f6', permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageMessages], hoist: true },
                { name: '💎・VIP', color: '#a855f7', permissions: [], hoist: true },
                { name: '🎮・Gamer', color: '#10b981', permissions: [], hoist: true },
                { name: '🤖・Bots', color: '#64748b', permissions: [], hoist: false }
            ];

            const createdRoles = {};
            for (const r of roleDefs) {
                let existing = guild.roles.cache.find(role => role.name === r.name);
                if (!existing) {
                    existing = await guild.roles.create({
                        name: r.name,
                        color: r.color,
                        permissions: r.permissions,
                        hoist: r.hoist
                    });
                }
                createdRoles[r.name] = existing;
            }

            const everyoneRole = guild.roles.everyone;
            const modRole = createdRoles['⚔️・Moderator'];
            const adminRole = createdRoles['🛡️・Admin'];
            const gamerRole = createdRoles['🎮・Gamer'];

            const readOnlyOverwrites = [
                { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] },
                { id: adminRole.id, allow: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageMessages] }
            ];

            const staffOnlyOverwrites = [
                { id: everyoneRole.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: modRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
                { id: adminRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }
            ];

            // 2. Create Categories & Channels (matching english・العربي style)
            // Category 1: INFORMATION
            const infoCat = await guild.channels.create({
                name: '📢・INFORMATION | المعلومات',
                type: ChannelType.GuildCategory
            });

            const welcomeCh = await guild.channels.create({ name: 'welcome・الترحيب', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            const rulesCh = await guild.channels.create({ name: 'rules・القوانين', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'news・الأخبار', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'updates・التحديثات', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'polls・التصويتات', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'boosts・البوستات', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'roles・الرتب', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });

            // Category 2: COMMUNITY
            const commCat = await guild.channels.create({
                name: '💬・COMMUNITY | المجتمع',
                type: ChannelType.GuildCategory
            });

            await guild.channels.create({ name: 'general・الشات-العام', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'gaming-chat・شات-الألعاب', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'memes・الميمز', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'media・الميديا', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'commands・الأوامر', type: ChannelType.GuildText, parent: commCat.id });
            const suggestCh = await guild.channels.create({ name: 'suggestions・الاقتراحات', type: ChannelType.GuildText, parent: commCat.id });

            // Category 3: GAMING
            const gamingCat = await guild.channels.create({
                name: '🎮・GAMING | الألعاب',
                type: ChannelType.GuildCategory
            });

            await guild.channels.create({ name: 'lfg・البحث-عن-تيم', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'minecraft・ماينكرافت', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'valorant・فالورانت', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'gta・قراند', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'clips・اللقطات', type: ChannelType.GuildText, parent: gamingCat.id });

            // Category 4: SUPPORT
            const supportCat = await guild.channels.create({
                name: '🎫・SUPPORT | الدعم الفني',
                type: ChannelType.GuildCategory
            });

            const ticketsCh = await guild.channels.create({ name: 'tickets・التذاكر', type: ChannelType.GuildText, parent: supportCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'reports・البلاغات', type: ChannelType.GuildText, parent: supportCat.id });

            // Category 5: VOICE CHANNELS
            const voiceCat = await guild.channels.create({
                name: '🔊・VOICE CHANNELS | الرومات الصوتية',
                type: ChannelType.GuildCategory
            });

            const joinToCreateCh = await guild.channels.create({ name: '➕・Create Room | إنشاء روم', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎮・Gaming 1', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎮・Gaming 2', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '💬・Chill | سوالف', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎵・Music | أغاني', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '💤・AFK', type: ChannelType.GuildVoice, parent: voiceCat.id });

            // Category 6: STAFF
            const staffCat = await guild.channels.create({
                name: '🛡️・STAFF | الإدارة',
                type: ChannelType.GuildCategory,
                permissionOverwrites: staffOnlyOverwrites
            });

            await guild.channels.create({ name: 'staff-chat・شات-الإدارة', type: ChannelType.GuildText, parent: staffCat.id });
            const modLogsCh = await guild.channels.create({ name: 'mod-logs・سجل-الإدارة', type: ChannelType.GuildText, parent: staffCat.id });
            const ticketLogsCh = await guild.channels.create({ name: 'ticket-logs・سجل-التذاكر', type: ChannelType.GuildText, parent: staffCat.id });

            // 3. Send Rules & Ticket Panel
            const rulesEmbed = new EmbedBuilder()
                .setColor('#10b981')
                .setTitle('📜 قوانين السيرفر | Server Rules')
                .setDescription(
                    '1️⃣ احترام جميع الأعضاء والإدارة وعدم السب أو الإهانة.\n' +
                    '2️⃣ يمنع نشر الروابط أو الإعلانات بدون إذن الإدارة.\n' +
                    '3️⃣ يمنع السبام أو إزعاج الأعضاء في الشات أو الرومات الصوتية.\n' +
                    '4️⃣ التزم بمحتوى كل روم (الميمز في الميمز، الأوامر في الأوامر).\n' +
                    '5️⃣ يمنع انتحال شخصية الإدارة أو الأعضاء.\n\n' +
                    '⚠️ **مخالفة القوانين تعرضك للتحذير أو الميوت أو الباند.**'
                )
                .setFooter({ text: `${guild.name} • Gaming Server` })
                .setTimestamp();

            await rulesCh.send({ embeds: [rulesEmbed] });
            await ticketsCh.send(buildTicketPanel(guild.id));

            // 4. Save configuration to DB
            updateGuildConfig(guild.id, 'welcome', {
                enabled: true,
                channelId: welcomeCh.id,
                autoRoleId: gamerRole.id
            });
            updateGuildConfig(guild.id, 'tickets', {
                enabled: true,
                channelId: ticketsCh.id,
                categoryId: supportCat.id,
                logChannelId: ticketLogsCh.id,
                supportRoleId: modRole.id
            });
            updateGuildConfig(guild.id, 'logs', {
                enabled: true,
                channelId: modLogsCh.id,
                modLogChannelId: modLogsCh.id
            });
            updateGuildConfig(guild.id, 'tempVoice', {
                enabled: true,
                joinChannelId: joinToCreateCh.id,
                categoryId: voiceCat.id
            });
            updateGuildConfig(guild.id, 'suggestions', {
                enabled: true,
                channelId: suggestCh.id
            });

            addConsoleLog('SUCCESS', `Completed /server-setup in ${guild.name}`);

            const doneEmbed = new EmbedBuilder()
                .setColor('#10b981')
                .setTitle('✅ تم إعداد سيرفر Gaming بالكامل!')
                .setDescription(
                    'تم إنشاء جميع الرتب والأقسام والرومات بنمط `english・العربي` وتفعيل الأنظمة تلقائياً:\n\n' +
                    `• **الترحيب:** ${welcomeCh}\n` +
                    `• **القوانين:** ${rulesCh}\n` +
                    `• **التذاكر:** ${ticketsCh}\n` +
                    `• **الرومات المؤقتة:** ${joinToCreateCh}\n` +
                    `• **الاقتراحات:** ${suggestCh}\n` +
                    `• **سجل الإدارة:** ${modLogsCh}\n\n` +
                    '🎛️ يمكنك الآن التحكم في كل شيء من **لوحة التحكم (Dashboard)**!'
                )
                .setTimestamp();

            await interaction.editReply({ embeds: [doneEmbed] });
        } catch (err) {
            console.error(err);
            addConsoleLog('ERROR', `server-setup failed: ${err.message}`);
            await interaction.editReply({ content: `❌ حدث خطأ أثناء الإعداد: ${err.message}` });
        }
    }
};
