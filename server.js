const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3000;
const SECRET_KEY = process.env.JWT_SECRET || 'secret123';

const rateLimiter = async (req, res, next) => {
    const identifier = req.user ? req.user.id : req.ip;

    try {
        const query = req.user
            ? 'SELECT COUNT(*) as count FROM logs WHERE user_id = ? AND timestamp > NOW() - INTERVAL 1 HOUR'
            : 'SELECT COUNT(*) as count FROM logs WHERE ip_address = ? AND timestamp > NOW() - INTERVAL 1 HOUR';

        const [rows] = await db.execute(query, [identifier]);

        const limit = process.env.RATE_LIMIT_MAX || 100;

        if (rows[0].count >= limit) {
            return res.status(429).json({ message: "Rate limit exceeded. Try again later." });
        }
        next();
    } catch (err) {
        console.log("Rate limiter error:", err);
        next();
    }
};

const auth = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];

    if (!token) return res.status(401).json({ message: "No token" });

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) return res.status(403).json({ message: "Invalid token" });
        req.user = decoded;
        next();
    });
};

app.use(async (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        db.execute(
            'INSERT INTO logs (user_id, endpoint, method, status, ip_address) VALUES (?, ?, ?, ?, ?)',
            [req.user ? req.user.id : null, req.originalUrl, req.method, res.statusCode, req.ip]
        ).catch(err => console.log("Logging error", err));
    });
    next();
});

app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashed = await bcrypt.hash(password, 10);
        await db.execute('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashed]);
        res.send({ message: "User created" });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
    const user = rows[0];

    if (user && await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY);
        res.json({ token });
    } else {
        res.status(401).send("Invalid login");
    }
});

app.get('/api/data', auth, rateLimiter, (req, res) => {
    res.json({ data: "This is secure data for " + req.user.username });
});

app.get('/api/stats', async (req, res) => {
    const [logs] = await db.execute('SELECT * FROM logs ORDER BY timestamp DESC LIMIT 20');
    const [total] = await db.execute('SELECT COUNT(*) as count FROM logs');
    res.json({ logs, total: total[0].count });
});

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);
});
