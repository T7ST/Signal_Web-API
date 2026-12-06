var model = require("../models/cargoAdminModel");

function tratarErro(res) {
  return function (erro) {
    if (erro.code === "CARGO_COM_USUARIOS" || erro.code === "ER_ROW_IS_REFERENCED_2")
      return res.status(409).send("Não dá para excluir: o cargo tem usuários vinculados.");
    console.log(erro);
    res.status(500).send(erro.sqlMessage || "Erro no servidor.");
  };
}

function validarId(id) {
  var numero = Number(id);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

function validarCampos(req, res) {
  var corpo = req.body || {};
  var titulo = String(corpo.titulo || "").trim();
  var descricao = String(corpo.descricao || "").trim();
  if (!titulo || titulo.length > 45) {
    res.status(400).send("Informe um título com até 45 caracteres.");
    return null;
  }
  if (descricao.length > 100) {
    res.status(400).send("A descrição pode ter no máximo 100 caracteres.");
    return null;
  }
  return { titulo, descricao };
}

function listar(req, res) {
  model.listar().then((cargos) => res.status(200).json(cargos)).catch(tratarErro(res));
}

function criar(req, res) {
  var campos = validarCampos(req, res);
  if (!campos) return;
  model.criar(campos.titulo, campos.descricao)
    .then((resultado) => res.status(201).json({ idcargos: resultado.insertId }))
    .catch(tratarErro(res));
}

function atualizar(req, res) {
  var id = validarId(req.params.id);
  if (!id) return res.status(400).send("Identificador de cargo inválido.");
  var campos = validarCampos(req, res);
  if (!campos) return;
  model.atualizar(id, campos.titulo, campos.descricao)
    .then(() => res.status(200).json({ ok: true }))
    .catch(tratarErro(res));
}

function excluir(req, res) {
  var id = validarId(req.params.id);
  if (!id) return res.status(400).send("Identificador de cargo inválido.");
  model.excluir(id)
    .then(() => res.status(200).json({ ok: true }))
    .catch(tratarErro(res));
}

module.exports = { listar, criar, atualizar, excluir };
