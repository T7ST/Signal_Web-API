var express = require("express");
var router = express.Router();
var crypto = require("crypto");
var fs = require("fs");
var multer = require("multer");
var path = require("path");

var usuarioController = require("../controllers/usuarioController");

var diretorioFotosPerfil = path.join(__dirname, "../../public/uploads/perfil");
fs.mkdirSync(diretorioFotosPerfil, { recursive: true });

var extensoesImagem = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
};

var uploadFotoPerfil = multer({
    storage: multer.diskStorage({
        destination: diretorioFotosPerfil,
        filename: function (req, file, callback) {
            callback(null, crypto.randomBytes(16).toString("hex") + extensoesImagem[file.mimetype]);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (req, file, callback) {
        if (!extensoesImagem[file.mimetype]) {
            var erroFormato = new Error("Formato inválido. Envie uma imagem JPG, PNG ou WEBP.");
            erroFormato.status = 400;
            return callback(erroFormato);
        }
        callback(null, true);
    }
}).single("fotoPerfil");

function tratarUploadFotoPerfil(req, res, next) {
    uploadFotoPerfil(req, res, function (erro) {
        if (!erro) {
            return next();
        }

        var limiteExcedido = erro instanceof multer.MulterError && erro.code === "LIMIT_FILE_SIZE";
        var status = erro.status || (erro instanceof multer.MulterError ? 400 : 500);
        return res.status(limiteExcedido ? 413 : status).json({
            mensagem: limiteExcedido
                ? "A imagem deve ter no máximo 5 MB."
                : status === 500
                    ? "Não foi possível processar o upload da imagem."
                    : erro.message
        });
    });
}

//Recebendo os dados do html e direcionando para a função cadastrar de usuarioController.js
router.get("/listar", function (req, res) {
    usuarioController.listarTodos(req, res);
});

router.post("/cadastrar", function (req, res) {
    usuarioController.cadastrar(req, res);
})

router.post("/autenticar", function (req, res) {
    usuarioController.autenticar(req, res);
});

router.get("/:id/:fkEmpresa", function (req, res) {
    usuarioController.buscar(req, res);
});

router.put("/:id/:fkEmpresa/foto-perfil", tratarUploadFotoPerfil, function (req, res) {
    usuarioController.atualizarFotoPerfil(req, res);
});

router.put("/excluir/:id/:fkEmpresa", function (req, res) {
    usuarioController.excluir(req, res);
});

router.put("/ativar/:id/:fkEmpresa", function (req, res) {
    usuarioController.ativar(req, res);
});

router.put("/vincular/:id/:fkEmpresa", function (req, res) {
    usuarioController.vincularCargo(req, res);
});

router.put("/:id/:fkEmpresa", function (req, res) {
    usuarioController.atualizar(req, res);
});

router.put("/senha/:id/:fkEmpresa", function (req, res) {
    usuarioController.atualizarSenha(req, res);
});
router.put("/notificacao/:idUsuario/:fkEmpresa", function (req, res) {
    usuarioController.atualizarPreferencia(req, res);
});
module.exports = router;