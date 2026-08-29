const express = require('express');
const router = express.Router();
const invoicesController = require('../controllers/invoicesController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.get('/nueva', isAuthenticated, invoicesController.getNewInvoice);
router.post('/nueva', isAuthenticated, invoicesController.postNewInvoice);
router.get('/historial', isAuthenticated, invoicesController.getInvoiceHistory);
router.get('/ver/:id', isAuthenticated, invoicesController.getInvoiceDetail);
router.get('/api/producto/:code', invoicesController.getProductByCode);


// Asegúrate de que invoicesController.actualizarDescuentoSesion esté bien escrito
router.post('/api/actualizar-descuento', isAuthenticated, invoicesController.actualizarDescuentoSesion);
module.exports = router;