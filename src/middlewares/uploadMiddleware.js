const multer = require('multer');

// Configurar multer para almacenar el archivo en memoria (Buffer)
const storage = multer.memoryStorage();

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        // Validar que sea un archivo Excel
        if (
            file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
            file.mimetype === 'application/vnd.ms-excel' ||
            file.originalname.endsWith('.xlsx') ||
            file.originalname.endsWith('.xls')
        ) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos Excel (.xlsx o .xls)'), false);
        }
    }
});

module.exports = upload;