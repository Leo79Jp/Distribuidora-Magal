const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Rutas protegidas de Clientes
router.get('/', isAuthenticated, clientController.getClients);
router.post('/add', isAuthenticated, clientController.postClient);

// NUEVAS RUTAS PARA EDITAR Y ELIMINAR
router.get('/edit/:id', isAuthenticated, clientController.getEditClient);
router.post('/edit/:id', isAuthenticated, clientController.postEditClient);
router.post('/delete/:id', isAuthenticated, clientController.deleteClient);

module.exports = router;