const { Events, PermissionFlagsBits } = require('discord.js');
const { getGuildConfig, getUserData, updateUserData } = require('../database/db');

const xpCooldowns = new Map();

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {
        if (!message.guild || message.author.bot) return;
        const cfg = getGuildConfig(message.guild.id);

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
