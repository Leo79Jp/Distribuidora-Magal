

const db = require('../config/db');
// Importar el controlador de imágenes para leer la configuración de precios
const imageController = require('./imageController'); 
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
// 1. Mostrar la vista del catálogo
exports.getCatalogView = async (req, res) => {
    try {
        const result = await db.query('SELECT show_prices FROM settings WHERE id = 1');
        const mostrarPrecios = result.rows.length > 0 ? result.rows[0].show_prices : true;
        
        res.render('catalog/index', { 
            user: null, 
            mostrarPrecios: Boolean(mostrarPrecios)
        });
    } catch (err) {
        console.error('Error al cargar la vista del catálogo:', err);
        res.render('catalog/index', { user: null, mostrarPrecios: true });
    }
};
// 2. API para validar la contraseña compartida
exports.postVerifyPassword = (req, res) => {
    const { password } = req.body;
    if (password === process.env.CATALOGO_PASSWORD) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: 'Contraseña incorrecta' });
    }
};

// 3. API para obtener los productos directamente de PostgreSQL con sus imágenes
exports.getProductsApi = async (req, res) => {
    try {
        const query = `
            SELECT 
                p.product_code AS "Codigo", 
                p.product_name AS "Descripcion", 
                p.price AS "Precio", 
                p.category AS "Categoria",
                p.brand AS "Marca",
                COALESCE(i.image_url, '') AS "ImagenURL"
            FROM products p
            LEFT JOIN product_images i ON p.product_code = i.product_code
            ORDER BY NULLIF(regexp_replace(p.category, '[^0-9]', '', 'g'), '')::integer ASC;
        `;
        
        const result = await db.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error('Error al obtener productos para el catálogo:', err);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};

// NUEVA API para que el catálogo consulte si debe mostrar los precios
exports.getConfigApi = async (req, res) => {
    try {
        const result = await db.query('SELECT show_prices FROM settings WHERE id = 1');
        const mostrarPrecios = result.rows.length > 0 ? result.rows[0].show_prices : true;
        res.json({ mostrarPrecios: Boolean(mostrarPrecios) });
    } catch (err) {
        console.error('Error en API de config:', err);
        res.json({ mostrarPrecios: true });
    }
};



// 4. API para exportar el Excel (Listado Sábana)
exports.exportExcel = async (req, res) => {
    try {
        const query = `
            SELECT 
                p.product_code AS "Codigo", 
                p.product_name AS "Descripcion", 
                p.brand AS "Marca",
                p.price AS "Precio"
            FROM products p
            ORDER BY NULLIF(regexp_replace(p.category, '[^0-9]', '', 'g'), '')::integer ASC;
        `;
        const result = await db.query(query);
        const productos = result.rows;

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Catalogo');

        // Definir columnas
        sheet.columns = [
            { header: 'Codigo', key: 'Codigo', width: 15 },
            { header: 'Descripcion', key: 'Descripcion', width: 40 },
            { header: 'Marca', key: 'Marca', width: 20 },
            { header: 'Precio', key: 'Precio', width: 15 }
        ];

        // Estilo para la cabecera
        sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
        sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '2C3E50' } };

        // Agregar filas
        productos.forEach(prod => {
            sheet.addRow({
                Codigo: prod.Codigo,
                Descripcion: prod.Descripcion,
                Marca: prod.Marca || '',
                Precio: Number(prod.Precio) || 0
            });
        });

        // Formato numérico para la columna de precios
        sheet.getColumn('Precio').numFmt = '"$"#,##0.00';

        // Fecha actual para el nombre del archivo
        const fechaActual = new Date().toISOString().split('T')[0];
        const nombreArchivo = `Catalogo Magal - ${fechaActual}.xlsx`;

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error('Error al generar Excel:', err);
        res.status(500).json({ error: 'Error al generar el archivo Excel' });
    }
};

exports.exportPdf = async (req, res) => {
    try {
        const query = `
            SELECT 
                p.product_code AS "Codigo", 
                p.product_name AS "Descripcion", 
                p.brand AS "Marca",
                p.price AS "Precio"
            FROM products p
            ORDER BY NULLIF(regexp_replace(p.category, '[^0-9]', '', 'g'), '')::integer ASC;
        `;
        const result = await db.query(query);
        const productos = result.rows;

        const doc = new PDFDocument({ size: 'A4', margin: 0 });
        
        const fechaActual = new Date().toLocaleDateString('es-AR');
        const nombreArchivo = `Catalogo_Magal_${new Date().toISOString().split('T')[0]}.pdf`;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
        doc.pipe(res);

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        let pageNumber = 1;
        
        // CORREGIDO: Cambiado de 100 a 110 para dar espacio libre debajo de los th
        let y = 110; 
        const limiteInferior = pageHeight - 60;

        const configurarPagina = (num) => {
            // 1. Header
            const rutaLogo = path.join(__dirname, '../../public/img/Logo_Magal_circulo_maximo.png');
            if (fs.existsSync(rutaLogo)) {
                doc.image(rutaLogo, 30, 20, { width: 40, height: 40 });
            }
            doc.fontSize(16).fillColor('#2C3E50').text('Catálogo Magal', 0, 30, { align: 'center' });
            doc.fontSize(10).fillColor('#555555').text(fechaActual, 0, 35, { align: 'right', width: pageWidth - 30 });
            doc.moveTo(30, 70).lineTo(pageWidth - 30, 70).strokeColor('#BDC3C7').stroke();

            // 2. Footer
            doc.fontSize(9).fillColor('#777777').text(`Página ${num}`, 0, pageHeight - 25, { align: 'center' });

            // 3. Encabezados de tabla (ocupan de Y=85 hasta Y=105)
            doc.rect(30, 85, pageWidth - 60, 20).fill('#2C3E50');
            doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold');
            doc.text('Código', 40, 90);
            doc.text('Descripción', 125, 90);
            doc.text('Marca', 365, 90);
            doc.text('Precio', pageWidth - 100, 90, { width: 70, align: 'right' });
            doc.font('Helvetica');
        };

        // --- INICIALIZACIÓN ---
        configurarPagina(pageNumber);

        // --- BUCLE ---
        productos.forEach((prod, index) => {
            if (y > limiteInferior) {
                doc.addPage();
                pageNumber++;
                y = 110; // Resetear Y al mismo espacio seguro en nuevas páginas
                configurarPagina(pageNumber);
            }

            // Dibujar fila
            doc.fillColor('#333333').fontSize(9);
            const precio = Number(prod.Precio || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

            doc.text(prod.Codigo || '', 40, y);
            doc.text(prod.Descripcion || '', 125, y, { width: 230 });
            doc.text(prod.Marca || '', 365, y);
            doc.text(precio, pageWidth - 100, y, { width: 70, align: 'right' });

            y += 20; // Espaciado entre filas
        });

        doc.end();
    } catch (err) {
        console.error('Error al generar PDF:', err);
        if (!res.headersSent) res.status(500).json({ error: 'Error al generar PDF' });
    }
};