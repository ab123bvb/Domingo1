const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Guardaremos todo lo nuevo en 'uploads/varios'
const uploadPath = path.join(__dirname, "..", "uploads", "varios");

// Crear carpeta si no existe
if (!fs.existsSync(uploadPath)) {
    console.log("Carpeta 'varios' no existía, creando...");
    fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // Limpiamos nombre y agregamos fecha
        const cleanName = file.originalname.replace(/\s+/g, '_');
        const uniqueName = Date.now() + "-" + cleanName;
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
        return cb(new Error("Solo imágenes (JPG, PNG, WEBP)"), false);
    }
    cb(null, true);
};

module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});