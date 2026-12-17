const { Events, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { getGuildConfig, getUserData, updateUserData, addConsoleLog } = require('../database/db');

const xpCooldowns = new Map();

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {
        if (!message.guild || message.author.bot) return;
        const cfg = getGuildConfig(message.guild.id);

        // Anti-Hack Trap Channel (3 days timeout)
        if (cfg.automod?.trapChannelId && message.channel.id === cfg.automod.trapChannelId) {
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                await message.delete().catch(() => {});
                const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
                await message.member.timeout(threeDaysMs, 'Sent message in Anti-Hack Trap Channel').catch(() => {});
                addConsoleLog('WARN', `Trap triggered by ${message.author.tag} in ${message.guild.name} (3d timeout)`);

                if (cfg.logs?.modLogChannelId) {
                    const logCh = message.guild.channels.cache.get(cfg.logs.modLogChannelId);
                    if (logCh) {
                        await logCh.send({
                            embeds: [
                                new EmbedBuilder()
                                    .setColor('#ef4444')
                                    .setTitle('🛡️ Anti-Hack Trap Triggered')
                                    .setDescription(`**العضو:** ${message.author.tag} (<@${message.author.id}>)\n**الإجراء:** حذف الرسالة + Timeout 3 أيام`)
                                    .setTimestamp()
                            ]
                        }).catch(() => {});
                    }
                }
                return;
            }
        }

        // AutoMod: Anti-Link
        if (cfg.automod.antiLink && !message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            const linkRegex = /(https?:\/\/[^\s]+|discord\.gg\/[^\s]+)/i;
            if (linkRegex.test(message.content)) {
                await message.delete().catch(() => {});
                return message.channel.send(`⚠️ ${message.author} يمنع إرسال الروابط هنا!`).then(m => setTimeout(() => m.delete().catch(() => {}), 4000));
            }
        }

        // Leveling XP
        if (cfg.leveling.enabled) {
            const key = `${message.guild.id}_${message.author.id}`;
            const now = Date.now();
            const last = xpCooldowns.get(key) || 0;
            if (now - last >= (cfg.leveling.cooldownMs || 15000)) {
                xpCooldowns.set(key, now);
                const data = getUserData(message.guild.id, message.author.id);
                let newXp = data.xp + (cfg.leveling.xpPerMessage || 15);
                let newLevel = data.level;
                const needed = newLevel * 100;
                if (newXp >= needed) {
                    newXp -= needed;
                    newLevel += 1;
                    message.channel.send(`🎉 مبروك ${message.author}! وصلت إلى **Level ${newLevel}**!`).catch(() => {});
                }
                updateUserData(message.guild.id, message.author.id, { xp: newXp, level: newLevel });
            }
        }
    }
};
