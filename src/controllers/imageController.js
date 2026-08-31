const db = require('../config/db');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Definir la ruta de la carpeta de destino
const uploadDir = path.join(__dirname, '../../public/images/productos');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuración de multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const codigoLimpio = req.body && req.body.product_code 
            ? req.body.product_code.trim().replace(/[^a-zA-Z0-9-_]/g, '_') 
            : Date.now();
        const ext = path.extname(file.originalname);
        cb(null, `${codigoLimpio}${ext}`);
    }
});

const upload = multer({ storage: storage });

// Función auxiliar para obtener la configuración desde la BD (para que la lea el catálogo público)
exports.obtenerConfigCatalogo = async () => {
    try {
        const result = await db.query('SELECT show_prices FROM settings WHERE id = 1');
        if (result.rows.length > 0) {
            return { mostrarPrecios: result.rows[0].show_prices };
        }
        return { mostrarPrecios: true };
    } catch (error) {
        console.error('Error al obtener configuración del catálogo:', error);
        return { mostrarPrecios: true };
    }
};

// 1. Mostrar la vista del panel para administrar imágenes y precios
exports.getAdminImagesView = async (req, res) => {
    try {
        const result = await db.query('SELECT show_prices FROM settings WHERE id = 1');
        const mostrarPrecios = result.rows.length > 0 ? result.rows[0].show_prices : true;

        res.render('products/admin-images', { 
            user: req.session.user, 
            message: null, 
            error: null,
            mostrarPrecios: mostrarPrecios 
        });
    } catch (err) {
        console.error('Error al cargar la vista de administración:', err);
        res.status(500).send('Error interno del servidor');
    }
};

// 1.1 Procesar el cambio del switch de precios y guardarlo en la BD
exports.postTogglePrecios = async (req, res) => {
    try {
        // Evaluamos de forma segura si viene marcado de cualquier forma posible
        const mostrarPrecios = req.body.mostrarPrecios === 'on' || req.body.mostrarPrecios === 'true' || req.body.mostrarPrecios === '1';

        // Actualizamos en la base de datos de manera explícita con un booleano (true/false)
        await db.query('UPDATE settings SET show_prices = $1 WHERE id = 1', [mostrarPrecios]);

        res.render('products/admin-images', { 
            user: req.session.user, 
            message: '¡Configuración de precios actualizada correctamente!', 
            error: null,
            mostrarPrecios: mostrarPrecios 
        });
    } catch (err) {
        console.error('Error al actualizar precios:', err);
        res.render('products/admin-images', { 
            user: req.session.user, 
            message: null, 
            error: 'Error al actualizar la configuración.',
            mostrarPrecios: false 
        });
    }
};

// 2. Procesar y guardar la imagen
exports.postSaveImage = [
    upload.single('image_file'),
    async (req, res) => {
        try {
            const { product_code, image_url_text } = req.body;

            // Consultar el estado actual de precios para mantenerlo al renderizar la vista si hay error
            const configRes = await db.query('SELECT show_prices FROM settings WHERE id = 1');
            const mostrarPrecios = configRes.rows.length > 0 ? configRes.rows[0].show_prices : true;

            if (!product_code || product_code.trim() === '') {
                return res.status(400).render('products/admin-images', {
                    user: req.session.user,
                    message: null,
                    error: 'El código de producto es obligatorio.',
                    mostrarPrecios: mostrarPrecios
                });
            }

            let finalImageUrl = '';

            if (req.file) {
                finalImageUrl = `/images/productos/${req.file.filename}`;
            } else if (image_url_text && image_url_text.trim() !== '') {
                finalImageUrl = image_url_text.trim();
            } else {
                return res.status(400).render('products/admin-images', {
                    user: req.session.user,
                    message: null,
                    error: 'Debes seleccionar un archivo o ingresar una URL.',
                    mostrarPrecios: mostrarPrecios
                });
            }

            const query = `
                INSERT INTO product_images (product_code, image_url)
                VALUES ($1, $2)
                ON CONFLICT (product_code) 
                DO UPDATE SET image_url = EXCLUDED.image_url;
            `;

            await db.query(query, [product_code.trim(), finalImageUrl]);

            res.render('products/admin-images', {
                user: req.session.user,
                message: `¡Imagen guardada correctamente para el código: ${product_code}!`,
                error: null,
                mostrarPrecios: mostrarPrecios
            });

        } catch (err) {
            console.error('Error al guardar la imagen:', err);
            const configRes = await db.query('SELECT show_prices FROM settings WHERE id = 1').catch(() => ({ rows: [{ show_prices: true }] }));
            const mostrarPrecios = configRes.rows[0]?.show_prices ?? true;

            res.status(500).render('products/admin-images', {
                user: req.session.user,
                message: null,
                error: 'Error interno del servidor al guardar la imagen.',
                mostrarPrecios: mostrarPrecios
            });
        }
    }
];