# 📦 Distribuidora Magal - Sistema de Gestión y Facturación

Sistema web desarrollado para la gestión integral de clientes, control de inventario/productos, emisión de comprobantes (facturas) y administración de usuarios con autenticación segura y envío de correos automatizados.

---

## 🚀 Tecnologías Utilizadas

* **Backend:** Node.js, Express
* **Base de Datos:** PostgreSQL
* **Motor de Plantillas:** EJS
* **Autenticación y Seguridad:** Bcrypt (hashing de contraseñas), Express-Session, Crypto (tokens de activación)
* **Envío de Correos:** Nodemailer (SMTP de Gmail con Contraseñas de Aplicación)
* **Procesamiento de Archivos:** Librerías de manejo de Excel para importación masiva de productos por hojas.

---

## 🛠️ Características Principales

1. **Gestión de Autenticación y Usuarios (Admin):**
   * Creación de nuevos usuarios administradores o empleados desde el panel.
   * Envío automático de un enlace de activación por correo electrónico (con tokens de un solo uso válidos por 24 horas).
   * Restablecimiento y establecimiento seguro de contraseñas de primer uso cifradas con Bcrypt.

2. **Facturación y Comprobantes:**
   * Creación de nuevas facturas calculando subtotales, ítems, descuentos y totales.
   * Histórico completo de facturas emitidas con **filtros avanzados** por cliente y opciones de ordenamiento (por ID o por fecha).
   * Vista de detalle de cada factura lista para visualizar.

3. **Importación Masiva (Excel):**
   * Carga de archivos de Excel con múltiples hojas (soporte para archivos extensos mediante una interfaz optimizada con acordeones colapsables).
   * Configuración y mapeo de columnas por cada hoja de forma dinámica.

---

