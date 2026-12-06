var database = require("../database/config");

function listarTodos() {
  var instrucaoSql = `
    SELECT u.idUsuario, u.fkEmpresa, u.fkcargo, u.nome, u.email, u.ativo,
           e.nome AS empresa, c.titulo AS cargo
    FROM usuario u
    JOIN empresa e ON e.idEmpresa = u.fkEmpresa
    LEFT JOIN cargos c ON c.idcargos = u.fkcargo
    ORDER BY u.nome;
  `;
  return database.executar(instrucaoSql);
}

function autenticar(email, senha) {
  console.log("ACESSEI O USUARIO MODEL - function autenticar():", email);

  var instrucaoSql = `
    SELECT idUsuario, fkEmpresa, nome, email
    FROM usuario
    WHERE email = '${email}' AND senha = '${senha}' AND ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

async function cadastrar(nome, email, senha, fkEmpresa) {
  console.log("ACESSEI O USUARIO MODEL - function cadastrar():", nome, email, fkEmpresa);

  var resPref = await database.executar(
    `INSERT INTO preferencias (notificacaoSlack) VALUES (FALSE);`
  );
  var idPref = resPref.insertId;

  var instrucaoSql = `
    INSERT INTO usuario (nome, email, senha, fkEmpresa, fkpreferencias, fkcargo, ativo)
    VALUES ('${nome}', '${email}', '${senha}', ${fkEmpresa}, ${idPref}, 1, 1);
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function buscarUm(id, fkEmpresa) {
  console.log("ACESSEI O USUARIO MODEL - function buscarUm():", id);

  var instrucaoSql = `
    SELECT u.idUsuario, u.nome, u.email, u.fkEmpresa, u.fotoPerfil,
           p.notificacaoSlack, c.titulo AS cargo
    FROM usuario u
    LEFT JOIN preferencias p ON p.idpreferencias = u.fkpreferencias
    LEFT JOIN cargos c ON c.idcargos = u.fkcargo
    WHERE u.idUsuario = ${id}
    AND u.fkEmpresa = ${fkEmpresa}
    AND u.ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function excluir(id, fkEmpresa) {
  console.log("ACESSEI O USUARIO MODEL - function excluir():", id, fkEmpresa);

  var instrucaoSql = `
    UPDATE usuario
    SET ativo = 0
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa}
    AND ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function ativar(id, fkEmpresa) {
  var instrucaoSql = `
    UPDATE usuario
    SET ativo = 1
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa};
  `;
  return database.executar(instrucaoSql);
}

function vincularCargo(id, fkEmpresa, cargoId) {
  var instrucaoSql = `
    UPDATE usuario
    SET fkcargo = ${cargoId}
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa};
  `;
  return database.executar(instrucaoSql);
}

function atualizar(id, fkEmpresa, nome, email) {
  var instrucaoSql = `
    UPDATE usuario
    SET nome = '${nome}',
        email = '${email}'
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa}
    AND ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function atualizarFotoPerfil(id, fkEmpresa, fotoPerfil) {
  var instrucaoSql = `
    UPDATE usuario
    SET fotoPerfil = '${fotoPerfil}'
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa}
    AND ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function atualizarSenha(id, fkEmpresa, senhaAtual, novaSenha) {
  var instrucaoSql = `
    UPDATE usuario
    SET senha = '${novaSenha}'
    WHERE idUsuario = ${id}
    AND fkEmpresa = ${fkEmpresa}
    AND senha = '${senhaAtual}'
    AND ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

function atualizarPreferencia(id, fkEmpresa, notificacaoSlack) {
  var instrucaoSql = `
    UPDATE preferencias p
    JOIN usuario u ON u.fkpreferencias = p.idpreferencias
    SET p.notificacaoSlack = ${notificacaoSlack ? 1 : 0}
    WHERE u.idUsuario = ${id}
    AND u.fkEmpresa = ${fkEmpresa}
    AND u.ativo = 1;
  `;
  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

module.exports = {
  listarTodos,
  autenticar,
  cadastrar,
  buscarUm,
  excluir,
  ativar,
  vincularCargo,
  atualizar,
  atualizarFotoPerfil,
  atualizarSenha,
  atualizarPreferencia
};