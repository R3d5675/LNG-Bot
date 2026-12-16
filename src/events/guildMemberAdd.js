const { Events, EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../database/db');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        const cfg = getGuildConfig(member.guild.id);
        if (cfg.welcome.autoRoleId) {
            const role = member.guild.roles.cache.get(cfg.welcome.autoRoleId);
            if (role) await member.roles.add(role).catch(() => {});
        }

        if (cfg.welcome.enabled && cfg.welcome.channelId) {
            const ch = member.guild.channels.cache.get(cfg.welcome.channelId);
            if (ch) {
                const msg = (cfg.welcome.message || 'أهلاً بك {user} في {server}!')
                    .replace('{user}', `${member}`)
                    .replace('{server}', member.guild.name);

                await ch.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#10b981')
                            .setTitle('👋 عضو جديد!')
                            .setDescription(msg)
                            .setThumbnail(member.user.displayAvatarURL())
                            .setFooter({ text: `العضو رقم #${member.guild.memberCount}` })
                            .setTimestamp()
                    ]
                }).catch(() => {});
            }
        }
    }
};
