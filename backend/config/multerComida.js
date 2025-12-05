const multer = require("multer");
const path = require("path");
const fs = require("fs");

// RUTA ABSOLUTA
const uploadPath = path.join(__dirname, "..", "uploads", "comidas");

// Crear carpeta si no existe
if (!fs.existsSync(uploadPath)) {
    console.log("Carpeta no existía, creando:", uploadPath);
    fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        console.log("MULTER usando carpeta:", uploadPath);
        cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" + file.originalname;
        cb(null, uniqueName);
    }
});

// Validación de tipo
const fileFilter = (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg"];

    if (!allowed.includes(file.mimetype)) {
        return cb(new Error("Formato inválido. Solo PNG o JPG"), false);
    }

    cb(null, true);
};

module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});
