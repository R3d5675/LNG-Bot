const { Events, ChannelType, PermissionFlagsBits } = require('discord.js');
const { getGuildConfig } = require('../database/db');
const { tempVoiceOwners } = require('../utils/voiceControl');

module.exports = {
    name: Events.VoiceStateUpdate,
    async execute(oldState, newState) {
        const guild = newState.guild || oldState.guild;
        const member = newState.member || oldState.member;
        const cfg = getGuildConfig(guild.id);

        // 1. AFK Auto Server Mute / Unmute
        const oldIsAfk = oldState.channel?.name?.toLowerCase().includes('afk');
        const newIsAfk = newState.channel?.name?.toLowerCase().includes('afk');

        if (member && newState.channelId !== oldState.channelId) {
            if (newIsAfk && !newState.serverMute) {
                await member.voice.setMute(true, 'Entered AFK channel').catch(() => {});
            } else if (oldIsAfk && newState.channelId && !newIsAfk && newState.serverMute) {
                await member.voice.setMute(false, 'Left AFK channel').catch(() => {});
            }
        }

        // 2. Temp Voice (Join to Create)
        if (!cfg.tempVoice.enabled) return;

        if (newState.channelId && newState.channelId === cfg.tempVoice.joinChannelId) {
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
                tempVoiceOwners.set(tempCh.id, member.id);
                await member.voice.setChannel(tempCh).catch(() => {});
            }
        }

        // Delete empty temp voice channel
        if (oldState.channelId && tempVoiceOwners.has(oldState.channelId)) {
            const ch = oldState.channel;
            if (ch && ch.members.size === 0) {
                tempVoiceOwners.delete(ch.id);
                await ch.delete().catch(() => {});
            }
        }
    }
};
