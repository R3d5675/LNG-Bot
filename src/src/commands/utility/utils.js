const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('utils')
        .setDescription('أوامر عامة ومعلومات السيرفر')
        .addSubcommand(sub => sub.setName('ping').setDescription('قياس سرعة استجابة البوت'))
        .addSubcommand(sub => sub.setName('serverinfo').setDescription('معلومات السيرفر'))
        .addSubcommand(sub =>
            sub.setName('userinfo').setDescription('معلومات عضو')
                .addUserOption(o => o.setName('user').setDescription('العضو'))
        )
        .addSubcommand(sub =>
            sub.setName('avatar').setDescription('عرض صورة عضو')
                .addUserOption(o => o.setName('user').setDescription('العضو'))
        )
        .addSubcommand(sub =>
            sub.setName('poll').setDescription('إنشاء تصويت سريع')
                .addStringOption(o => o.setName('question').setDescription('السؤال').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('suggest').setDescription('إرسال اقتراح للسيرفر')
                .addStringOption(o => o.setName('idea').setDescription('الاقتراح').setRequired(true))
        )
        .addSubcommand(sub => sub.setName('help').setDescription('عرض قائمة أوامر البوت')),

    async execute(interaction, client) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'ping') {
            return interaction.reply(`🏓 Pong! سرعة الاستجابة: **${client.ws.ping}ms**`);
        }

        if (sub === 'serverinfo') {
            const g = interaction.guild;
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#10b981')
                        .setTitle(`📊 معلومات سيرفر ${g.name}`)
                        .setThumbnail(g.iconURL())
                        .addFields(
                            { name: 'الأعضاء', value: `${g.memberCount}`, inline: true },
                            { name: 'الرومات', value: `${g.channels.cache.size}`, inline: true },
                            { name: 'الرتب', value: `${g.roles.cache.size}`, inline: true },
                            { name: 'الأونر', value: `<@${g.ownerId}>`, inline: true }
                        )
                        .setTimestamp()
                ]
            });
        }

        if (sub === 'userinfo') {
            const target = interaction.options.getUser('user') || interaction.user;
            const member = await interaction.guild.members.fetch(target.id).catch(() => null);
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#3b82f6')
                        .setTitle(`👤 ${target.tag}`)
                        .setThumbnail(target.displayAvatarURL())
                        .addFields(
                            { name: 'ID', value: target.id, inline: true },
                            { name: 'تاريخ الحساب', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:R>`, inline: true },
                            { name: 'تاريخ الانضمام', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'غير معروف', inline: true }
                        )
                ]
            });
        }

        if (sub === 'avatar') {
            const target = interaction.options.getUser('user') || interaction.user;
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#10b981')
                        .setTitle(`🖼️ صورة ${target.username}`)
                        .setImage(target.displayAvatarURL({ size: 1024 }))
                ]
            });
        }

        if (sub === 'poll') {
            const q = interaction.options.getString('question');
            const msg = await interaction.channel.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#3b82f6')
                        .setTitle('📊 تصويت | Poll')
                        .setDescription(q)
                        .setFooter({ text: `بواسطة ${interaction.user.tag}` })
                ]
            });
            await msg.react('👍');
            await msg.react('👎');
            return interaction.reply({ content: '✅ تم نشر التصويت.', ephemeral: true });
        }

        if (sub === 'suggest') {
            const idea = interaction.options.getString('idea');
            const cfg = getGuildConfig(interaction.guild.id);
            const ch = cfg.suggestions.channelId ? interaction.guild.channels.cache.get(cfg.suggestions.channelId) : interaction.channel;
            const msg = await ch.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#10b981')
                        .setTitle('💡 اقتراح جديد | Suggestion')
                        .setDescription(idea)
                        .setFooter({ text: `مقترح من ${interaction.user.tag}` })
                        .setTimestamp()
                ]
            });
            await msg.react('✅');
            await msg.react('❌');
            return interaction.reply({ content: `✅ تم إرسال اقتراحك في ${ch}`, ephemeral: true });
        }

        if (sub === 'help') {
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#10b981')
                        .setTitle('🤖 قائمة أوامر البوت | Gaming Server System')
                        .addFields(
                            { name: '🛠️ الإعداد', value: '`/server-setup` (للأونر والأدمن فقط)' },
                            { name: '🛡️ الإدارة', value: '`/mod ban`, `/mod kick`, `/mod timeout`, `/mod warn`, `/mod warnings`, `/mod clear`, `/mod lock`, `/mod unlock`, `/mod slowmode`' },
                            { name: '🎫 التذاكر', value: '`/ticket panel`, `/ticket add`, `/ticket remove`' },
                            { name: '🪙 الاقتصاد', value: '`/eco balance`, `/eco daily`, `/eco work`, `/eco pay`' },
                            { name: '📊 المستويات', value: '`/level rank`, `/level leaderboard`' },
                            { name: '🎉 الجيف أواي', value: '`/giveaway start`, `/giveaway end`' },
                            { name: '📌 عامة', value: '`/utils ping`, `/utils serverinfo`, `/utils userinfo`, `/utils avatar`, `/utils poll`, `/utils suggest`' }
                        )
                ]
            });
        }
    }
};
