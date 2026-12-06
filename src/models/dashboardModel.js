var database = require("../database/config");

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

function mapearTitulo(titulo) {
  return {
    titulo: titulo.titulo,
    horasAssistidas: numeroOuNulo(titulo.horasAssistidas),
    nota: numeroOuNulo(titulo.nota),
    avaliacoes: numeroOuNulo(titulo.avaliacoes),
  };
}

function buscarDados() {
  var consultaResumo = `
    SELECT
      COUNT(DISTINCT NULLIF(TRIM(titulo), '')) AS totalTitulos,
      COALESCE(SUM(horasAssistidas), 0) AS totalHorasAssistidas,
      COALESCE(SUM(avaliacoes), 0) AS totalAvaliacoes,
      AVG(nota) AS mediaNota
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> '';
  `;

  var consultaTitulosMaisAssistidos = `
    SELECT
      TRIM(titulo) AS titulo,
      COALESCE(SUM(horasAssistidas), 0) AS horasAssistidas,
      AVG(nota) AS nota,
      COALESCE(SUM(avaliacoes), 0) AS avaliacoes
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> ''
    GROUP BY TRIM(titulo)
    ORDER BY horasAssistidas DESC, titulo ASC
    LIMIT 6;
  `;

  var consultaTitulosMenosAssistidos = `
    SELECT
      TRIM(titulo) AS titulo,
      COALESCE(SUM(horasAssistidas), 0) AS horasAssistidas,
      AVG(nota) AS nota,
      COALESCE(SUM(avaliacoes), 0) AS avaliacoes
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> ''
    GROUP BY TRIM(titulo)
    ORDER BY horasAssistidas ASC, titulo ASC
    LIMIT 3;
  `;

  var consultaTituloMaisBemAvaliado = `
    SELECT
      TRIM(titulo) AS titulo,
      COALESCE(SUM(horasAssistidas), 0) AS horasAssistidas,
      AVG(nota) AS nota,
      COALESCE(SUM(avaliacoes), 0) AS avaliacoes
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> '' AND nota IS NOT NULL
    GROUP BY TRIM(titulo)
    ORDER BY nota DESC, avaliacoes DESC, titulo ASC
    LIMIT 1;
  `;

  var consultaGeneros = `
    SELECT
      generos,
      COALESCE(SUM(horasAssistidas), 0) AS horasAssistidas,
      COUNT(DISTINCT NULLIF(TRIM(titulo), '')) AS quantidadeTitulos
    FROM dados_tratados
    WHERE titulo IS NOT NULL AND TRIM(titulo) <> ''
      AND generos IS NOT NULL AND TRIM(generos) <> ''
    GROUP BY generos
    ORDER BY horasAssistidas DESC, generos ASC
    LIMIT 6;
  `;

  return Promise.all([
    database.executar(consultaResumo),
    database.executar(consultaTitulosMaisAssistidos),
    database.executar(consultaTitulosMenosAssistidos),
    database.executar(consultaTituloMaisBemAvaliado),
    database.executar(consultaGeneros),
  ]).then(function (resultados) {
    var resumo = resultados[0][0];
    if (!resumo) {
      throw new Error("A consulta do resumo da dashboard não retornou resultado.");
    }

    return {
      resumo: {
        totalTitulos: numeroOuNulo(resumo.totalTitulos),
        totalHorasAssistidas: numeroOuNulo(resumo.totalHorasAssistidas),
        totalAvaliacoes: numeroOuNulo(resumo.totalAvaliacoes),
        mediaNota: numeroOuNulo(resumo.mediaNota),
      },
      titulosMaisAssistidos: resultados[1].map(mapearTitulo),
      titulosMenosAssistidos: resultados[2].map(mapearTitulo),
      tituloMaisBemAvaliado: resultados[3].length
        ? mapearTitulo(resultados[3][0])
        : null,
      generos: resultados[4].map(function (genero) {
        return {
          nome: genero.generos,
          horasAssistidas: numeroOuNulo(genero.horasAssistidas),
          quantidadeTitulos: numeroOuNulo(genero.quantidadeTitulos),
        };
      }),
    };
  });
}

module.exports = {
  buscarDados,
};
