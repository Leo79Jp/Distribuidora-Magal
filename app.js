require('dotenv').config(); // 1. Primero las variables de entorno
const express = require('express');
const session = require('express-session'); // 2. Requerir express-session
const path = require('path'); // <-- Asegúrate de requerir path si lo usas
const app = express();

// --- CONFIGURACIÓN DEL MOTOR DE VISTAS (¡Faltaba esto!) ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); // Ajusta si tus vistas están en otra carpeta

// 3. Middlewares obligatorios antes de las rutas
app.use(express.urlencoded({ extended: true })); // Para leer los datos del formulario de login
app.use(express.json());
// app.use(express.static('public')); // Para tus estilos y carpetas públicas
// app.use(express.static(path.join(__dirname, 'src/public')));
// Servir archivos estáticos desde la carpeta public en la raíz
app.use(express.static(path.join(__dirname, 'public')));

// 4. CONFIGURACIÓN DE SESIÓN
app.use(session({
    secret: process.env.SESSION_SECRET || 'clave_secreta_temporal',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
}));
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});


// 5. AHORA SÍ: Importar y usar tus rutas
const authRoutes = require('./src/routes/authRoutes');
const indexRoutes = require('./src/routes/indexRoutes');
const clientRoutes = require('./src/routes/clientRoutes');
const invoicesRoutes = require('./src/routes/invoicesRoutes');
const productsRoutes = require('./src/routes/productsRoutes');
// Catalogo de productos
const catalogRoutes = require('./src/routes/catalogRoutes');
const imageRoutes = require('./src/routes/imageRoutes');
const usuariosRoutes = require('./src/routes/usuariosRoutes');

app.use('/auth', authRoutes);
app.use('/', indexRoutes);
app.use('/clientes', clientRoutes);
app.use('/facturas', invoicesRoutes);
app.use('/productos', productsRoutes);
// Catalogo de productos
app.use('/catalogo', catalogRoutes);
app.use('/products', imageRoutes);
app.use('/usuarios', usuariosRoutes);

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});