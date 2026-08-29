const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middlewares/authMiddleware'); // <-- Importas tu middleware tal cual lo tienes

// --- Rutas Públicas ---
router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);
router.get('/logout', authController.logout);

// --- Rutas Protegidas (Solo accesibles si estás logueado) ---
router.get('/register', isAuthenticated, authController.getRegister);
router.post('/register', isAuthenticated, authController.postRegister);

router.get('/activar/:token', authController.getActivar);
router.post('/activar/:token', authController.postActivar);
module.exports = router;