const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require('discord.js');

// Map<voiceChannelId, ownerUserId>
const tempVoiceOwners = new Map();

function buildVoiceControlPanel() {
    const embed = new EmbedBuilder()
        .setColor('#10b981')
        .setTitle('🎛️ تحكم في الفويس | Voice Control')
        .setDescription(
            'ادخل روم **➕・Create Room | إنشاء روم** عشان يتعملك روم صوتي باسمك،\n' +
            'واستخدم الأزرار دي للتحكم في الروم بتاعك:\n\n' +
            '🔒 **قفل الروم** — يمنع أي حد جديد يدخل\n' +
            '🔓 **فتح الروم** — يسمح للكل بالدخول\n' +
            '✏️ **تغيير الاسم** — غير اسم الروم بتاعك\n' +
            '👥 **تحديد العدد** — حدد أقصى عدد للأعضاء\n' +
            '👻 **إخفاء / إظهار** — اخفي الروم عن الأعضاء'
        )
        .setFooter({ text: 'Gaming Server System • Voice Control' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vc_lock').setLabel('قفل | Lock').setEmoji('🔒').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('vc_unlock').setLabel('فتح | Unlock').setEmoji('🔓').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('vc_rename').setLabel('تغيير الاسم').setEmoji('✏️').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('vc_limit').setLabel('تحديد العدد').setEmoji('👥').setStyle(ButtonStyle.Secondary)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vc_hide').setLabel('إخفاء | Hide').setEmoji('👻').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vc_unhide').setLabel('إظهار | Show').setEmoji('👁️').setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row1, row2] };
}

async function handleVoiceControlInteraction(interaction) {
    const voiceCh = interaction.member?.voice?.channel;
    if (!voiceCh) {
        return interaction.reply({ content: '❌ لازم تكون جوه الروم الصوتي بتاعك الأول!', ephemeral: true });
    }

    const ownerId = tempVoiceOwners.get(voiceCh.id);
    if (!ownerId || ownerId !== interaction.user.id) {
        return interaction.reply({ content: '❌ هذا الروم ليس ملكك! ادخل **إنشاء روم** عشان تعمل روم خاص بيك.', ephemeral: true });
    }

    const id = interaction.customId;

    if (interaction.isButton()) {
        if (id === 'vc_lock') {
            await voiceCh.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: false });
            return interaction.reply({ content: '🔒 تم قفل الروم الصوتي.', ephemeral: true });
        }
        if (id === 'vc_unlock') {
            await voiceCh.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: true });
            return interaction.reply({ content: '🔓 تم فتح الروم الصوتي.', ephemeral: true });
        }
        if (id === 'vc_hide') {
            await voiceCh.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: false });
            return interaction.reply({ content: '👻 تم إخفاء الروم الصوتي.', ephemeral: true });
        }
        if (id === 'vc_unhide') {
            await voiceCh.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: true });
            return interaction.reply({ content: '👁️ تم إظهار الروم الصوتي.', ephemeral: true });
        }
        if (id === 'vc_rename') {
            const modal = new ModalBuilder().setCustomId('vc_modal_rename').setTitle('تغيير اسم الروم');
            modal.addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder()
                        .setCustomId('vc_new_name')
                        .setLabel('الاسم الجديد للروم')
                        .setStyle(TextInputStyle.Short)
                        .setRequired(true)
                        .setMaxLength(50)
                )
            );
            return interaction.showModal(modal);
        }
        if (id === 'vc_limit') {
            const modal = new ModalBuilder().setCustomId('vc_modal_limit').setTitle('تحديد عدد الأعضاء');
            modal.addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder()
                        .setCustomId('vc_new_limit')
                        .setLabel('العدد (0 = بدون حد، أقصى 99)')
                        .setStyle(TextInputStyle.Short)
                        .setRequired(true)
                        .setMaxLength(2)
                )
            );
            return interaction.showModal(modal);
        }
    }

    if (interaction.isModalSubmit()) {
        if (id === 'vc_modal_rename') {
            const newName = interaction.fields.getTextInputValue('vc_new_name');
            await voiceCh.setName(`🔊・${newName}`).catch(() => {});
            return interaction.reply({ content: `✏️ تم تغيير اسم الروم إلى **🔊・${newName}**`, ephemeral: true });
        }
        if (id === 'vc_modal_limit') {
            const num = parseInt(interaction.fields.getTextInputValue('vc_new_limit'), 10);
            if (isNaN(num) || num < 0 || num > 99) {
                return interaction.reply({ content: '❌ اكتب رقم صحيح بين 0 و 99.', ephemeral: true });
            }
            await voiceCh.setUserLimit(num).catch(() => {});
            return interaction.reply({ content: `👥 تم تحديد العدد إلى **${num === 0 ? 'مفتوح' : num}**`, ephemeral: true });
        }
    }
}

module.exports = {
    tempVoiceOwners,
    buildVoiceControlPanel,
    handleVoiceControlInteraction
};
