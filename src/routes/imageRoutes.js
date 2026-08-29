const express = require('express');
const router = express.Router();
const imageController = require('../controllers/imageController');

router.get('/admin/imagenes', imageController.getAdminImagesView);
router.post('/admin/imagenes', imageController.postSaveImage);

// NUEVA RUTA para alternar la visibilidad de los precios
router.post('/admin/config-precios', imageController.postTogglePrecios);

module.exports = router;