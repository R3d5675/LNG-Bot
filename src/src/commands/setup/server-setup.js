const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    ChannelType,
    EmbedBuilder
} = require('discord.js');
const { updateGuildConfig, addConsoleLog } = require('../../database/db');
const { buildTicketPanel } = require('../../utils/ticketManager');
const { buildVoiceControlPanel } = require('../../utils/voiceControl');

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
            // 1. Create 50 Roles (created from lowest to highest so hierarchy is exact)
            const roleDefs = [
                // 50 -> 45: Bots, Default Gamer & Colors
                { name: '🤖・𝐁𝐨𝐭𝐬', color: '#64748b', permissions: [], hoist: false },
                { name: '🎮・𝐆𝐚𝐦𝐞𝐫', color: '#10b981', permissions: [], hoist: true },
                { name: '🟣・𝐏𝐮𝐫𝐩𝐥𝐞', color: '#a855f7', permissions: [], hoist: false },
                { name: '🟢・𝐆𝐫𝐞𝐞𝐧', color: '#22c55e', permissions: [], hoist: false },
                { name: '🔵・𝐁𝐥𝐮𝐞', color: '#3b82f6', permissions: [], hoist: false },
                { name: '🔴・𝐑𝐞𝐝', color: '#ef4444', permissions: [], hoist: false },

                // 44 -> 37: Platforms & Pings
                { name: '🤝・𝐏𝐚𝐫𝐭𝐧𝐞𝐫', color: '#14b8a6', permissions: [], hoist: false },
                { name: '🎬・𝐒𝐭𝐫𝐞𝐚𝐦 𝐏𝐢𝐧𝐠', color: '#8b5cf6', permissions: [], hoist: false },
                { name: '📊・𝐏𝐨𝐥𝐥𝐬 𝐏𝐢𝐧𝐠', color: '#06b6d4', permissions: [], hoist: false },
                { name: '🎁・𝐆𝐢𝐯𝐞𝐚𝐰𝐚𝐲 𝐏𝐢𝐧𝐠', color: '#ec4899', permissions: [], hoist: false },
                { name: '🔔・𝐍𝐞𝐰𝐬 𝐏𝐢𝐧𝐠', color: '#f59e0b', permissions: [], hoist: false },
                { name: '❎・𝐗𝐛𝐨𝐱', color: '#107c10', permissions: [], hoist: false },
                { name: '🎮・𝐏𝐥𝐚𝐲𝐒𝐭𝐚𝐭𝐢𝐨𝐧', color: '#003791', permissions: [], hoist: false },
                { name: '🖥️・𝐏𝐂 𝐆𝐚𝐦𝐞𝐫', color: '#38bdf8', permissions: [], hoist: false },

                // 36 -> 27: Games
                { name: '📱・𝐌𝐨𝐛𝐢𝐥𝐞 𝐆𝐚𝐦𝐞𝐫', color: '#0ea5e9', permissions: [], hoist: false },
                { name: '🧱・𝐑𝐨𝐛𝐥𝐨𝐱', color: '#e11d48', permissions: [], hoist: false },
                { name: '🎮・𝐂𝐚𝐥𝐥 𝐨𝐟 𝐃𝐮𝐭𝐲', color: '#78716c', permissions: [], hoist: false },
                { name: '🚀・𝐑𝐨𝐜𝐤𝐞𝐭 𝐋𝐞𝐚𝐠𝐮𝐞', color: '#2563eb', permissions: [], hoist: false },
                { name: '🪂・𝐏𝐔𝐁𝐆', color: '#eab308', permissions: [], hoist: false },
                { name: '⚽・𝐅𝐈𝐅𝐀 / 𝐅𝐂', color: '#16a34a', permissions: [], hoist: false },
                { name: '🔫・𝐅𝐨𝐫𝐭𝐧𝐢𝐭𝐞', color: '#7c3aed', permissions: [], hoist: false },
                { name: '🚗・𝐆𝐓𝐀 𝐕', color: '#15803d', permissions: [], hoist: false },
                { name: '🎯・𝐕𝐚𝐥𝐨𝐫𝐚𝐧𝐭', color: '#ff4655', permissions: [], hoist: false },
                { name: '⛏️・𝐌𝐢𝐧𝐞𝐜𝐫𝐚𝐟𝐭', color: '#22c55e', permissions: [], hoist: false },

                // 26 -> 17: Level / Activity Ranks
                { name: '🆕・𝐍𝐞𝐰𝐜𝐨𝐦𝐞𝐫', color: '#94a3b8', permissions: [], hoist: false },
                { name: '🌱・𝐀𝐜𝐭𝐢𝐯𝐞 | 𝐋𝐯𝐥 𝟓', color: '#84cc16', permissions: [], hoist: false },
                { name: '🥉・𝐁𝐫𝐨𝐧𝐳𝐞 | 𝐋𝐯𝐥 𝟏𝟎', color: '#b45309', permissions: [], hoist: false },
                { name: '🥈・𝐒𝐢𝐥𝐯𝐞𝐫 | 𝐋𝐯𝐥 𝟐𝟎', color: '#cbd5e1', permissions: [], hoist: false },
                { name: '🥇・𝐆𝐨𝐥𝐝 | 𝐋𝐯𝐥 𝟑𝟎', color: '#facc15', permissions: [], hoist: false },
                { name: '💠・𝐃𝐢𝐚𝐦𝐨𝐧𝐝 | 𝐋𝐯𝐥 𝟒𝟎', color: '#38bdf8', permissions: [], hoist: false },
                { name: '🏅・𝐄𝐥𝐢𝐭𝐞 | 𝐋𝐯𝐥 𝟓𝟎', color: '#a855f7', permissions: [], hoist: false },
                { name: '⚔️・𝐌𝐚𝐬𝐭𝐞𝐫 | 𝐋𝐯𝐥 𝟔𝟎', color: '#ec4899', permissions: [], hoist: false },
                { name: '🐉・𝐌𝐲𝐭𝐡𝐢𝐜 | 𝐋𝐯𝐥 𝟖𝟎', color: '#f97316', permissions: [], hoist: false },
                { name: '🔥・𝐋𝐞𝐠𝐞𝐧𝐝 | 𝐋𝐯𝐥 𝟏𝟎𝟎', color: '#ef4444', permissions: [], hoist: true },

                // 16 -> 12: VIP & Boosters
                { name: '🏆・𝐒𝐩𝐨𝐧𝐬𝐨𝐫', color: '#eab308', permissions: [PermissionFlagsBits.ChangeNickname, PermissionFlagsBits.AttachFiles], hoist: true },
                { name: '🚀・𝐒𝐞𝐫𝐯𝐞𝐫 𝐁𝐨𝐨𝐬𝐭𝐞𝐫', color: '#f472b6', permissions: [PermissionFlagsBits.ChangeNickname, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.UseExternalEmojis], hoist: true },
                { name: '✨・𝐕𝐈𝐏', color: '#c084fc', permissions: [PermissionFlagsBits.ChangeNickname, PermissionFlagsBits.AttachFiles], hoist: true },
                { name: '🌟・𝐕𝐈𝐏+', color: '#a855f7', permissions: [PermissionFlagsBits.ChangeNickname, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks], hoist: true },
                { name: '💎・𝐒𝐮𝐩𝐞𝐫 𝐕𝐈𝐏', color: '#06b6d4', permissions: [PermissionFlagsBits.ChangeNickname, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.UseExternalEmojis], hoist: true },

                // 11 -> 6: Staff & Support
                { name: '🎨・𝐃𝐞𝐬𝐢𝐠𝐧𝐞𝐫', color: '#ec4899', permissions: [PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks], hoist: true },
                { name: '📢・𝐌𝐞𝐝𝐢𝐚 𝐓𝐞𝐚𝐦', color: '#f97316', permissions: [PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.MentionEveryone], hoist: true },
                { name: '🎉・𝐄𝐯𝐞𝐧𝐭 𝐇𝐨𝐬𝐭', color: '#eab308', permissions: [PermissionFlagsBits.ManageEvents, PermissionFlagsBits.ManageMessages], hoist: true },
                { name: '🎫・𝐒𝐮𝐩𝐩𝐨𝐫𝐭 𝐓𝐞𝐚𝐦', color: '#10b981', permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog], hoist: true },
                { name: '🛠️・𝐓𝐫𝐢𝐚𝐥 𝐌𝐨𝐝', color: '#60a5fa', permissions: [PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageMessages], hoist: true },
                { name: '⚔️・𝐌𝐨𝐝𝐞𝐫𝐚𝐭𝐨𝐫', color: '#3b82f6', permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageMessages], hoist: true },

                // 5 -> 1: Top Management
                { name: '🔰・𝐒𝐞𝐧𝐢𝐨𝐫 𝐌𝐨𝐝', color: '#2563eb', permissions: [PermissionFlagsBits.ManageGuild, PermissionFlagsBits.BanMembers, PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageChannels], hoist: true },
                { name: '🛡️・𝐀𝐝𝐦𝐢𝐧', color: '#ef4444', permissions: [PermissionFlagsBits.Administrator], hoist: true },
                { name: '⚡・𝐇𝐞𝐚𝐝 𝐀𝐝𝐦𝐢𝐧', color: '#dc2626', permissions: [PermissionFlagsBits.Administrator], hoist: true },
                { name: '⚜️・𝐂𝐨-𝐎𝐰𝐧𝐞𝐫', color: '#f59e0b', permissions: [PermissionFlagsBits.Administrator], hoist: true },
                { name: '👑・𝐎𝐰𝐧𝐞𝐫', color: '#fbbf24', permissions: [PermissionFlagsBits.Administrator], hoist: true }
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
            const modRole = createdRoles['⚔️・𝐌𝐨𝐝𝐞𝐫𝐚𝐭𝐨𝐫'];
            const adminRole = createdRoles['🛡️・𝐀𝐝𝐦𝐢𝐧'];
            const gamerRole = createdRoles['🎮・𝐆𝐚𝐦𝐞𝐫'];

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
            await guild.channels.create({ name: 'giveaways・الجيف-أواي', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'events・الفعاليات', type: ChannelType.GuildText, parent: infoCat.id, permissionOverwrites: readOnlyOverwrites });

            // Category 2: COMMUNITY
            const commCat = await guild.channels.create({
                name: '💬・COMMUNITY | المجتمع',
                type: ChannelType.GuildCategory
            });

            await guild.channels.create({ name: 'general・الشات-العام', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'gaming-chat・شات-الألعاب', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'memes・الميمز', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'media・الميديا', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'clips・اللقطات', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'quotes・اقتباسات', type: ChannelType.GuildText, parent: commCat.id });
            await guild.channels.create({ name: 'commands・الأوامر', type: ChannelType.GuildText, parent: commCat.id });
            const suggestCh = await guild.channels.create({ name: 'suggestions・الاقتراحات', type: ChannelType.GuildText, parent: commCat.id });

            // Category 3: GAMING
            const gamingCat = await guild.channels.create({
                name: '🎮・GAMING | الألعاب',
                type: ChannelType.GuildCategory
            });

            await guild.channels.create({ name: 'minecraft・ماينكرافت', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'valorant・فالورانت', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'gta・قراند', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'fortnite・فورتنايت', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'pubg・ببجي', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'fifa・فيفا', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'roblox・روبلوكس', type: ChannelType.GuildText, parent: gamingCat.id });
            await guild.channels.create({ name: 'cod・كود', type: ChannelType.GuildText, parent: gamingCat.id });

            // Category 4: SUPPORT
            const supportCat = await guild.channels.create({
                name: '🎫・SUPPORT | الدعم الفني',
                type: ChannelType.GuildCategory
            });

            const ticketsCh = await guild.channels.create({ name: 'tickets・التذاكر', type: ChannelType.GuildText, parent: supportCat.id, permissionOverwrites: readOnlyOverwrites });
            await guild.channels.create({ name: 'reports・البلاغات', type: ChannelType.GuildText, parent: supportCat.id });
            await guild.channels.create({ name: 'questions・الاستفسارات', type: ChannelType.GuildText, parent: supportCat.id });

            // Category 5: VOICE CHANNELS
            const voiceCat = await guild.channels.create({
                name: '🔊・VOICE CHANNELS | الرومات الصوتية',
                type: ChannelType.GuildCategory
            });

            const voiceControlCh = await guild.channels.create({ name: 'voice-control・تحكم-في-الفويس', type: ChannelType.GuildText, parent: voiceCat.id, permissionOverwrites: readOnlyOverwrites });
            const joinToCreateCh = await guild.channels.create({ name: '➕・Create Room | إنشاء روم', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎮・Gaming 1', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎮・Gaming 2', type: ChannelType.GuildVoice, parent: voiceCat.id });
            await guild.channels.create({ name: '🎮・Gaming 3', type: ChannelType.GuildVoice, parent: voiceCat.id });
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
            await guild.channels.create({ name: 'staff-commands・أوامر-الإدارة', type: ChannelType.GuildText, parent: staffCat.id });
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
            await voiceControlCh.send(buildVoiceControlPanel());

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
