const db = require('../config/db');

// Listar todos los clientes
exports.getClients = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM clients ORDER BY id DESC');
        res.render('clients/index', { 
            clients: result.rows, 
            user: req.session.user,
            error: null 
        });
    } catch (err) {
        console.error('Error al obtener clientes:', err);
        res.status(500).send('Error interno del servidor');
    }
};

// Guardar un nuevo cliente
exports.postClient = async (req, res) => {
    const { name, cuit, phone, address, city } = req.body;

    try {
        await db.query(
            'INSERT INTO clients (name, cuit, phone, address, city) VALUES ($1, $2, $3, $4, $5)',
            [name, cuit, phone, address, city]
        );
        res.redirect('/clientes');
    } catch (err) {
        console.error('Error al registrar el cliente:', err);
        const result = await db.query('SELECT * FROM clients ORDER BY id DESC');
        res.render('clients/index', { 
            clients: result.rows, 
            user: req.session.user,
            error: 'No se pudo guardar el cliente. Revisa los datos.' 
        });
    }
};

// Mostrar formulario para editar un cliente
exports.getEditClient = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await db.query('SELECT * FROM clients WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).send('Cliente no encontrado');
        }
        res.render('clients/edit', {
            client: result.rows[0],
            user: req.session.user,
            error: null
        });
    } catch (err) {
        console.error('Error al obtener el cliente para editar:', err);
        res.status(500).send('Error interno del servidor');
    }
};

// Actualizar el cliente en la base de datos
exports.postEditClient = async (req, res) => {
    const { id } = req.params;
    const { name, cuit, phone, address, city } = req.body;

    try {
        await db.query(
            'UPDATE clients SET name = $1, cuit = $2, phone = $3, address = $4, city = $5 WHERE id = $6',
            [name, cuit, phone, address, city, id]
        );
        res.redirect('/clientes');
    } catch (err) {
        console.error('Error al actualizar el cliente:', err);
        const result = await db.query('SELECT * FROM clients WHERE id = $1', [id]);
        res.render('clients/edit', {
            client: result.rows[0],
            user: req.session.user,
            error: 'No se pudo actualizar el cliente. Revisa los datos.'
        });
    }
};

// Eliminar un cliente
exports.deleteClient = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM clients WHERE id = $1', [id]);
        res.redirect('/clientes');
    } catch (err) {
        console.error('Error al eliminar el cliente:', err);
        res.status(500).send('Error interno del servidor');
    }
};