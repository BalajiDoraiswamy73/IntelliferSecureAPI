const mysql = require('mysql2/promise');
require('dotenv').config();

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'api_gateway',
});

db.getConnection()
    .then(() => console.log("DB connected..."))
    .catch(err => console.log("DB connection error: " + err.message));

module.exports = db;
