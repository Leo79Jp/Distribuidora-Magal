require('dotenv').config();
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session); // <-- Requerir para sesiones en BD
const path = require('path');
const db = require('./src/config/db'); // <-- Importar tu conexión

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 4. CONFIGURACIÓN DE SESIÓN (Actualizada para PostgreSQL)
app.use(session({
    store: new pgSession({
        pool: db.pool, // Usa el pool exportado desde db.js
        tableName: 'session' // Tabla que guardará las sesiones de forma automática
    }),
    secret: process.env.SESSION_SECRET || 'clave_secreta_temporal',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: process.env.NODE_ENV === 'production', // true en producción (Render usa HTTPS)
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 días
    }
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// 5. Rutas
const authRoutes = require('./src/routes/authRoutes');
const indexRoutes = require('./src/routes/indexRoutes');
const clientRoutes = require('./src/routes/clientRoutes');
const invoicesRoutes = require('./src/routes/invoicesRoutes');
const productsRoutes = require('./src/routes/productsRoutes');
const catalogRoutes = require('./src/routes/catalogRoutes');
const imageRoutes = require('./src/routes/imageRoutes');
const usuariosRoutes = require('./src/routes/usuariosRoutes');

app.use('/auth', authRoutes);
app.use('/', indexRoutes);
app.use('/clientes', clientRoutes);
app.use('/facturas', invoicesRoutes);
app.use('/productos', productsRoutes);
app.use('/catalogo', catalogRoutes);
app.use('/products', imageRoutes);
app.use('/usuarios', usuariosRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});