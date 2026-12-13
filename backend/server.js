const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
require('dotenv').config();
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 80;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'front')));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'front', 'project.html')));

function getToken(req) {
    const cookies = req.headers.cookie ? req.headers.cookie.split('; ') : [];
    const tokenCookie = cookies.find(c => c.startsWith('session_token='));
    return tokenCookie ? tokenCookie.split('=')[1] : null;
}

async function requireAuth(req, res, next) {
    const token = getToken(req);
    if (!token) return res.status(401).json({ success: false, message: 'Требуется авторизация' });

    const [sessions] = await db.query(
        'SELECT user_id FROM sessions WHERE token = ? AND expires_at > NOW()', 
        [token]
    );
    if (sessions.length === 0) return res.status(401).json({ success: false, message: 'Сессия истекла' });

    req.userId = sessions[0].user_id;
    next();
}

async function getUserByToken(req) {
    const token = getToken(req);
    if (!token) return null;

    const [sessions] = await db.query(
        'SELECT user_id FROM sessions WHERE token = ? AND expires_at > NOW()', 
        [token]
    );
    if (sessions.length === 0) return null;

    const [users] = await db.query(
        'SELECT id, familia, name, otchestvo, phone, email, polis FROM clients WHERE id = ?', 
        [sessions[0].user_id]
    );
    return users[0] || null;
}

app.post('/api/register', async (req, res) => {
    try {
        const { familia, name, otchestvo, phone, email, polis, password } = req.body;
        const passwordHash = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO clients (familia, name, otchestvo, phone, email, polis, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [familia, name, otchestvo, phone, email, polis, passwordHash]
        );
        res.json({ success: true, message: 'Регистрация успешна!' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ success: false, message: 'Email или Полис уже зарегистрированы' });
        } else {
            res.status(500).json({ success: false, message: error.message });
        }
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { login, password } = req.body;
        const [users] = await db.query('SELECT * FROM clients WHERE email = ? OR phone = ?', [login, login]);
        if (users.length === 0) return res.status(400).json({ success: false, message: 'Пользователь не найден' });

        const user = users[0];
        if (!(await bcrypt.compare(password, user.password_hash))) {
            return res.status(400).json({ success: false, message: 'Неверный пароль' });
        }

        const token = crypto.randomBytes(32).toString('hex');
        await db.query(
            'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
            [token, user.id, new Date(Date.now() + 24 * 60 * 60 * 1000)]
        );
        res.setHeader('Set-Cookie', `session_token=${token}; HttpOnly; Path=/; Max-Age=86400`);
        res.json({ success: true, message: 'Вход выполнен' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Выход
app.get('/api/logout', async (req, res) => {
    try {
        const token = getToken(req);
        if (token) await db.query('DELETE FROM sessions WHERE token = ?', [token]);
        res.setHeader('Set-Cookie', `session_token=; HttpOnly; Path=/; Max-Age=0`);
        res.json({ success: true, message: 'Вы вышли из системы' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/me', async (req, res) => {
    const user = await getUserByToken(req);
    if (user) res.json({ success: true, user });
    else res.json({ success: false, message: 'Не авторизован' });
});

app.get('/api/check-policy', async (req, res) => {
    try {
        const polis = req.query.polis;
        if (!polis) return res.json({ success: false, message: 'Полис не указан' });

        const [users] = await db.query(
            'SELECT id, familia, name, otchestvo, phone, email, polis FROM clients WHERE polis = ?',
            [polis]
        );
        if (users.length === 0) {
            return res.json({ success: false, message: 'Вы не зарегистрированы в нашей страховой компании. Пожалуйста, зарегистрируйтесь.' });
        }
        res.json({ success: true, user: users[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/appeal', requireAuth, async (req, res) => {
    try {
        const { familia, name, otchestvo, phone, email, polis, region, address, medorg, doctor, date_pr, help_type, category, text_ob, metod_otveta } = req.body;
        await db.query(
            `INSERT INTO obrashenie 
            (client_id, familia, name, otchestvo, phone, email, polis, region, address, medorg, doctor, date_pr, help_type, category, text_ob, metod_otveta) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.userId, familia, name, otchestvo, phone, email, polis, region, address, medorg, doctor, date_pr, help_type, category, text_ob, metod_otveta]
        );
        res.json({ success: true, message: 'Обращение успешно отправлено!' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});