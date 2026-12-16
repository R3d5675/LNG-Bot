const { Events, REST, Routes, ActivityType } = require('discord.js');
const { addConsoleLog } = require('../database/db');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`[BOT] Logged in as ${client.user.tag}`);
        addConsoleLog('SUCCESS', `Bot online as ${client.user.tag} (${client.guilds.cache.size} guilds)`);

        client.user.setActivity('Gaming Servers | /server-setup', { type: ActivityType.Playing });

        const commands = [...client.commands.values()].map(c => c.data.toJSON());
        const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

        try {
            await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
            addConsoleLog('INFO', `Registered ${commands.length} slash commands globally.`);
        } catch (err) {
            console.error('[ERROR] Failed to register commands:', err);
            addConsoleLog('ERROR', `Slash command registration failed: ${err.message}`);
        }
    }
};
