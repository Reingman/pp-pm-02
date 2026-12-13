const mysql = require('mysql2');
require('dotenv').config(); // ← Подключаем dotenv

// Берём данные из .env файла
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    connectionLimit: 1
};

const pool = mysql.createPool(dbConfig).promise();

pool.getConnection()
    .then(connection => {
        console.log('✅ База данных подключена успешно!');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Ошибка подключения к БД:', err.message);
    });

module.exports = pool;