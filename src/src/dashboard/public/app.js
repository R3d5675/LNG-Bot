let currentGuildId = 'default';

// Tab Switching
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        document.getElementById('pageTitle').textContent = btn.textContent.trim();
    });
});

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
}

async function fetchStatus() {
    try {
        const res = await fetch('/api/status');
        const data = await res.json();

        const dot = document.querySelector('#botStatusPill .dot');
        dot.className = `dot ${data.online ? 'online' : 'offline'}`;
        document.getElementById('botStatusText').textContent = data.online ? data.botTag : 'Offline (Standby)';
        document.getElementById('cardStatus').textContent = data.online ? 'Online' : 'Offline';
        document.getElementById('cardGuilds').textContent = data.guildsCount;
        document.getElementById('cardUsers').textContent = data.totalUsers;
        document.getElementById('metricPing').textContent = `${data.ping}ms`;
        document.getElementById('metricRam').textContent = `${data.memoryMb} MB`;
        document.getElementById('metricUptime').textContent = `${data.uptime}s`;

        // Console logs
        const consoleEl = document.getElementById('consoleOutput');
        consoleEl.innerHTML = data.logs.map(l =>
            `<div class="log-line ${l.level}">[${l.time}] [${l.level}] ${l.message}</div>`
        ).join('') || '<div class="log-line INFO">[INFO] Waiting for logs...</div>';
        consoleEl.scrollTop = consoleEl.scrollHeight;

        // Guild selector
        const sel = document.getElementById('guildSelect');
        if (data.guilds.length > 0 && sel.options[0].value === 'default') {
            sel.innerHTML = data.guilds.map(g => `<option value="${g.id}">${g.name}</option>`).join('');
            currentGuildId = data.guilds[0].id;
            loadGuildConfig(currentGuildId);
        }
    } catch (e) {
        console.error(e);
    }
}

document.getElementById('guildSelect').addEventListener('change', (e) => {
    currentGuildId = e.target.value;
    loadGuildConfig(currentGuildId);
});

async function loadGuildConfig(guildId) {
    const res = await fetch(`/api/guild/${guildId}`);
    const { config, channels, roles } = await res.json();

    // Populate channel & role dropdowns
    const chOpts = `<option value="">-- اختر روم --</option>` + channels.map(c => `<option value="${c.id}"># ${c.name}</option>`).join('');
    const roleOpts = `<option value="">-- اختر رتبة --</option>` + roles.map(r => `<option value="${r.id}">${r.name}</option>`).join('');

    document.querySelectorAll('.channel-select').forEach(s => s.innerHTML = chOpts);
    document.querySelectorAll('.role-select').forEach(s => s.innerHTML = roleOpts);

    // Fill values
    document.getElementById('welcomeEnabled').checked = config.welcome.enabled;
    document.getElementById('welcomeChannel').value = config.welcome.channelId || '';
    document.getElementById('welcomeAutoRole').value = config.welcome.autoRoleId || '';
    document.getElementById('welcomeMessage').value = config.welcome.message || '';
    document.getElementById('leaveMessage').value = config.welcome.leaveMessage || '';

    document.getElementById('ticketsEnabled').checked = config.tickets.enabled;
    document.getElementById('ticketChannel').value = config.tickets.channelId || '';
    document.getElementById('ticketLogChannel').value = config.tickets.logChannelId || '';
    document.getElementById('ticketSupportRole').value = config.tickets.supportRoleId || '';
    document.getElementById('ticketTitle').value = config.tickets.panelTitle || '';
    document.getElementById('ticketDesc').value = config.tickets.panelDescription || '';

    document.getElementById('antiLink').checked = config.automod.antiLink;
    document.getElementById('antiSpam').checked = config.automod.antiSpam;
    document.getElementById('modLogChannel').value = config.logs.modLogChannelId || '';

    document.getElementById('levelingEnabled').checked = config.leveling.enabled;
    document.getElementById('xpPerMessage').value = config.leveling.xpPerMessage || 15;
    document.getElementById('economyEnabled').checked = config.economy.enabled;
    document.getElementById('dailyAmount').value = config.economy.dailyAmount || 250;

    document.getElementById('tempVoiceEnabled').checked = config.tempVoice.enabled;
    document.getElementById('tempVoiceChannel').value = config.tempVoice.joinChannelId || '';
    document.getElementById('suggestChannel').value = config.suggestions.channelId || '';
}

async function postConfig(section, data) {
    await fetch(`/api/guild/${currentGuildId}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, data })
    });
    showToast('✅ تم الحفظ بنجاح!');
}

function saveSection(section) {
    if (section === 'welcome') {
        postConfig('welcome', {
            enabled: document.getElementById('welcomeEnabled').checked,
            channelId: document.getElementById('welcomeChannel').value || null,
            autoRoleId: document.getElementById('welcomeAutoRole').value || null,
            message: document.getElementById('welcomeMessage').value,
            leaveMessage: document.getElementById('leaveMessage').value
        });
    } else if (section === 'tickets') {
        postConfig('tickets', {
            enabled: document.getElementById('ticketsEnabled').checked,
            channelId: document.getElementById('ticketChannel').value || null,
            logChannelId: document.getElementById('ticketLogChannel').value || null,
            supportRoleId: document.getElementById('ticketSupportRole').value || null,
            panelTitle: document.getElementById('ticketTitle').value,
            panelDescription: document.getElementById('ticketDesc').value
        });
    }
}

async function saveAutoModAndLogs() {
    await postConfig('automod', {
        antiLink: document.getElementById('antiLink').checked,
        antiSpam: document.getElementById('antiSpam').checked
    });
    await postConfig('logs', {
        modLogChannelId: document.getElementById('modLogChannel').value || null
    });
}

async function saveEcoAndLevel() {
    await postConfig('leveling', {
        enabled: document.getElementById('levelingEnabled').checked,
        xpPerMessage: Number(document.getElementById('xpPerMessage').value)
    });
    await postConfig('economy', {
        enabled: document.getElementById('economyEnabled').checked,
        dailyAmount: Number(document.getElementById('dailyAmount').value)
    });
}

async function saveVoiceAndSuggest() {
    await postConfig('tempVoice', {
        enabled: document.getElementById('tempVoiceEnabled').checked,
        joinChannelId: document.getElementById('tempVoiceChannel').value || null
    });
    await postConfig('suggestions', {
        channelId: document.getElementById('suggestChannel').value || null
    });
}

async function sendTicketPanel() {
    const res = await fetch(`/api/guild/${currentGuildId}/send-ticket-panel`, { method: 'POST' });
    const data = await res.json();
    if (data.success) showToast('📤 تم إرسال لوحة التذاكر!');
    else showToast('❌ ' + (data.error || 'فشل الإرسال'));
}

fetchStatus();
setInterval(fetchStatus, 3000);
