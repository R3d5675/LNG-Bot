const { Events, ChannelType, PermissionFlagsBits } = require('discord.js');
const { getGuildConfig } = require('../database/db');

const tempChannels = new Set();

module.exports = {
    name: Events.VoiceStateUpdate,
    async execute(oldState, newState) {
        const guild = newState.guild || oldState.guild;
        const cfg = getGuildConfig(guild.id);
        if (!cfg.tempVoice.enabled) return;

        // Joined the "Create Room" channel
        if (newState.channelId && newState.channelId === cfg.tempVoice.joinChannelId) {
            const member = newState.member;
            const tempCh = await guild.channels.create({
                name: `🔊・${member.user.username}`,
                type: ChannelType.GuildVoice,
                parent: cfg.tempVoice.categoryId || newState.channel.parentId,
                permissionOverwrites: [
                    {
                        id: member.id,
                        allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.Connect]
                    }
                ]
            }).catch(() => null);

            if (tempCh) {
                tempChannels.add(tempCh.id);
                await member.voice.setChannel(tempCh).catch(() => {});
            }
        }

        // Left a temp channel — delete if empty
        if (oldState.channelId && tempChannels.has(oldState.channelId)) {
            const ch = oldState.channel;
            if (ch && ch.members.size === 0) {
                tempChannels.delete(ch.id);
                await ch.delete().catch(() => {});
            }
        }
    }
};
