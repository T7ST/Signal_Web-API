var database = require("../database/config");

// Gêneros que você não quer ver no gráfico/ranking. Use o nome ORIGINAL, em inglês (ex.: ["Short", "Talk-Show"]).
var IGNORAR_GENEROS = [];
// Tradução dos gêneros (os nomes na planilha estão em inglês). Gênero que não estiver aqui aparece como veio.
var TRADUCAO_GENEROS = {
  "Action": "Ação",
  "Adventure": "Aventura",
  "Animation": "Animação",
  "Biography": "Biografia",
  "Comedy": "Comédia",
  "Crime": "Crime",
  "Documentary": "Documentário",
  "Drama": "Drama",
  "Family": "Família",
  "Fantasy": "Fantasia",
  "Film-Noir": "Film Noir",
  "Game-Show": "Game Show",
  "History": "História",
  "Horror": "Terror",
  "Music": "Música",
  "Musical": "Musical",
  "Mystery": "Mistério",
  "News": "Notícias",
  "Reality-TV": "Reality Show",
  "Romance": "Romance",
  "Sci-Fi": "Ficção Científica",
  "Short": "Curta-metragem",
  "Sport": "Esporte",
  "Talk-Show": "Talk Show",
  "Thriller": "Suspense",
  "War": "Guerra",
  "Western": "Faroeste",
};

function traduzirGenero(nome) {
  return TRADUCAO_GENEROS[nome] || nome;
}

// Um gênero só entra no ranking se tiver pelo menos esta quantidade de títulos.
var MIN_TITULOS_RANKING = 5;
// Quantos gêneros aparecem no gráfico de linhas.
var QTD_GENEROS_GRAFICO = 6;

// Janela = últimos 6 meses de lançamento (a partir da data de lançamento mais recente da tabela).
var FILTRO_JANELA = `
  dataLancamento IS NOT NULL
  AND dataLancamento >= DATE_FORMAT(
    DATE_SUB((SELECT MAX(d2.dataLancamento) FROM dados_tratados d2), INTERVAL 5 MONTH),
    '%Y-%m-01'
  )
`;

function numeroOuNulo(valor) {
  if (valor === null || valor === undefined) {
    return null;
  }

  var numero = Number(valor);
  if (!Number.isFinite(numero)) {
    throw new TypeError("O banco retornou um valor numérico inválido para a dashboard.");
  }

  return numero;
}

function calcularGeneros(linhas, listaMeses) {
  var porGenero = {};

  linhas.forEach(function (linha) {
    var generos = String(linha.generos)
      .split(",")
      .map(function (g) {
        return g.trim();
      })
      .filter(function (g) {
        return g && IGNORAR_GENEROS.indexOf(g) === -1;
      })
      .map(traduzirGenero)
      .filter(function (g, i, lista) {
        return lista.indexOf(g) === i;
      });

    if (!generos.length) {
      return;
    }

    var horas = Number(linha.horasAssistidas);
    if (!Number.isFinite(horas)) {
      return;
    }

    // As horas do título são divididas igualmente entre os gêneros dele.
    var parte = horas / generos.length;

    generos.forEach(function (nome) {
      if (!porGenero[nome]) {
        porGenero[nome] = { nome: nome, horas: 0, horasCheias: 0, titulos: 0, porMes: {} };
      }
      var item = porGenero[nome];
      item.horas += parte;
      item.horasCheias += horas;
      item.titulos += 1;
      item.porMes[linha.mes] = (item.porMes[linha.mes] || 0) + parte;
    });
  });

  var todos = Object.keys(porGenero).map(function (nome) {
    return porGenero[nome];
  });

  var totalHoras = todos.reduce(function (soma, g) {
    return soma + g.horas;
  }, 0);

  var totalPorMes = {};
  listaMeses.forEach(function (mes) {
    totalPorMes[mes] = todos.reduce(function (soma, g) {
      return soma + (g.porMes[mes] || 0);
    }, 0);
  });

  function participacaoNoMes(genero, mes) {
    return totalPorMes[mes] > 0 ? ((genero.porMes[mes] || 0) / totalPorMes[mes]) * 100 : 0;
  }

  todos.sort(function (a, b) {
    return b.horas - a.horas || a.nome.localeCompare(b.nome);
  });

  var elegiveis = todos.filter(function (g) {
    return g.titulos >= MIN_TITULOS_RANKING;
  });
  if (elegiveis.length < 4) {
    elegiveis = todos;
  }

  var ranking = elegiveis.map(function (g) {
    return {
      nome: g.nome,
      horasAssistidas: g.horas,
      participacao: totalHoras > 0 ? (g.horas / totalHoras) * 100 : 0,
      quantidadeTitulos: g.titulos,
      mediaHoras: g.titulos > 0 ? g.horasCheias / g.titulos : null,
    };
  });

  var serie = elegiveis.slice(0, QTD_GENEROS_GRAFICO).map(function (g) {
    return {
      nome: g.nome,
      participacao: totalHoras > 0 ? (g.horas / totalHoras) * 100 : 0,
      horas: g.horas,
      valores: listaMeses.map(function (mes) {
        return participacaoNoMes(g, mes);
      }),
      horasPorMes: listaMeses.map(function (mes) {
        return g.porMes[mes] || 0;
      }),
    };
  });

  var crescimento = null;
  if (listaMeses.length >= 2) {
    var primeiro = listaMeses[0];
    var ultimo = listaMeses[listaMeses.length - 1];
    elegiveis.forEach(function (g) {
      var de = participacaoNoMes(g, primeiro);
      var para = participacaoNoMes(g, ultimo);
      var delta = para - de;
      if (!crescimento || delta > crescimento.variacaoPontos) {
        crescimento = {
          nome: g.nome,
          variacaoPontos: delta,
          de: de,
          para: para,
          mesInicial: primeiro,
          mesFinal: ultimo,
        };
      }
    });
  }

  return { ranking: ranking, serie: serie, crescimento: crescimento, totaisMeses: listaMeses.map(function (mes) { return totalPorMes[mes]; }) };
}

function buscarDados() {
  var consultaResumo = `
    SELECT
      COUNT(*) AS totalTitulos,
      COALESCE(SUM(horasAssistidas), 0) AS totalHorasAssistidas,
      AVG(horasAssistidas) AS mediaHoras
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> '' AND horasAssistidas IS NOT NULL;
  `;

  var consultaMeses = `
    SELECT
      DATE_FORMAT(dataLancamento, '%Y-%m') AS mes,
      COALESCE(SUM(horasAssistidas), 0) AS horasAssistidas,
      AVG(horasAssistidas) AS mediaHoras,
      COUNT(*) AS quantidadeTitulos
    FROM dados_tratados
    WHERE ${FILTRO_JANELA}
      AND horasAssistidas IS NOT NULL
    GROUP BY DATE_FORMAT(dataLancamento, '%Y-%m')
    ORDER BY mes ASC;
  `;

  var consultaLinhasGeneros = `
    SELECT
      DATE_FORMAT(dataLancamento, '%Y-%m') AS mes,
      horasAssistidas,
      generos
    FROM dados_tratados
    WHERE ${FILTRO_JANELA}
      AND horasAssistidas IS NOT NULL
      AND generos IS NOT NULL AND TRIM(generos) <> '';
  `;

  return Promise.all([
    database.executar(consultaResumo),
    database.executar(consultaMeses),
    database.executar(consultaLinhasGeneros),
  ]).then(function (resultados) {
    var resumo = resultados[0][0];
    if (!resumo) {
      throw new Error("A consulta do resumo da dashboard não retornou resultado.");
    }

    var meses = resultados[1].map(function (m) {
      return {
        mes: m.mes,
        horasAssistidas: numeroOuNulo(m.horasAssistidas),
        mediaHoras: numeroOuNulo(m.mediaHoras),
        quantidadeTitulos: numeroOuNulo(m.quantidadeTitulos),
      };
    });

    var listaMeses = meses.map(function (m) {
      return m.mes;
    });

    var generos = calcularGeneros(resultados[2], listaMeses);

    var horasPeriodo = meses.reduce(function (soma, m) {
      return soma + (m.horasAssistidas || 0);
    }, 0);
    var titulosPeriodo = meses.reduce(function (soma, m) {
      return soma + (m.quantidadeTitulos || 0);
    }, 0);

    return {
      resumo: {
        totalTitulos: numeroOuNulo(resumo.totalTitulos),
        totalHorasAssistidas: numeroOuNulo(resumo.totalHorasAssistidas),
        mediaHoras: numeroOuNulo(resumo.mediaHoras),
        totalTitulosPeriodo: titulosPeriodo,
        horasPeriodo: horasPeriodo,
        mediaHorasPeriodo: titulosPeriodo > 0 ? horasPeriodo / titulosPeriodo : null,
        mesInicial: listaMeses.length ? listaMeses[0] : null,
        mesFinal: listaMeses.length ? listaMeses[listaMeses.length - 1] : null,
      },
      meses: meses,
      generosSerie: generos.serie,
      totaisMeses: generos.totaisMeses,
      rankingGeneros: generos.ranking,
      crescimento: generos.crescimento,
    };
  });
}

module.exports = {
  buscarDados,
};