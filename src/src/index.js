require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { addConsoleLog } = require('./database/db');
const { startDashboard } = require('./dashboard/server');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildModeration
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

client.commands = new Collection();
client.cooldowns = new Collection();

// Load Commands
const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
    const folders = fs.readdirSync(commandsPath);
    for (const folder of folders) {
        const folderPath = path.join(commandsPath, folder);
        if (!fs.statSync(folderPath).isDirectory()) continue;
        const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));
        for (const file of files) {
            const command = require(path.join(folderPath, file));
            if ('data' in command && 'execute' in command) {
                client.commands.set(command.data.name, command);
            }
        }
    }
}

// Load Events
const eventsPath = path.join(__dirname, 'events');
if (fs.existsSync(eventsPath)) {
    const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));
    for (const file of eventFiles) {
        const event = require(path.join(eventsPath, file));
        if (event.once) {
            client.once(event.name, (...args) => event.execute(...args, client));
        } else {
            client.on(event.name, (...args) => event.execute(...args, client));
        }
    }
}

// Start Dashboard immediately (works even if bot token is not set yet)
startDashboard(client);

const token = process.env.DISCORD_TOKEN;
if (!token || token === 'your_bot_token_here') {
    console.log('[WARN] DISCORD_TOKEN is not set in .env. Dashboard is running, but Discord bot is offline.');
    addConsoleLog('WARN', 'DISCORD_TOKEN not configured in .env — running in Dashboard-only mode.');
} else {
    client.login(token).catch(err => {
        console.error('[ERROR] Failed to login:', err.message);
        addConsoleLog('ERROR', `Bot login failed: ${err.message}`);
    });
}

process.on('unhandledRejection', (err) => {
    console.error('[UnhandledRejection]', err);
    addConsoleLog('ERROR', `UnhandledRejection: ${err.message || err}`);
});
