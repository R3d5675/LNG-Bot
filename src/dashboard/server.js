const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const { getGuildConfig, updateGuildConfig, getConsoleLogs, addConsoleLog, db } = require('../database/db');
const { buildTicketPanel } = require('../utils/ticketManager');

function startDashboard(client) {
    const app = express();
    const port = process.env.DASHBOARD_PORT || 3000;

    app.use(cors());
    app.use(express.json());
    app.use(express.static(path.join(__dirname, 'public')));

    // Status & System Metrics (Minecraft Hosting style)
    app.get('/api/status', (req, res) => {
        const isOnline = client && client.isReady();
        const memUsed = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
        const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
        const guilds = isOnline
            ? client.guilds.cache.map(g => ({
                id: g.id,
                name: g.name,
                memberCount: g.memberCount,
                icon: g.iconURL()
            }))
            : Object.keys(db.guilds).map(id => ({ id, name: `Server (${id})`, memberCount: 0, icon: null }));

        res.json({
            online: isOnline,
            botTag: isOnline ? client.user.tag : 'Offline (Set DISCORD_TOKEN)',
            ping: isOnline ? client.ws.ping : 0,
            uptime: Math.floor(process.uptime()),
            memoryMb: memUsed,
            totalMemGb: totalMem,
            guildsCount: guilds.length,
            totalUsers: isOnline ? client.guilds.cache.reduce((a, g) => a + g.memberCount, 0) : 0,
            guilds,
            logs: getConsoleLogs()
        });
    });

    // Get Guild Channels & Roles + Config
    app.get('/api/guild/:guildId', (req, res) => {
        const { guildId } = req.params;
        const config = getGuildConfig(guildId);
        let channels = [];
        let roles = [];

        if (client && client.isReady()) {
            const guild = client.guilds.cache.get(guildId);
            if (guild) {
                channels = guild.channels.cache.map(c => ({ id: c.id, name: c.name, type: c.type }));
                roles = guild.roles.cache.filter(r => r.name !== '@everyone').map(r => ({ id: r.id, name: r.name }));
            }
        }

        res.json({ config, channels, roles });
    });

    // Update Guild Config
    app.post('/api/guild/:guildId/config', (req, res) => {
        const { guildId } = req.params;
        const { section, data } = req.body;
        const updated = updateGuildConfig(guildId, section, data);
        addConsoleLog('INFO', `Dashboard updated [${section}] for guild ${guildId}`);
        res.json({ success: true, config: updated });
    });

    // Send Ticket Panel from Dashboard
    app.post('/api/guild/:guildId/send-ticket-panel', async (req, res) => {
        const { guildId } = req.params;
        if (!client || !client.isReady()) {
            return res.status(400).json({ error: 'Bot is offline' });
        }
        const cfg = getGuildConfig(guildId);
        const guild = client.guilds.cache.get(guildId);
        if (!guild || !cfg.tickets.channelId) {
            return res.status(400).json({ error: 'Ticket channel not configured' });
        }
        const ch = guild.channels.cache.get(cfg.tickets.channelId);
        if (!ch) return res.status(404).json({ error: 'Channel not found' });

        await ch.send(buildTicketPanel(guildId));
        addConsoleLog('SUCCESS', `Sent Ticket Panel to #${ch.name} via Dashboard`);
        res.json({ success: true });
    });

    app.listen(port, () => {
        console.log(`[DASHBOARD] Running at http://localhost:${port}`);
        addConsoleLog('SUCCESS', `Dashboard online at http://localhost:${port}`);
    });
}

module.exports = { startDashboard };
