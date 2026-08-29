const db = require('../config/db');
const bcrypt = require('bcrypt');
const crypto = require('crypto'); // Módulo nativo de Node para generar la contraseña temporal
const nodemailer = require('nodemailer');

// Mostrar vista de Login
exports.getLogin = (req, res) => {
    res.render('auth/login', { error: null });
};

// Procesar Login con Bcrypt y Sesiones
exports.postLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        const result = await db.query('SELECT * FROM users WHERE username = $1', [username]);

        if (result.rows.length === 0) {
            return res.render('auth/login', { error: 'Usuario o contraseña incorrectos' });
        }

        const user = result.rows[0];

        // Comparamos la contraseña ingresada con el hash de la base de datos
        const match = await bcrypt.compare(password, user.password);

        if (match) {
            // Creamos la sesión del usuario
            req.session.user = { id: user.id, username: user.username, discount_percentage: user.discount_percentage || 0,
                show_images: user.show_images !== undefined ? user.show_images : true };
            res.redirect('/');
        } else {
            res.render('auth/login', { error: 'Usuario o contraseña incorrectos' });
        }
    } catch (err) {
        console.error('Error en el login:', err);
        res.render('auth/login', { error: 'Error interno del servidor' });
    }
};

// Mostrar vista de Registro (Ahora protegida para que solo la vea el admin)
exports.getRegister = (req, res) => {
    // Opcional: Validar que esté logueado antes de mostrar la vista en el router
    res.render('auth/register', { error: null, success: null });
};



// Procesar Registro (Creación de usuario por Admin con Link de Activación)
exports.postRegister = async (req, res) => {
    const { username, email } = req.body;

    try {
        // 1. Verificar si el usuario ya existe
        const userExists = await db.query('SELECT id FROM users WHERE username = $1', [username.trim()]);
        if (userExists.rows.length > 0) {
            return res.render('auth/register', { error: 'El nombre de usuario ya está registrado.', success: null });
        }

        // 2. Generar un token único y seguro
        const token = crypto.randomBytes(32).toString('hex');
        
        // 3. Definir que expira en 24 horas
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        // 4. Guardar usuario en la BD (sin contraseña por ahora, o una contraseña nula/inactiva)
        // Nota: Guardamos el token y la fecha de expiración
        await db.query(
            'INSERT INTO users (username, email, password, reset_token, reset_expires) VALUES ($1, $2, $3, $4, $5)',
            [username.trim(), email.trim().toLowerCase(), 'PENDING_ACTIVATION', token, expiresAt]
        );

        // 5. Configurar Nodemailer (usando tu cuenta institucional o la que definas)
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: process.env.EMAIL_PORT,
            secure: true,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        // 6. Construir el link de activación único
        const activationLink = `${req.protocol}://${req.get('host')}/auth/activar/${token}`;

        // 7. Enviar el correo
        if (email) {
            await transporter.sendMail({
                from: `"Distribuidora Magal" <${process.env.EMAIL_USER}>`,
                to: email.trim(),
                subject: 'Activa tu cuenta en Distribuidora Magal',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
                        <h2 style="color: #007bff;">¡Hola, ${username}!</h2>
                        <p>Se ha creado una cuenta para ti en el sistema de Distribuidora Magal.</p>
                        <p>Tu nombre de usuario es: <strong>${username}</strong></p>

                        <p>Para activar tu cuenta y definir tu contraseña personal, haz clic en el siguiente enlace (válido por 24 horas):</p>
                        
                        <p style="text-align: center; margin: 30px 0;">
                            <a href="${activationLink}" style="background: #28a745; color: white; text-decoration: none; padding: 12px 25px; border-radius: 6px; font-weight: bold; display: inline-block;">Activar Cuenta y Crear Contraseña</a>
                        </p>
                        
                        <p style="font-size: 12px; color: #888;">Si no solicitaste esta cuenta, puedes ignorar este mensaje.</p>
                    </div>
                `
            });
        }

        res.render('auth/register', { 
            error: null, 
            success: `¡Usuario "${username}" creado! Se le envió un enlace de activación a ${email} (válido por 24 horas).` 
        });

    } catch (err) {
        console.error('Error al registrar usuario:', err);
        res.render('auth/register', { error: 'Hubo un error al registrar el usuario o enviar el correo.', success: null });
    }
};

// Logout seguro
exports.logout = (req, res) => {
    if (req.session) {
        req.session.destroy((err) => {
            if (err) {
                console.error('Error al destruir la sesión:', err);
            }
            res.clearCookie('connect.sid'); 
            res.redirect('/auth/login');
        });
    } else {
        res.redirect('/auth/login');
    }
};

// Mostrar vista para activar la cuenta con el token
exports.getActivar = async (req, res) => {
    const { token } = req.params;

    try {
        const result = await db.query(
            'SELECT * FROM users WHERE reset_token = $1 AND reset_expires > NOW()',
            [token]
        );

        if (result.rows.length === 0) {
            return res.send('El enlace de activación es inválido o ha expirado.');
        }

        res.render('auth/activar', { token, error: null });

    } catch (err) {
        console.error('Error al verificar token:', err);
        res.status(500).send('Error en el servidor');
    }
};

// Procesar la nueva contraseña del usuario activado
exports.postActivar = async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    try {
        const result = await db.query(
            'SELECT * FROM users WHERE reset_token = $1 AND reset_expires > NOW()',
            [token]
        );

        if (result.rows.length === 0) {
            return res.send('El enlace de activación es inválido o ha expirado.');
        }

        const user = result.rows[0];

        // Encriptar la nueva contraseña definitiva
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Actualizar contraseña y limpiar el token de un solo uso
        await db.query(
            'UPDATE users SET password = $1, reset_token = NULL, reset_expires = NULL WHERE id = $2',
            [hashedPassword, user.id]
        );

        res.redirect('/auth/login?activado=true');

    } catch (err) {
        console.error('Error al activar cuenta:', err);
        res.render('auth/activar', { token, error: 'Hubo un error al activar la cuenta.' });
    }
};

