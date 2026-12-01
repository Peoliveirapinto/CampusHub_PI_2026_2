export const NOMES_CURSOS: Record<string, string> = {
  "ciencia-da-computacao": "Ciência da Computação",
  "sistemas-de-informacao": "Sistemas de Informação",
  "engenharia-de-computacao": "Engenharia de Computação",
  "engenharia-mecanica": "Engenharia Mecânica",
  "engenharia-eletrica": "Engenharia Elétrica",
  "engenharia-civil": "Engenharia Civil",
  design: "Design",
  administracao: "Administração",
};

const AREAS_CONHECIDAS = new Set([
  "Inteligência Artificial",
  "Desenvolvimento Web/Apps",
  "Automação & Hardware",
  "Internet das Coisas (IoT)",
  "Visão Computacional & Robótica",
  "UI/UX & Design de Produto",
  "Gestão, Negócios & Inovação",
  "BIM & Construção Civil",
  "Bioengenharia & Química",
  "Cibersegurança & Redes",
  "Ciência de Dados & BI",
]);

export function nomeDoCurso(codigo: string): string {
  return NOMES_CURSOS[codigo] ?? codigo;
}

export function separarAreas(texto: string): string[] {
  const pedacos = texto
    .split(", ")
    .map((parte) => parte.trim())
    .filter(Boolean);

  const resultado: string[] = [];
  let indice = 0;

  while (indice < pedacos.length) {
    let casou = false;
    for (let tamanho = Math.min(3, pedacos.length - indice); tamanho >= 1; tamanho--) {
      const candidata = pedacos.slice(indice, indice + tamanho).join(", ");
      if (AREAS_CONHECIDAS.has(candidata)) {
        if (!resultado.includes(candidata)) resultado.push(candidata);
        indice += tamanho;
        casou = true;
        break;
      }
    }
    if (!casou) {
      if (!resultado.includes(pedacos[indice])) resultado.push(pedacos[indice]);
      indice += 1;
    }
  }

  return resultado;
}

export function calcularSemestreAtual(anoDeIngresso: number, semestreDeIngresso: number): number {
  const hoje = new Date();
  const semestreDoAnoAtual = hoje.getMonth() < 6 ? 1 : 2;
  const semestre =
    (hoje.getFullYear() - anoDeIngresso) * 2 + (semestreDoAnoAtual - semestreDeIngresso) + 1;
  return Math.max(semestre, 1);
}
