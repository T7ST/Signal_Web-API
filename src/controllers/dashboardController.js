var dashboardModel = require("../models/dashboardModel");

function buscarDados(req, res) {
  dashboardModel
    .buscarDados()
    .then(function (dados) {
      return res.status(200).json(dados);
    })
    .catch(function (erro) {
      console.error("Erro ao carregar os dados da dashboard:", erro);
      return res.status(500).json({
        mensagem: "Não foi possível carregar os dados da dashboard.",
      });
    });
}

module.exports = {
  buscarDados,
};
