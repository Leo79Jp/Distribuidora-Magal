// Mostrar el Dashboard principal protegido
exports.getIndex = (req, res) => {
    res.render('dashboard', { 
        user: req.session.user || { username: 'Leo' } 
    });
};