const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_GUILD_CONFIG = {
    prefix: '!',
    language: 'ar',
    welcome: {
        enabled: true,
        channelId: null,
        message: 'أهلاً بك يا {user} في سيرفر **{server}**! نتمنى لك وقتاً ممتعاً معنا 🎮',
        autoRoleId: null,
        leaveEnabled: true,
        leaveChannelId: null,
        leaveMessage: 'غادر {user} السيرفر، نتمنى له التوفيق 👋'
    },
    tickets: {
        enabled: true,
        channelId: null,
        categoryId: null,
        logChannelId: null,
        supportRoleId: null,
        panelTitle: '🎫 نظام التذاكر | Support Tickets',
        panelDescription: 'اضغط على الزر بالأسفل لفتح تذكرة جديدة والتواصل مع فريق الإدارة.',
        counter: 0
    },
    automod: {
        antiLink: false,
        antiSpam: false,
        badWords: false
    },
    logs: {
        enabled: true,
        channelId: null,
        modLogChannelId: null
    },
    leveling: {
        enabled: true,
        xpPerMessage: 15,
        cooldownMs: 15000
    },
    economy: {
        enabled: true,
        dailyAmount: 250,
        currencyName: 'Coins',
        currencyEmoji: '🪙'
    },
    tempVoice: {
        enabled: true,
        joinChannelId: null,
        categoryId: null
    },
    suggestions: {
        enabled: true,
        channelId: null
    }
};

function loadDb() {
    if (!fs.existsSync(DB_PATH)) {
        const initial = {
            guilds: {},
            users: {},
            warnings: {},
            tickets: {},
            giveaways: {},
            consoleLogs: []
        };
        fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
        return initial;
    }
    try {
        return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch {
        return { guilds: {}, users: {}, warnings: {}, tickets: {}, giveaways: {}, consoleLogs: [] };
    }
}

let db = loadDb();

function saveDb() {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function getGuildConfig(guildId) {
    if (!db.guilds[guildId]) {
        db.guilds[guildId] = JSON.parse(JSON.stringify(DEFAULT_GUILD_CONFIG));
        saveDb();
    } else {
        // Ensure nested defaults exist
        for (const key of Object.keys(DEFAULT_GUILD_CONFIG)) {
            if (db.guilds[guildId][key] === undefined) {
                db.guilds[guildId][key] = JSON.parse(JSON.stringify(DEFAULT_GUILD_CONFIG[key]));
            }
        }
    }
    return db.guilds[guildId];
}

function updateGuildConfig(guildId, section, data) {
    const cfg = getGuildConfig(guildId);
    if (section && typeof cfg[section] === 'object' && cfg[section] !== null) {
        cfg[section] = { ...cfg[section], ...data };
    } else if (section) {
        cfg[section] = data;
    }
    saveDb();
    return cfg;
}

function getUserData(guildId, userId) {
    const key = `${guildId}_${userId}`;
    if (!db.users[key]) {
        db.users[key] = {
            xp: 0,
            level: 1,
            coins: 100,
            lastDaily: 0,
            lastWork: 0
        };
        saveDb();
    }
    return db.users[key];
}

function updateUserData(guildId, userId, updates) {
    const data = getUserData(guildId, userId);
    Object.assign(data, updates);
    saveDb();
    return data;
}

function addWarning(guildId, userId, moderatorId, reason) {
    const key = `${guildId}_${userId}`;
    if (!db.warnings[key]) db.warnings[key] = [];
    const warn = {
        id: Date.now().toString(36),
        moderatorId,
        reason,
        timestamp: Date.now()
    };
    db.warnings[key].push(warn);
    saveDb();
    return db.warnings[key];
}

function getWarnings(guildId, userId) {
    return db.warnings[`${guildId}_${userId}`] || [];
}

function addConsoleLog(level, message) {
    const entry = {
        time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
        level,
        message
    };
    db.consoleLogs.push(entry);
    if (db.consoleLogs.length > 100) {
        db.consoleLogs.shift();
    }
    saveDb();
    return entry;
}

function getConsoleLogs() {
    return db.consoleLogs || [];
}

module.exports = {
    db,
    saveDb,
    getGuildConfig,
    updateGuildConfig,
    getUserData,
    updateUserData,
    addWarning,
    getWarnings,
    addConsoleLog,
    getConsoleLogs,
    DEFAULT_GUILD_CONFIG
};
