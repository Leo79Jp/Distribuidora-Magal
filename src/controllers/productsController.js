const db = require('../config/db');
const xlsx = require('xlsx');

let tempExcelBuffer = null;

exports.getProductsList = async (req, res) => {
    try {
        const search = req.query.search || '';
        let query = `
            SELECT 
                p.id, 
                p.product_code, 
                p.product_name, 
                p.brand, 
                p.price, 
                p.category, 
                p.updated_at,
                COALESCE(i.image_url, '') AS image_url
            FROM products p
            LEFT JOIN product_images i ON p.product_code = i.product_code
        `;
        let queryParams = [];

        if (search.trim() !== '') {
            query += ` WHERE p.product_name ILIKE $1 OR p.product_code ILIKE $1 OR p.brand ILIKE $1 `;
            queryParams.push(`%${search}%`);
        }

        query += ` ORDER BY NULLIF(regexp_replace(p.category, '[^0-9]', '', 'g'), '')::integer ASC, p.product_name ASC;`;
        
        const result = await db.query(query, queryParams);

        res.render('products/list', {
            products: result.rows,
            user: req.session.user,
            search: search
        });
    } catch (err) {
        console.error('Error al obtener la lista de productos:', err);
        res.status(500).send('Error interno del servidor');
    }
};

exports.getImportView = (req, res) => {
    res.render('products/import', { user: req.session.user, message: null, error: null });
};

exports.postUploadForConfig = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).render('products/import', { user: req.session.user, message: null, error: 'Sube un archivo Excel.' });
        }

        tempExcelBuffer = req.file.buffer;
        const workbook = xlsx.read(tempExcelBuffer, { type: 'buffer' });
        
        // FILTRAR: Ignorar la hoja llamada "ayuda" (sin importar mayúsculas/minúsculas)
        const sheets = workbook.SheetNames.filter(name => name.toLowerCase().trim() !== 'ayuda');

        const configResult = await db.query('SELECT * FROM sheet_mappings');
        const existingConfigs = {};
        configResult.rows.forEach(row => {
            existingConfigs[row.sheet_name] = row;
        });

        res.render('products/config', {
            user: req.session.user,
            fileName: req.file.originalname,
            sheets: sheets,
            existingConfigs: existingConfigs
        });
    } catch (err) {
        console.error('Error al leer hojas:', err);
        res.status(500).send('Error interno del servidor');
    }
};

exports.postSaveConfigAndImport = async (req, res) => {
    try {
        const { mappings } = req.body;
        if (!tempExcelBuffer) {
            return res.status(400).send('El archivo expiró de la memoria. Súbelo nuevamente.');
        }

        // Guardar o actualizar los mapeos en la base de datos
        for (const key in mappings) {
            const map = mappings[key];
            const queryMap = `
                INSERT INTO sheet_mappings (sheet_name, col_code, col_name, col_brand, col_price)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (sheet_name) 
                DO UPDATE SET col_code = $2, col_name = $3, col_brand = $4, col_price = $5, updated_at = CURRENT_TIMESTAMP;
            `;
            await db.query(queryMap, [
                map.sheet_name, 
                parseInt(map.col_code), 
                parseInt(map.col_name), 
                parseInt(map.col_brand), 
                parseInt(map.col_price)
            ]);
        }

        const workbook = xlsx.read(tempExcelBuffer, { type: 'buffer' });
        let totalImported = 0;

        // Limpiar productos viejos para reinsertar la lista completa limpia
        await db.query('DELETE FROM products');

        for (const sheetName of workbook.SheetNames) {
            if (sheetName.toLowerCase().trim() === 'ayuda') continue;

            const sheet = workbook.Sheets[sheetName];
            const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
            if (rows.length === 0) continue;

            const configRes = await db.query('SELECT * FROM sheet_mappings WHERE sheet_name = $1', [sheetName]);
            if (configRes.rows.length === 0) continue;

            const config = configRes.rows[0];
            console.log(`--- Procesando Hoja: ${sheetName} | Config: Code=${config.col_code}, Name=${config.col_name}, Price=${config.col_price} ---`);

            let itemsInSheet = 0;

// RECORRER TODA LA HOJA DESDE LA FILA 0 HASTA EL FINAL
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                if (!row || row.length === 0) continue;

                // Uso seguro de índices
                const codeIdx = Number.isInteger(config.col_code) ? config.col_code : parseInt(config.col_code);
                const nameIdx = Number.isInteger(config.col_name) ? config.col_name : parseInt(config.col_name);
                const brandIdx = Number.isInteger(config.col_brand) ? config.col_brand : parseInt(config.col_brand);
                const priceIdx = Number.isInteger(config.col_price) ? config.col_price : parseInt(config.col_price);

                let rawCode = row[codeIdx];
                let rawName = row[nameIdx];
                let rawBrand = brandIdx !== -1 ? row[brandIdx] : null;
                let rawPrice = row[priceIdx];

                const code = (rawCode !== undefined && rawCode !== null && String(rawCode).trim() !== '') ? String(rawCode).trim() : '';
                const name = (rawName !== undefined && rawName !== null && String(rawName).trim() !== '') ? String(rawName).trim() : '';
                const brand = (rawBrand !== undefined && rawBrand !== null && String(rawBrand).trim() !== '') ? String(rawBrand).trim() : 'Genérica';
                
                // Limpieza avanzada de precios (ej: "$12,000 " -> 12000, "$-" -> 0)
                let price = 0;
                if (rawPrice !== undefined && rawPrice !== null) {
                    const priceStr = String(rawPrice).replace(/[^0-9.-]+/g,""); // Remueve $, letras, espacios, comas
                    if (priceStr !== '' && !isNaN(priceStr)) {
                        price = parseFloat(priceStr);
                    }
                }

                const nameLower = name.toLowerCase();
                const codeLower = code.toLowerCase();

                // 1. FILTRAR ENCABEZADOS DE COLUMNA REPETIDOS
                if (
                    nameLower.includes('cód') || nameLower.includes('codigo') || 
                    nameLower.includes('artículo') || nameLower.includes('articulo') || 
                    nameLower.includes('descripción') || nameLower.includes('descripcion') || 
                    nameLower.includes('precio') || nameLower.includes('marca') ||
                    nameLower.includes('caja') ||
                    codeLower.includes('cód') || codeLower.includes('codigo')
                ) {
                    continue; 
                }

                // 2. FILTRAR TÍTULOS SUPERIORES Y SUBTÍTULOS DE SECCIÓN (ej: "VALVULAS PARA CANILLAS", "Valvulas de bronce con goma")
                // Si la fila tiene texto largo en la columna de código o nombre que no parece un código de producto real:
                if (codeLower.includes('valvulas') || codeLower.includes('roberto') || codeLower.includes('cel') || codeLower.includes('/2018')) {
                    continue;
                }
                // Si el nombre o código está vacío
                if (!code && !name) continue;

                // Evitar que líneas sueltas que son títulos de categoría se guarden como productos
                if (name === 'Valvulas de bronce con goma' || name === 'Valvulas de bronce con cuero' || code.includes('VALVULAS')) {
                    continue;
                }

                const insertQuery = `
                    INSERT INTO products (product_code, product_name, brand, price, category)
                    VALUES ($1, $2, $3, $4, $5)
                `;
                
                await db.query(insertQuery, [
                    code || 'SIN-COD', 
                    name || 'Artículo sin descripción', 
                    brand, 
                    price, 
                    sheetName
                ]);
                totalImported++;
                itemsInSheet++;
            }
            console.log(`-> Hoja ${sheetName}: Se importaron ${itemsInSheet} productos.`);
        }

        tempExcelBuffer = null;

        res.render('products/import', {
            user: req.session.user,
            message: `¡Importación completada! Se guardaron ${totalImported} artículos en total.`,
            error: null
        });

    } catch (err) {
        console.error('Error al importar con configuración:', err);
        res.status(500).send('Error interno al procesar la importación.');
    }
};
// Ruta para buscar un producto por su código exacto y devolverlo en formato JSON
exports.getProductByCode = async (req, res) => {
    try {
        const { code } = req.params;
        const query = `SELECT product_code, product_name, price FROM products WHERE product_code ILIKE $1 LIMIT 1`;
        const result = await db.query(query, [code.trim()]);

        if (result.rows.length > 0) {
            res.json({ success: true, product: result.rows[0] });
        } else {
            res.json({ success: false, message: 'Producto no encontrado' });
        }
    } catch (err) {
        console.error('Error al buscar producto por código:', err);
        res.status(500).json({ success: false, message: 'Error en el servidor' });
    }
};