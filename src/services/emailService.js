const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: true, // true para puerto 465
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

exports.sendUserWelcomeEmail = async (toEmail, userName, tempPassword, systemLink) => {
    const mailOptions = {
        from: `"Sistema de Facturación" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: 'Acceso habilitado al Sistema de Gestión',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
                <h2 style="color: #007bff;">¡Hola, ${userName}!</h2>
                <p>Se ha creado una cuenta para ti en el Sistema de Gestión.</p>
                <p>A continuación, te compartimos tus datos de acceso:</p>
                
                <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin: 20px 0;">
                    <p style="margin: 5px 0;"><strong>Usuario / Email:</strong> ${toEmail}</p>
                    <p style="margin: 5px 0;"><strong>Contraseña temporal:</strong> <code style="background: #e9ecef; padding: 2px 6px; border-radius: 4px;">${tempPassword}</code></p>
                </div>

                <p>Puedes ingresar al sistema haciendo clic en el siguiente enlace:</p>
                <p style="text-align: center; margin: 30px 0;">
                    <a href="${systemLink}" style="background: #28a745; color: white; text-decoration: none; padding: 12px 25px; border-radius: 6px; font-weight: bold; display: inline-block;">Ingresar al Sistema</a>
                </p>
                
                <p style="font-size: 12px; color: #888;">Te recomendamos cambiar tu contraseña una vez que ingreses por primera vez.</p>
            </div>
        `
    };

    return await transporter.sendMail(mailOptions);
};