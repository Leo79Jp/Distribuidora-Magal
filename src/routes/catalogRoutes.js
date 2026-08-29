const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/catalogController');

// Ruta principal del catálogo
router.get('/', catalogController.getCatalogView);

// Dentro de src/routes/catalogRoutes.js
router.get('/excel', catalogController.exportExcel);
router.get('/pdf', catalogController.exportPdf);
// Endpoints (APIs) para el funcionamiento interno del catálogo
router.post('/api/login', catalogController.postVerifyPassword);
router.get('/api/productos', catalogController.getProductsApi);
router.get('/api/config-precios', catalogController.getConfigApi);


module.exports = router;