const pool = require('../config/db');

// Mostrar la lista de usuarios (Ocultando a "Leo")
exports.getGestionUsuarios = async (req, res) => {
    try {
        // Usamos WHERE username != 'Leo' (o pon tu nombre de usuario exacto) para que no aparezcas
        const result = await pool.query("SELECT id, username, email, created_at FROM users WHERE username != 'Leo' ORDER BY id ASC");
        
        res.render('usuarios/gestion', { 
            usuarios: result.rows,
            error: req.query.error || null,
            message: req.query.mensaje || null
        });
    } catch (err) {
        console.error("Error al obtener usuarios:", err);
        res.status(500).render('usuarios/gestion', { 
            usuarios: [], 
            error: "No se pudieron cargar los usuarios.", 
            message: null 
        });
    }
};

// 1. Mostrar la vista para editar un usuario específico
exports.getEditarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.redirect('/usuarios/gestion?error=Usuario+no+encontrado');
        }

        res.render('usuarios/editar', { 
            usuarioEdit: result.rows[0], 
            error: null 
        });
    } catch (err) {
        console.error("Error al cargar usuario para editar:", err);
        res.redirect('/usuarios/gestion?error=Error+al+cargar+el+usuario');
    }
};

// 2. Guardar los cambios del usuario editado
exports.postEditarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { username, email } = req.body;

        await pool.query(
            'UPDATE users SET username = $1, email = $2 WHERE id = $3',
            [username, email, id]
        );

        res.redirect('/usuarios/gestion?mensaje=Usuario+actualizado+correctamente');
    } catch (err) {
        console.error("Error al actualizar usuario:", err);
        res.redirect(`/usuarios/gestion?error=No+se+pudo+actualizar+el+usuario`);
    }
};

// Eliminar un usuario
exports.eliminarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM users WHERE id = $1', [id]);
        res.redirect('/usuarios/gestion?mensaje=Usuario+eliminado+correctamente');
    } catch (err) {
        console.error("Error al eliminar usuario:", err);
        res.redirect('/usuarios/gestion?error=No+se+pudo+eliminar+el+usuario');
    }
};