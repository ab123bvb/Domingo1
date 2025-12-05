const express = require("express");
const router = express.Router();

const CategoriaController = require("../controllers/CategoriaController");

// Listar categorías
router.get("/listar", CategoriaController.listarCategorias);

module.exports = router;
