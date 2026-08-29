const express = require('express');
const router = express.Router();
const productsController = require('../controllers/productsController');
const { isAuthenticated } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');


router.get('/', isAuthenticated, productsController.getProductsList);
router.get('/importar', isAuthenticated, productsController.getImportView);

// Paso 1: Recibe el archivo y muestra la pantalla para configurar columnas por hoja
router.post('/configurar-hojas', isAuthenticated, upload.single('excelFile'), productsController.postUploadForConfig);

// Paso 2: Guarda la configuración en la base de datos y ejecuta la importación final
router.post('/guardar-config', isAuthenticated, productsController.postSaveConfigAndImport);
router.get('/api/producto/:code', productsController.getProductByCode);
module.exports = router;