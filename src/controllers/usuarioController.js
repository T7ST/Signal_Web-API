var usuarioModel = require("../models/usuarioModel");
var fs = require("fs");
var path = require("path");

var diretorioFotosPerfil = path.join(__dirname, "../../public/uploads/perfil");

function listarTodos(req, res) {
  usuarioModel
    .listarTodos()
    .then(function (usuarios) {
      return res.status(200).json(usuarios);
    })
    .catch(function (erro) {
      console.log("Erro ao listar usuários:", erro);
      return res.status(500).json({
        mensagem: "Erro ao carregar os usuários.",
      });
    });
}

async function removerFotoPerfil(filename) {
  if (!filename || !/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) {
    return;
  }

  try {
    await fs.promises.unlink(path.join(diretorioFotosPerfil, filename));
  } catch (erro) {
    if (erro.code !== "ENOENT") {
      console.error("Erro ao remover foto de perfil:", erro);
    }
  }
}

function autenticar(req, res) {
  var email = req.body.emailServer;
  var senha = req.body.senhaServer;

  if (email == undefined) {
    return res.status(400).send("Seu email está undefined!");
  }

  if (senha == undefined) {
    return res.status(400).send("Sua senha está indefinida!");
  }

  usuarioModel
    .autenticar(email, senha)
    .then(function (resultadoAutenticar) {
      console.log("Resultados encontrados:", resultadoAutenticar.length);

      if (resultadoAutenticar.length > 0) {
        return res.json(resultadoAutenticar);
      }

      return res.status(403).send("Email e/ou senha inválido(s)");
    })
    .catch(function (erro) {
      console.log("Erro ao realizar login:", erro);
      return res.status(500).json(erro.sqlMessage);
    });
}

function cadastrar(req, res) {
  const { nome, email, senha, fkEmpresa } = req.body;

  if (nome == undefined) {
    return res.status(400).send("Seu nome está undefined!");
  }

  if (email == undefined) {
    return res.status(400).send("Seu email está undefined!");
  }

  if (senha == undefined) {
    return res.status(400).send("Sua senha está undefined!");
  }

  if (fkEmpresa == undefined) {
    return res.status(400).send("fkEmpresa é obrigatório.");
  }

  usuarioModel
    .cadastrar(nome, email, senha, fkEmpresa)
    .then(function (resultado) {
      return res.json(resultado);
    })
    .catch(function (erro) {
      console.log("Erro ao realizar cadastro:", erro);
      return res.status(500).json(erro.sqlMessage);
    });
}

function buscar(req, res) {
  const id = req.params.id;
  const fkEmpresa = req.params.fkEmpresa;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    return res.status(400).json({
      mensagem: "ID do usuário ou da empresa inválido!",
    });
  }

  usuarioModel
    .buscarUm(id, fkEmpresa)
    .then(function (resultado) {
      if (resultado.length > 0) {
        return res.json(resultado[0]);
      }

      return res.status(404).json({
        mensagem: "Usuário não encontrado.",
      });
    })
    .catch(function (erro) {
      console.log("Erro ao buscar usuário:", erro);

      return res.status(500).json({
        mensagem: "Erro ao buscar os dados do usuário.",
      });
    });
}

async function atualizarFotoPerfil(req, res) {
  const { id, fkEmpresa } = req.params;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    await removerFotoPerfil(req.file && req.file.filename);
    return res.status(400).json({ mensagem: "Identificação inválida." });
  }

  if (!req.file) {
    return res
      .status(400)
      .json({ mensagem: "Selecione uma imagem para o perfil." });
  }

  try {
    const usuarios = await usuarioModel.buscarUm(id, fkEmpresa);
    if (usuarios.length === 0) {
      await removerFotoPerfil(req.file.filename);
      return res.status(404).json({ mensagem: "Usuário não encontrado." });
    }

    const resultado = await usuarioModel.atualizarFotoPerfil(
      id,
      fkEmpresa,
      req.file.filename,
    );
    if (resultado.affectedRows === 0) {
      await removerFotoPerfil(req.file.filename);
      return res.status(404).json({ mensagem: "Usuário não encontrado." });
    }

    await removerFotoPerfil(usuarios[0].fotoPerfil);
    return res.json({
      mensagem: "Foto de perfil atualizada com sucesso.",
      fotoPerfil: req.file.filename,
    });
  } catch (erro) {
    await removerFotoPerfil(req.file.filename);
    console.error("Erro ao atualizar foto de perfil:", erro);
    return res
      .status(500)
      .json({ mensagem: "Erro ao atualizar a foto de perfil." });
  }
}

function excluir(req, res) {
  const id = req.params.id;
  const fkEmpresa = req.params.fkEmpresa;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    return res.status(400).json({
      mensagem: "ID do usuário ou da empresa inválido!",
    });
  }

  usuarioModel
    .excluir(id, fkEmpresa)
    .then(function (resultado) {
      if (resultado.affectedRows > 0) {
        return res.status(200).json({
          mensagem: "Usuário excluído com sucesso!",
        });
      }

      return res.status(404).json({
        mensagem: "Usuário não encontrado ou já excluído.",
      });
    })
    .catch(function (erro) {
      console.log("Erro ao excluir usuário:", erro);

      return res.status(500).json({
        mensagem: "Erro ao tentar excluir o usuário.",
      });
    });
}

function ativar(req, res) {
  const id = req.params.id;
  const fkEmpresa = req.params.fkEmpresa;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    return res.status(400).json({
      mensagem: "ID do usuário ou da empresa inválido!",
    });
  }

  usuarioModel
    .ativar(id, fkEmpresa)
    .then(function (resultado) {
      if (resultado.affectedRows > 0) {
        return res.status(200).json({
          mensagem: "Usuário ativado com sucesso!",
        });
      }
      return res.status(404).json({
        mensagem: "Usuário não encontrado.",
      });
    })
    .catch(function (erro) {
      console.log("Erro ao ativar usuário:", erro);
      return res.status(500).json({
        mensagem: "Erro ao tentar ativar o usuário.",
      });
    });
}

function vincularCargo(req, res) {
    const id = req.params.id;
    const fkEmpresa = req.params.fkEmpresa;
    const cargoId = Number(req.body && req.body.cargoId);

    if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
      return res.status(400).json({
        mensagem: "ID do usuário ou da empresa inválido!",
      });
    }
    if (!Number.isSafeInteger(cargoId) || cargoId <= 0) {
      return res.status(400).json({
        mensagem: "Selecione um cargo válido.",
      });
    }

    usuarioModel
      .vincularCargo(id, fkEmpresa, cargoId)
      .then(function (resultado) {
        if (resultado.affectedRows > 0) {
          return res.status(200).json({
            mensagem: "Cargo vinculado ao usuário com sucesso!",
          });
        }
        return res.status(404).json({
          mensagem: "Usuário não encontrado.",
        });
      })
      .catch(function (erro) {
        console.log("Erro ao vincular cargo:", erro);
        if (erro.code === "ER_NO_REFERENCED_ROW_2") {
          return res.status(409).json({
            mensagem: "O cargo selecionado não existe.",
          });
        }
        return res.status(500).json({
          mensagem: "Erro ao vincular o cargo.",
        });
      });
}

function atualizar(req, res) {
  const id = req.params.id;
  const fkEmpresa = req.params.fkEmpresa;
  const { nome, email } = req.body;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    return res.status(400).json({
      mensagem: "Identificação inválida.",
    });
  }

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof email !== "string" ||
    !email.trim()
  ) {
    return res.status(400).json({
      mensagem: "Nome e e-mail são obrigatórios.",
    });
  }
  usuarioModel
    .atualizar(id, fkEmpresa, nome.trim(), email.trim())
    .then(function (resultado) {
      if (resultado.affectedRows > 0) {
        return res.json({
          mensagem: "Dados atualizados com sucesso!",
          nome: nome.trim(),
          email: email.trim(),
        });
      }

      return res.status(404).json({
        mensagem: "Usuário não encontrado.",
      });
    })
    .catch(function (erro) {
      console.log("Erro ao atualizar usuário:", erro);

      return res.status(500).json({
        mensagem: "Erro ao atualizar os dados.",
      });
    });
}

function atualizarSenha(req, res) {
  const id = req.params.id;
  const fkEmpresa = req.params.fkEmpresa;
  const { senhaAtual, novaSenha } = req.body;

  if (!id || !/^\d+$/.test(id) || !fkEmpresa || !/^\d+$/.test(fkEmpresa)) {
    return res.status(400).json({
      mensagem: "Identificação inválida.",
    });
  }

  if (!senhaAtual || !novaSenha) {
    return res.status(400).json({
      mensagem: "Informe a senha atual e a nova senha.",
    });
  }

  if (novaSenha.length < 8) {
    return res.status(400).json({
      mensagem: "A nova senha precisa ter no mínimo 8 caracteres.",
    });
  }

  usuarioModel
    .atualizarSenha(id, fkEmpresa, senhaAtual, novaSenha)
    .then(function (resultado) {
      if (resultado.affectedRows > 0) {
        return res.json({
          mensagem: "Senha atualizada com sucesso!",
        });
      }

      return res.status(400).json({
        mensagem: "Senha atual incorreta ou usuário não encontrado.",
      });
    })
    .catch(function (erro) {
      console.log("Erro ao atualizar senha:", erro);

      return res.status(500).json({
        mensagem: "Erro ao atualizar a senha.",
      });
    });
}
function atualizarPreferencia(req, res) {
  const { idUsuario, fkEmpresa } = req.params;
  const { notificacaoSlack } = req.body || {};

  if (typeof notificacaoSlack !== "boolean") {
    return res.status(400).json({ mensagem: "Preferência de notificação inválida." });
  }

  usuarioModel
    .atualizarPreferencia(
      idUsuario,
      fkEmpresa,
      notificacaoSlack,
    )
    .then(() => res.json({ ok: true }))
    .catch((erro) =>
      res.status(500).json({ mensagem: erro.sqlMessage || "Erro ao salvar." }),
    );
}

module.exports = {
  listarTodos,
  autenticar,
  cadastrar,
  buscar,
  atualizarFotoPerfil,
  excluir,
  atualizar,
  atualizarSenha,
  atualizarPreferencia,
  ativar,
  vincularCargo,
};
