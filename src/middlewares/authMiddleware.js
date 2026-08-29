// Middleware para verificar si el usuario ha iniciado sesión
const isAuthenticated = (req, res, next) => {
    // Si existe la sesión del usuario, lo dejamos pasar
    if (req.session && req.session.user) {
        return next();
    }
    // Si no está logueado, lo redirigimos al login con un mensaje o directo
    res.redirect('/auth/login');
};

module.exports = { isAuthenticated };