const { Events, EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database/db');

module.exports = {
    name: Events.GuildMemberRemove,
    async execute(member) {
        const cfg = getGuildConfig(member.guild.id);
        if (cfg.welcome.leaveEnabled && (cfg.welcome.leaveChannelId || cfg.welcome.channelId)) {
            const chId = cfg.welcome.leaveChannelId || cfg.welcome.channelId;
            const ch = member.guild.channels.cache.get(chId);
            if (ch) {
                const msg = (cfg.welcome.leaveMessage || 'غادر {user} السيرفر 👋')
                    .replace('{user}', `**${member.user.tag}**`)
                    .replace('{server}', member.guild.name);

                await ch.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#ef4444')
                            .setDescription(msg)
                            .setTimestamp()
                    ]
                }).catch(() => {});
            }
        }
    }
};
