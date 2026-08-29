const db = require('../config/db');

exports.getNewInvoice = async (req, res) => {
    try {
        // 1. Buscamos la configuración global en la base de datos
        const configResult = await db.query('SELECT * FROM settings WHERE id = 1');
        const settings = configResult.rows[0] || { default_discount: 0, show_images: true };

        // 2. Buscamos la lista de clientes para el selector de la factura
        const clientsResult = await db.query('SELECT * FROM clients ORDER BY name ASC'); // Ajusta el nombre de tu tabla de clientes si es distinta

        // 3. Renderizamos la vista enviando todas las variables que necesita
        res.render('invoices/new', { 
            user: req.session.user,
            defaultDiscount: settings.default_discount,
            showImages: settings.show_images,
            clients: clientsResult.rows, // <--- Enviamos la lista de clientes
            error: null                  // <--- Mantenemos el error limpio
        });
    } catch (error) {
        console.error('Error al cargar la factura:', error);
        res.status(500).send('Error interno del servidor');
    }
};

// 2. Guardar la factura y sus ítems de forma directa
exports.postNewInvoice = async (req, res) => {
    const { 
        client_id, 
        subtotal, 
        discount_percentage, 
        discount_amount, 
        tax_base, 
        total, 
        items 
    } = req.body;

    try {
        // 1. Insertar la cabecera de la factura y recuperar el ID generado
        const invoiceQuery = `
            INSERT INTO invoices (client_id, subtotal, discount_percentage, discount_amount, tax_base, total) 
            VALUES ($1, $2, $3, $4, $5, $6) RETURNING id;
        `;
        const invoiceValues = [client_id, subtotal, discount_percentage, discount_amount, tax_base, total];
        const invoiceResult = await db.query(invoiceQuery, invoiceValues);
        const invoiceId = invoiceResult.rows[0].id;

        // 2. Insertar cada uno de los ítems asociados a esa factura
        const itemsArray = Array.isArray(items) ? items : Object.values(items);

        for (let item of itemsArray) {
            const itemSubtotal = (item.quantity * item.unit_price) - ((item.quantity * item.unit_price) * (item.discount_item / 100 || 0));
            
            const itemQuery = `
                INSERT INTO invoice_items (invoice_id, product_code, product_name, quantity, unit_price, discount_item, subtotal)
                VALUES ($1, $2, $3, $4, $5, $6, $7);
            `;
            const itemValues = [
                invoiceId, 
                item.product_code, 
                item.product_name, 
                item.quantity, 
                item.unit_price, 
                item.discount_item || 0, 
                itemSubtotal
            ];
            await db.query(itemQuery, itemValues);
        }

        // res.redirect('/facturas/historial');
        res.redirect('/facturas/ver/' + invoiceId);
    } catch (error) {
        console.error("Error al guardar la factura:", error);
        
        const clientsResult = await db.query('SELECT id, name, cuit FROM clients ORDER BY name ASC');
        res.render('invoices/new', {
            clients: clientsResult.rows,
            user: req.session.user,
            error: "No se pudo generar la factura. Verifique los datos."
        });
    }
};
// 3. Ver historial de facturas
// 3. Ver historial de facturas con filtros y opciones de orden
exports.getInvoiceHistory = async (req, res) => {
    const { client_id, sort } = req.query;

    try {
        let query = `
            SELECT i.id, i.total, i.created_at, c.name AS client_name 
            FROM invoices i 
            LEFT JOIN clients c ON i.client_id = c.id 
        `;
        
        let queryParams = [];
        let conditions = [];

        // Si se seleccionó un cliente para filtrar
        if (client_id && client_id !== '') {
            conditions.push(`i.client_id = $${queryParams.length + 1}`);
            queryParams.push(client_id);
        }

        if (conditions.length > 0) {
            query += ` WHERE ` + conditions.join(' AND ');
        }

        // Definir el ordenamiento
        if (sort === 'id_asc') {
            query += ` ORDER BY i.id ASC`;
        } else if (sort === 'date_desc') {
            query += ` ORDER BY i.created_at DESC`;
        } else if (sort === 'date_asc') {
            query += ` ORDER BY i.created_at ASC`;
        } else {
            // Por defecto: Más recientes primero por ID
            query += ` ORDER BY i.id DESC`;
        }

        // Ejecutar consulta de facturas filtradas
        const invoicesResult = await db.query(query, queryParams);

        // Obtener la lista completa de clientes para el menú desplegable del filtro
        const clientsResult = await db.query('SELECT id, name FROM clients ORDER BY name ASC');

        res.render('invoices/history', {
            invoices: invoicesResult.rows,
            clients: clientsResult.rows,
            selectedClient: client_id || '',
            selectedSort: sort || 'id_desc',
            user: req.session.user
        });
    } catch (err) {
        console.error('Error al obtener el historial:', err);
        res.status(500).send('Error interno del servidor');
    }
};

// Ver detalle de una factura específica para imprimir o guardar como PDF
exports.getInvoiceDetail = async (req, res) => {
    const { id } = req.params;
    try {
        // 1. Obtener la cabecera de la factura y los datos del cliente
        const invoiceQuery = `
            SELECT i.*, c.name AS client_name, c.cuit AS client_cuit, c.phone AS client_phone, c.address AS client_address, c.city AS client_city
            FROM invoices i
            LEFT JOIN clients c ON i.client_id = c.id
            WHERE i.id = $1
        `;
        const invoiceResult = await db.query(invoiceQuery, [id]);

        if (invoiceResult.rows.length === 0) {
            return res.status(404).send('Factura no encontrada');
        }

        // 2. Obtener los ítems asociados a esta factura
        const itemsResult = await db.query('SELECT * FROM invoice_items WHERE invoice_id = $1', [id]);

        res.render('invoices/detail', {
            invoice: invoiceResult.rows[0],
            items: itemsResult.rows,
            user: req.session.user
        });
    } catch (err) {
        console.error('Error al cargar el detalle de la factura:', err);
        res.status(500).send('Error interno del servidor');
    }
};

// 4. API para buscar producto por código (Autocompletar en Facturación)
exports.getProductByCode = async (req, res) => {
    const { code } = req.params;
    try {
        const query = `
            SELECT product_code, product_name, price 
            FROM products 
            WHERE product_code ILIKE $1 
            LIMIT 1
        `;
        const result = await db.query(query, [code.trim()]);

        if (result.rows.length > 0) {
            res.json({ success: true, product: result.rows[0] });
        } else {
            res.json({ success: false, message: 'Producto no encontrado' });
        }
    } catch (err) {
        console.error('Error al buscar producto por código en API:', err);
        res.status(500).json({ success: false, message: 'Error interno' });
    }
};

exports.actualizarDescuentoSesion = async (req, res) => {
    const { discount_percentage } = req.body;

    try {
        const nuevoDescuento = parseFloat(discount_percentage) || 0;

        // Actualizamos la tabla global en la base de datos
        await db.query(
            'UPDATE settings SET default_discount = $1 WHERE id = 1',
            [nuevoDescuento]
        );

        return res.json({ success: true });
    } catch (error) {
        console.error('Error al actualizar el descuento global en la BD:', error);
        res.status(500).json({ success: false, message: 'Error interno' });
    }
};