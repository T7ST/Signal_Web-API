var database = require("../database/config");
var mysql = require("mysql2");
var q = mysql.escape;

function listar() {
  return database.executar(
    `SELECT idcargos, titulo, descricao FROM cargos ORDER BY titulo;`
  );
}

function criar(titulo, descricao) {
  return database.executar(
    `INSERT INTO cargos (titulo, descricao) VALUES (${q(titulo)}, ${q(descricao)});`
  );
}

function atualizar(id, titulo, descricao) {
  return database.executar(
    `UPDATE cargos SET titulo = ${q(titulo)}, descricao = ${q(descricao)} WHERE idcargos = ${Number(id)};`
  );
}

async function excluir(id) {
  id = Number(id);
  var usuarios = await database.executar(
    `SELECT COUNT(*) AS total FROM usuario WHERE fkcargo = ${id};`
  );
  if (usuarios[0].total > 0) {
    var erro = new Error("Cargo com usuários vinculados");
    erro.code = "CARGO_COM_USUARIOS";
    throw erro;
  }
  return database.executar(`DELETE FROM cargos WHERE idcargos = ${id};`);
}

module.exports = { listar, criar, atualizar, excluir };
