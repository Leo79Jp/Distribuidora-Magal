const { Pool } = require('pg');

const config = process.env.DATABASE_URL 
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      }
    : {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: process.env.DB_PORT,
      };

const pool = new Pool(config);

pool.on('connect', () => {
    console.log('Base de datos conectada con éxito a PostgreSQL');
});

module.exports = {
    query: (text, params) => pool.query(text, params),
    pool // <-- Añadimos esto para el almacenamiento de sesiones
};