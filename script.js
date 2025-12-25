// Конфигурация Telegram бота
let TELEGRAM_BOT_TOKEN = window.DIRECT_BOT_TOKEN || '';
let TELEGRAM_BOT_USERNAME = window.BOT_USERNAME || '';

// Данные авторизованного пользователя
let currentUser = null;
let userChatId = null;

// Состояние игры
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let playerSymbol = 'X';
let computerSymbol = 'O';

// Элементы DOM
const cells = document.querySelectorAll('.cell');
const gameStatus = document.getElementById('gameStatus');
const promoModal = document.getElementById('promoModal');
const loseModal = document.getElementById('loseModal');
const drawModal = document.getElementById('drawModal');
const authModal = document.getElementById('authModal');
const userInfo = document.getElementById('userInfo');
const userName = document.getElementById('userName');
const telegramLoginContainer = document.getElementById('telegram-login-container');
const promoCodeElement = document.getElementById('promoCode');

const COMPUTER_ERROR_CHANCE = 0.3;

const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

function initGame() {
    cells.forEach((cell, index) => {
        cell.addEventListener('click', () => handleCellClick(index));
        cell.textContent = '';
        cell.classList.remove('x', 'o', 'disabled');
    });
    
    const savedUser = localStorage.getItem('telegram_user');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            userChatId = currentUser.id;
            showUserInfo();
            resetGame();
            return;
        } catch (e) {
            console.error('Ошибка при загрузке данных пользователя:', e);
        }
    }
    
    initTelegramLogin();
}

function initTelegramLogin() {
    if (!TELEGRAM_BOT_USERNAME || TELEGRAM_BOT_USERNAME === 'YOUR_BOT_USERNAME') {
        setTimeout(() => {
            TELEGRAM_BOT_USERNAME = window.BOT_USERNAME || TELEGRAM_BOT_USERNAME;
            if (!TELEGRAM_BOT_USERNAME || TELEGRAM_BOT_USERNAME === 'YOUR_BOT_USERNAME') {
                authModal.classList.add('show');
                telegramLoginContainer.innerHTML = `
                    <div style="text-align: center; padding: 20px;">
                        <p style="color: #d63384; margin-bottom: 15px;">⏳ Загрузка настроек бота...</p>
                        <p style="color: #666; font-size: 0.9em;">Пожалуйста, подождите</p>
                    </div>
                `;
                setTimeout(initTelegramLogin, 2000);
                return;
            }
            createTelegramWidget();
        }, 500);
        return;
    }
    
    createTelegramWidget();
}

function createTelegramWidget() {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    if (isLocalhost) {
        telegramLoginContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; background: #fff5f8; border-radius: 15px; border: 2px dashed #ff69b4;">
                <p style="color: #d63384; font-size: 1.1em; font-weight: 600; margin-bottom: 15px;">⚠️ Требуется публичный домен</p>
                <p style="color: #666; margin-bottom: 20px; line-height: 1.6;">
                    Telegram Login Widget не работает с <code style="background: #ffe4e1; padding: 2px 6px; border-radius: 4px;">localhost</code>
                </p>
                <div style="background: white; padding: 15px; border-radius: 10px; margin-bottom: 15px; text-align: left;">
                    <p style="color: #333; font-weight: 600; margin-bottom: 10px;">📋 Решение:</p>
                    <ol style="color: #666; margin-left: 20px; line-height: 1.8;">
                        <li>Разместите игру на хостинге (Netlify, GitHub Pages)</li>
                        <li>Введите полученный HTTPS URL в BotFather → Web Login</li>
                    </ol>
                </div>
            </div>
        `;
        authModal.classList.add('show');
        return;
    }
    
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', TELEGRAM_BOT_USERNAME);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-onauth', 'onTelegramAuth(user)');
    script.setAttribute('data-request-access', 'write');
    script.async = true;
    
    telegramLoginContainer.innerHTML = '';
    telegramLoginContainer.style.display = 'block';
    telegramLoginContainer.appendChild(script);
    
    userInfo.style.display = 'none';
    authModal.classList.add('show');
}

window.onTelegramAuth = function(user) {
    try {
        currentUser = user;
        userChatId = user.id;
        localStorage.setItem('telegram_user', JSON.stringify(user));
        
        if (telegramLoginContainer) {
            telegramLoginContainer.style.display = 'none';
        }
        
        showUserInfo();
    } catch (error) {
        console.error('Ошибка при обработке авторизации:', error);
        alert('Ошибка при авторизации. Попробуйте обновить страницу.');
    }
}

function showUserInfo() {
    if (currentUser && userName && userInfo) {
        userName.textContent = currentUser.first_name || 'Игрок';
        userInfo.style.display = 'block';
        if (authModal) {
            authModal.classList.add('show');
        }
    }
}

function logout() {
    currentUser = null;
    userChatId = null;
    localStorage.removeItem('telegram_user');
    userInfo.style.display = 'none';
    authModal.classList.remove('show');
    initTelegramLogin();
}

function startGameAfterAuth() {
    authModal.classList.remove('show');
    resetGame();
}

function handleCellClick(index) {
    if (board[index] !== '' || !gameActive || currentPlayer !== 'X') {
        return;
    }

    makeMove(index, playerSymbol);
    
    const winner = checkWinner();
    if (winner === playerSymbol) {
        handlePlayerWin();
        return;
    }
    
    if (checkDraw()) {
        handleDraw();
        return;
    }
    
    setTimeout(() => {
        computerMove();
    }, 500);
}

function makeMove(index, symbol) {
    board[index] = symbol;
    cells[index].textContent = symbol;
    cells[index].classList.add(symbol.toLowerCase());
    cells[index].classList.add('disabled');
}

function computerMove() {
    if (!gameActive) return;
    
    let move = -1;
    const makeError = Math.random() < COMPUTER_ERROR_CHANCE;
    
    if (!makeError) {
        move = findWinningMove(computerSymbol);
        if (move === -1) {
            move = findWinningMove(playerSymbol);
        }
    }
    
    if (move === -1) {
        move = findRandomMove();
    }
    
    if (move === -1) {
        move = findBestMove();
    }
    
    if (move !== -1) {
        makeMove(move, computerSymbol);
        
        const winner = checkWinner();
        if (winner === computerSymbol) {
            handleComputerWin();
        } else if (checkDraw()) {
            handleDraw();
        } else {
            currentPlayer = 'X';
            gameStatus.textContent = 'Твой ход! Выбери клетку';
        }
    }
}

function findWinningMove(symbol) {
    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        const values = [board[a], board[b], board[c]];
        const symbolCount = values.filter(v => v === symbol).length;
        const emptyCount = values.filter(v => v === '').length;
        
        if (symbolCount === 2 && emptyCount === 1) {
            return condition.find(index => board[index] === '');
        }
    }
    return -1;
}

function findRandomMove() {
    const emptyCells = [];
    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            emptyCells.push(i);
        }
    }
    
    if (emptyCells.length > 0) {
        return emptyCells[Math.floor(Math.random() * emptyCells.length)];
    }
    
    return -1;
}

function findBestMove() {
    if (board[4] === '') return 4;
    
    const corners = [0, 2, 6, 8];
    const emptyCorners = corners.filter(index => board[index] === '');
    if (emptyCorners.length > 0) {
        return emptyCorners[Math.floor(Math.random() * emptyCorners.length)];
    }
    
    const sides = [1, 3, 5, 7];
    const emptySides = sides.filter(index => board[index] === '');
    if (emptySides.length > 0) {
        return emptySides[Math.floor(Math.random() * emptySides.length)];
    }
    
    return -1;
}

function checkWinner() {
    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }
    return null;
}

function checkDraw() {
    return board.every(cell => cell !== '') && checkWinner() === null;
}

function handlePlayerWin() {
    gameActive = false;
    gameStatus.textContent = '🎉 Ты выиграла! 🎉';
    
    const promoCode = generatePromoCode();
    promoCodeElement.textContent = promoCode;
    
    promoModal.classList.add('show');
    
    if (userChatId) {
        sendPromoCodeToUser(promoCode);
    }
}

function handleComputerWin() {
    gameActive = false;
    gameStatus.textContent = 'Компьютер выиграл 😔';
    
    loseModal.classList.add('show');
    
    if (userChatId) {
        sendTelegramMessage('Проигрыш');
    }
}

function handleDraw() {
    gameActive = false;
    gameStatus.textContent = 'Ничья! Попробуй ещё раз';
    
    setTimeout(() => {
        drawModal.classList.add('show');
    }, 500);
    
    if (userChatId) {
        sendTelegramMessage('Ничья');
    }
}

function generatePromoCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

async function sendPromoCodeToUser(promoCode) {
    if (!TELEGRAM_BOT_TOKEN || !userChatId) {
        return;
    }
    
    const message = `🎉 Победа! Промокод выдан: ${promoCode}`;
    
    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: userChatId,
                text: message
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Ошибка отправки промокода в Telegram:', errorText);
        }
    } catch (error) {
        console.error('Ошибка при отправке промокода в Telegram:', error);
    }
}

async function sendTelegramMessage(message) {
    if (!TELEGRAM_BOT_TOKEN || !userChatId) {
        return;
    }
    
    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: userChatId,
                text: message
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Ошибка отправки сообщения в Telegram:', errorText);
        }
    } catch (error) {
        console.error('Ошибка при отправке сообщения в Telegram:', error);
    }
}

function resetGame() {
    if (!currentUser || !userChatId) {
        initTelegramLogin();
        return;
    }
    
    board = ['', '', '', '', '', '', '', '', ''];
    currentPlayer = 'X';
    gameActive = true;
    
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('x', 'o', 'disabled');
    });
    
    promoModal.classList.remove('show');
    loseModal.classList.remove('show');
    drawModal.classList.remove('show');
    gameStatus.textContent = 'Твой ход! Выбери клетку';
}

initGame();
