const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuariosController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.get('/gestion', isAuthenticated, usuariosController.getGestionUsuarios);

// Nuevas rutas de edición
router.get('/editar/:id', isAuthenticated, usuariosController.getEditarUsuario);
router.post('/editar/:id', isAuthenticated, usuariosController.postEditarUsuario);

router.post('/eliminar/:id', isAuthenticated, usuariosController.eliminarUsuario);

module.exports = router;