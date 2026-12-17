const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { handleTicketCreate, handleTicketClaim, handleTicketClose } = require('../utils/ticketManager');
const { handleVoiceControlInteraction } = require('../utils/voiceControl');
const { db, saveDb } = require('../database/db');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            try {
                await command.execute(interaction, client);
            } catch (err) {
                console.error(err);
                const msg = { content: '❌ حدث خطأ أثناء تنفيذ الأمر.', ephemeral: true };
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(msg).catch(() => {});
                } else {
                    await interaction.reply(msg).catch(() => {});
                }
            }
            return;
        }

        if (interaction.isModalSubmit()) {
            if (interaction.customId.startsWith('vc_modal_')) {
                return handleVoiceControlInteraction(interaction);
            }
            return;
        }

        if (interaction.isButton()) {
            const id = interaction.customId;
            if (id.startsWith('vc_')) {
                return handleVoiceControlInteraction(interaction);
            }
            if (id.startsWith('ticket_create_')) {
                const type = id.replace('ticket_create_', '');
                return handleTicketCreate(interaction, type);
            }
            if (id === 'ticket_claim') return handleTicketClaim(interaction);
            if (id === 'ticket_close') return handleTicketClose(interaction);

            if (id === 'giveaway_join') {
                const g = db.giveaways[interaction.message.id];
                if (!g || g.ended) return interaction.reply({ content: '❌ هذا الجيف أواي منتهي.', ephemeral: true });

                if (g.participants.includes(interaction.user.id)) {
                    return interaction.reply({ content: '⚠️ أنت مشارك بالفعل في هذا الجيف أواي!', ephemeral: true });
                }

                g.participants.push(interaction.user.id);
                saveDb();

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_join')
                        .setLabel(`مشاركة | Join (${g.participants.length})`)
                        .setEmoji('🎉')
                        .setStyle(ButtonStyle.Primary)
                );

                const oldEmbed = interaction.message.embeds[0];
                const newEmbed = EmbedBuilder.from(oldEmbed).setDescription(
                    oldEmbed.description.replace(/\*\*المشاركون:\*\* \d+/, `**المشاركون:** ${g.participants.length}`)
                );

                await interaction.message.edit({ embeds: [newEmbed], components: [row] });
                return interaction.reply({ content: '🎉 تم تسجيل مشاركتك في الجيف أواي بنجاح!', ephemeral: true });
            }
        }
    }
};
