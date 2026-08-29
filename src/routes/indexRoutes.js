const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middlewares/authMiddleware');
const indexController = require('../controllers/indexController');

// Ruta principal (Dashboard) protegida por el middleware y gestionada por el controlador
router.get('/', isAuthenticated, indexController.getIndex);

// Futuras rutas protegidas de la distribuidora irán aquí:
// router.get('/clientes', isAuthenticated, clienteController.getClientes);
// router.get('/productos', isAuthenticated, productoController.getProductos);

module.exports = router;