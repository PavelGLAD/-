// Конфигурация Telegram-бота
const DIRECT_BOT_TOKEN = '8281549818:AAGvr9X67P0BzWOPtV9ctWYPtIoqOJ3zEJg';

if (typeof DIRECT_BOT_TOKEN !== 'undefined' && DIRECT_BOT_TOKEN) {
    window.DIRECT_BOT_TOKEN = DIRECT_BOT_TOKEN;
}

let BOT_USERNAME = 'YOUR_BOT_USERNAME';

if (typeof BOT_USERNAME !== 'undefined' && BOT_USERNAME !== 'YOUR_BOT_USERNAME') {
    window.BOT_USERNAME = BOT_USERNAME;
}

if ((!window.BOT_USERNAME || window.BOT_USERNAME === 'YOUR_BOT_USERNAME') && window.DIRECT_BOT_TOKEN) {
    fetch(`https://api.telegram.org/bot${window.DIRECT_BOT_TOKEN}/getMe`)
        .then(response => response.json())
        .then(data => {
            if (data.ok && data.result) {
                window.BOT_USERNAME = data.result.username;
            }
        })
        .catch(() => {});
}

