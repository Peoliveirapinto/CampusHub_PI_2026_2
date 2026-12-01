"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  Check,
  Inbox,
  Send,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  calcularSemestreAtual,
  nomeDoCurso,
  NOMES_CURSOS,
  separarAreas,
} from "../../lib/perfil";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const ROTA_HUB = "/home_c/login";

// Mesmas opções de disponibilidade das telas de perfil e criação de grupo
const OPCOES_DISPONIBILIDADE = [
  "Período Noturno (Após 18h/ EAD)",
  "Período Matutino (Manhã)",
  "Período Vespertino (Tarde)",
  "Finais de Semana e Horários Livres",
];

// Chave usada por editar_perfil para guardar habilidades no navegador enquanto o backend não persiste
const chaveHabilidades = (perfilId: string) => `campushub:habilidades:${perfilId}`;

// Resposta de UsuarioRespostaDTO do backend
interface UsuarioRespostaApi {
  id: string;
  email: string;
  role: string;
}

// Resposta de PerfilRespostaDTO do backend (GET /perfis/me e dentro de PareamentoRespostaDTO)
interface PerfilRespostaApi {
  id: string;
  usuario: UsuarioRespostaApi | null;
  nome: string;
  descricao: string;
  curso: string;
  especializacao: string | null;
  anoDeIngresso: number;
  semestreDeIngresso: number;
  disponibilidade: string;
  contato: string;
  areasDeInteresse: string;
}

// Resposta de GET /pareamento/me (PareamentoRespostaDTO do backend)
interface PareamentoRespostaApi {
  perfil: PerfilRespostaApi;
  pontuacaoMatch: number;
}

export default function MatchesCorrespondidosPage() {
  const router = useRouter();

  // Perfil do usuário logado (GET /perfis/me) + habilidades locais
  const [meuPerfil, setMeuPerfil] = useState<PerfilRespostaApi | null>(null);
  const [minhasHabilidades, setMinhasHabilidades] = useState<string[]>([]);
  const [carregandoPerfil, setCarregandoPerfil] = useState<boolean>(true);

  // Lista de matches retornada por GET /pareamento/me
  const [matches, setMatches] = useState<PareamentoRespostaApi[]>([]);
  const [carregandoMatches, setCarregandoMatches] = useState<boolean>(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState<number>(0);
  const [indiceMatchAtual, setIndiceMatchAtual] = useState<number>(0);

  // Filtros do endpoint GET /pareamento/me (PareamentoFiltroDTO: curso, disponibilidade)
  const [filtroCurso, setFiltroCurso] = useState<string>("");
  const [filtroDisponibilidade, setFiltroDisponibilidade] = useState<string>("");
  const [menuFiltroAberto, setMenuFiltroAberto] = useState<boolean>(false);
  const menuFiltroRef = useRef<HTMLDivElement>(null);

  // Perfis que receberam um pedido de contato nesta sessão.
  const [perfisSelecionados, setPerfisSelecionados] = useState<PerfilRespostaApi[]>([]);
  const [enviandoPedidoId, setEnviandoPedidoId] = useState<string | null>(null);
  const [erroEnvioPedido, setErroEnvioPedido] = useState<string | null>(null);

  // Fecha o dropdown de filtro ao clicar fora
  useEffect(() => {
    function handleClickFora(event: MouseEvent) {
      if (menuFiltroRef.current && !menuFiltroRef.current.contains(event.target as Node)) {
        setMenuFiltroAberto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  // 1) Carrega o perfil base do usuário logado (GET /perfis/me)
  useEffect(() => {
    let cancelado = false;

    async function carregarMeuPerfil() {
      setCarregandoPerfil(true);
      try {
        const resposta = await fetch(`${API_URL}/perfis/me`, {
          credentials: "include", // envia o cookie com o JWT
        });

        if (cancelado) return;

        if (resposta.status === 401 || resposta.status === 403) {
          // Sem sessão válida: volta para o login
          router.replace("/login");
          return;
        }
        if (resposta.status === 404) {
          // Conta criada, mas ainda sem perfil: leva para completar o perfil
          router.replace("/criar_perfil");
          return;
        }
        if (!resposta.ok) {
          setErroCarga("Não foi possível carregar seu perfil base agora.");
          return;
        }

        const perfil: PerfilRespostaApi = await resposta.json();
        if (cancelado) return;

        setMeuPerfil(perfil);

        try {
          const guardadas = localStorage.getItem(chaveHabilidades(perfil.id));
          const lista: unknown = guardadas ? JSON.parse(guardadas) : [];
          setMinhasHabilidades(
            Array.isArray(lista) ? lista.filter((h): h is string => typeof h === "string") : [],
          );
        } catch {
          // storage indisponível ou conteúdo inválido: segue sem habilidades locais
        }
      } catch {
        if (!cancelado) {
          setErroCarga(
            "Não foi possível conectar ao servidor. Verifique se o backend está rodando.",
          );
        }
      } finally {
        if (!cancelado) setCarregandoPerfil(false);
      }
    }

    carregarMeuPerfil();
    return () => {
      cancelado = true;
    };
  }, [router, tentativa]);

  // 2) Carrega os matches compatíveis do backend (GET /pareamento/me)
  useEffect(() => {
    let cancelado = false;

    async function carregarMatches() {
      setCarregandoMatches(true);
      setErroCarga(null);

      try {
        const params = new URLSearchParams();
        if (filtroCurso.trim()) params.set("curso", filtroCurso.trim());
        if (filtroDisponibilidade.trim()) {
          params.set("disponibilidade", filtroDisponibilidade.trim());
        }

        const queryString = params.toString();
        const url = queryString
          ? `${API_URL}/pareamento/me?${queryString}`
          : `${API_URL}/pareamento/me`;

        const resposta = await fetch(url, {
          credentials: "include", // envia o cookie com o JWT
        });

        if (cancelado) return;

        if (resposta.status === 401 || resposta.status === 403) {
          router.replace("/login");
          return;
        }
        if (resposta.status === 404) {
          router.replace("/criar_perfil");
          return;
        }
        if (!resposta.ok) {
          setErroCarga("Não foi possível carregar os alunos recomendados agora.");
          return;
        }

        const dados: PareamentoRespostaApi[] = await resposta.json();
        if (cancelado) return;

        setMatches(Array.isArray(dados) ? dados : []);
      } catch {
        if (!cancelado) {
          setErroCarga(
            "Não foi possível conectar ao servidor. Verifique se o backend está rodando.",
          );
        }
      } finally {
        if (!cancelado) setCarregandoMatches(false);
      }
    }

    carregarMatches();
    return () => {
      cancelado = true;
    };
  }, [router, filtroCurso, filtroDisponibilidade, tentativa]);

  const tentarCarregarDeNovo = useCallback(() => {
    setErroCarga(null);
    setTentativa((t) => t + 1);
  }, []);

  // Tags exibidas no banner "SEU PERFIL BASE" (habilidades locais + especialização + áreas do backend)
  const tagsMeuPerfil = useMemo(() => {
    if (!meuPerfil) return minhasHabilidades;
    const extras: string[] = [];
    if (meuPerfil.especializacao?.trim()) {
      extras.push(meuPerfil.especializacao.trim());
    }
    const areas = separarAreas(meuPerfil.areasDeInteresse ?? "");
    return Array.from(new Set([...minhasHabilidades, ...extras, ...areas]));
  }, [meuPerfil, minhasHabilidades]);

  const minhasAreasSet = useMemo(() => {
    if (!meuPerfil) return new Set<string>();
    return new Set(separarAreas(meuPerfil.areasDeInteresse ?? "").map((a) => a.toLowerCase()));
  }, [meuPerfil]);

  const totalFiltrosAtivos = (filtroCurso ? 1 : 0) + (filtroDisponibilidade ? 1 : 0);

  const limparFiltros = () => {
    setFiltroCurso("");
    setFiltroDisponibilidade("");
    setIndiceMatchAtual(0);
    setMenuFiltroAberto(false);
  };

  const avaliarPerfil = (perfil: PerfilRespostaApi, adicionarAoGrupo: boolean) => {
    setErroEnvioPedido(null);
    if (adicionarAoGrupo) {
      setPerfisSelecionados((prev) =>
        prev.some((selecionado) => selecionado.id === perfil.id) ? prev : [...prev, perfil],
      );
    }
    setIndiceMatchAtual((indice) => indice + 1);
  };

  const convidarParaGrupo = async (perfil: PerfilRespostaApi) => {
    if (enviandoPedidoId) return;

    setEnviandoPedidoId(perfil.id);
    setErroEnvioPedido(null);
    try {
      const resposta = await fetch(`${API_URL}/pedidos-match/${perfil.id}`, {
        method: "POST",
        credentials: "include",
      });

      if (resposta.status === 401 || resposta.status === 403) {
        router.replace("/login");
        return;
      }
      if (!resposta.ok && resposta.status !== 409) {
        setErroEnvioPedido("Não foi possível enviar o pedido. Tente novamente.");
        return;
      }

      setPerfisSelecionados((prev) =>
        prev.some((selecionado) => selecionado.id === perfil.id) ? prev : [...prev, perfil],
      );
      setMatches((prev) => prev.filter((match) => match.perfil.id !== perfil.id));
    } catch {
      setErroEnvioPedido("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setEnviandoPedidoId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col font-sans text-slate-900">
      {/* 1. CABEÇALHO SUPERIOR */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-900/20 px-6 sm:px-9 h-[91px] flex items-center justify-between gap-4">
        <Link
          href={ROTA_HUB}
          className="flex items-center gap-3 transition-opacity hover:opacity-90"
        >
          <div className="bg-[#1e3a8a] px-3 py-1.5 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-lg tracking-[0.45px] leading-7">CH</span>
          </div>
          <span className="text-[#111827] font-bold text-[19.7px] leading-7">CampusHub</span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-6">
          <Link
            href="/matches/recebidos"
            aria-label="Matches recebidos"
            title="Matches recebidos"
            className="font-semibold text-sm sm:text-base text-[#1e3a8a] hover:underline transition"
          >
            <Inbox size={20} className="sm:hidden" />
            <span className="hidden sm:inline">Matches recebidos</span>
          </Link>
          <Link
            href="/matches/enviados"
            aria-label="Matches enviados"
            title="Matches enviados"
            className="font-semibold text-sm sm:text-base text-[#1e3a8a] hover:underline transition"
          >
            <Send size={20} className="sm:hidden" />
            <span className="hidden sm:inline">Matches enviados</span>
          </Link>
          <Link
            href={ROTA_HUB}
            className="font-bold text-lg sm:text-2xl text-[#1c38f2] hover:underline transition"
          >
            <span className="sm:hidden">Hub</span>
            <span className="hidden sm:inline">Voltar ao Hub</span>
          </Link>
        </nav>
      </header>

      {/* 2. CONTEÚDO PRINCIPAL */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-5 sm:px-9 py-9 space-y-6">
        {/* Título e Subtítulo */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-bold text-black tracking-tight">
            Formação de Equipe (Match Complementar)
          </h1>
          <p className="text-base sm:text-2xl font-normal text-black leading-snug">
            O algoritmo cruza as suas competências com as de outros alunos para montar times
            multidisciplinares equilibrados para projetos
          </p>
        </div>

        {/* Banner Azul: SEU PERFIL BASE */}
        <section className="bg-[#1e3a8a] rounded-[15px] px-6 py-4 sm:py-5 text-white space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h2 className="text-base sm:text-xl font-bold uppercase text-[#0ce626]">
              SEU PERFIL BASE
            </h2>
            {meuPerfil && (
              <span className="text-xs sm:text-sm text-blue-100">
                {meuPerfil.nome} • {nomeDoCurso(meuPerfil.curso)} -{" "}
                {calcularSemestreAtual(meuPerfil.anoDeIngresso, meuPerfil.semestreDeIngresso)}º
                Semestre • {meuPerfil.disponibilidade}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {carregandoPerfil ? (
              <span className="text-sm text-blue-100">Carregando seu perfil...</span>
            ) : tagsMeuPerfil.length > 0 ? (
              tagsMeuPerfil.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center bg-[#577dae] text-white font-bold text-sm sm:text-base px-3 py-1 rounded-[10px]"
                >
                  {tag}
                </span>
              ))
            ) : (
              <Link
                href="/editar_perfil"
                className="text-xs sm:text-sm text-blue-100 underline hover:text-white transition"
              >
                Nenhuma competência cadastrada. Clique aqui para completar seu perfil.
              </Link>
            )}
          </div>
        </section>

        {/* Barra da Seção + Filtro "Selecionar o tipo de Grupo" */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
          <h2 className="text-lg sm:text-2xl font-normal uppercase text-black">
            ALUNOS COM HABILIDADES COMPLEMENTARES RECOMENDADOS
          </h2>

          {/* Dropdown de Filtro ligado ao PareamentoFiltroDTO (curso e disponibilidade) */}
          <div className="relative self-start md:self-auto" ref={menuFiltroRef}>
            <button
              type="button"
              onClick={() => setMenuFiltroAberto((aberto) => !aberto)}
              className="bg-[#1c38f2] hover:bg-blue-700 text-white rounded-[12px] px-4 py-2.5 text-base sm:text-xl font-normal flex items-center justify-between gap-4 min-w-[280px] sm:min-w-[340px] transition cursor-pointer"
            >
              <span className="truncate">
                Selecionar o tipo de Grupo
                {totalFiltrosAtivos > 0 ? ` (${totalFiltrosAtivos})` : ""}
              </span>
              <ChevronDown
                size={20}
                className={`shrink-0 transition-transform ${menuFiltroAberto ? "rotate-180" : ""}`}
              />
            </button>

            {menuFiltroAberto && (
              <div className="absolute right-0 mt-2 w-full sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-30 space-y-4">
                <div>
                  <label
                    htmlFor="filtro-curso"
                    className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                  >
                    Filtrar por Curso
                  </label>
                  <select
                    id="filtro-curso"
                    value={filtroCurso}
                    onChange={(e) => {
                      setFiltroCurso(e.target.value);
                      setIndiceMatchAtual(0);
                    }}
                    className="w-full bg-[#E5E7EB]/80 text-slate-800 rounded-xl px-3 py-2 text-sm outline-none border border-transparent focus:border-slate-400 focus:bg-white cursor-pointer"
                  >
                    <option value="">Todos os cursos</option>
                    {Object.entries(NOMES_CURSOS).map(([codigo, nome]) => (
                      <option key={codigo} value={codigo}>
                        {nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="filtro-disponibilidade"
                    className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                  >
                    Filtrar por Disponibilidade
                  </label>
                  <select
                    id="filtro-disponibilidade"
                    value={filtroDisponibilidade}
                    onChange={(e) => {
                      setFiltroDisponibilidade(e.target.value);
                      setIndiceMatchAtual(0);
                    }}
                    className="w-full bg-[#E5E7EB]/80 text-slate-800 rounded-xl px-3 py-2 text-sm outline-none border border-transparent focus:border-slate-400 focus:bg-white cursor-pointer"
                  >
                    <option value="">Qualquer disponibilidade</option>
                    {OPCOES_DISPONIBILIDADE.map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {opcao}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={limparFiltros}
                    disabled={totalFiltrosAtivos === 0}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40 disabled:cursor-default cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuFiltroAberto(false)}
                    className="px-4 py-1.5 bg-[#1c38f2] hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cartão de avaliação de matches */}
        {erroCarga ? (
          <div className="bg-white rounded-[12px] p-8 text-center border border-slate-200 space-y-3">
            <p className="text-sm sm:text-base text-red-600 font-medium">{erroCarga}</p>
            <button
              type="button"
              onClick={tentarCarregarDeNovo}
              className="px-6 py-2.5 bg-[#0344fd] hover:bg-blue-700 text-white text-sm font-semibold rounded-[12px] transition cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : carregandoMatches ? (
          <div className="bg-white rounded-[12px] p-10 text-center border border-slate-200">
            <p className="text-base text-slate-500">Buscando alunos compatíveis...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="bg-white rounded-[12px] p-10 text-center border border-slate-200 space-y-3">
            <p className="text-base sm:text-lg font-semibold text-slate-800">
              Nenhum aluno compatível encontrado no momento.
            </p>
            <p className="text-sm text-slate-500 max-w-xl mx-auto">
              O pareamento considera alunos do mesmo ano e semestre de ingresso.
              {totalFiltrosAtivos > 0
                ? " Experimente limpar os filtros selecionados para ampliar os resultados."
                : " Quando outros colegas da sua turma completarem o perfil, eles aparecerão aqui."}
            </p>
            {totalFiltrosAtivos > 0 && (
              <button
                type="button"
                onClick={limparFiltros}
                className="px-5 py-2 bg-[#1c38f2] hover:bg-blue-700 text-white text-sm font-semibold rounded-[12px] transition cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-[12px] px-5 py-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold text-slate-800">
                  {indiceMatchAtual < matches.length
                    ? `Perfil ${indiceMatchAtual + 1} de ${matches.length}`
                    : `${matches.length} perfis avaliados`}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setErroEnvioPedido(null);
                      setIndiceMatchAtual((indice) => Math.max(0, indice - 1));
                    }}
                    disabled={indiceMatchAtual === 0 || enviandoPedidoId !== null}
                    className="inline-flex min-h-9 items-center gap-2 rounded-[8px] border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ArrowLeft size={17} />
                    Anterior
                  </button>
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                    <Users size={18} />
                    {perfisSelecionados.length} pedidos enviados
                  </p>
                </div>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Progresso das recomendações"
                aria-valuemin={0}
                aria-valuemax={matches.length}
                aria-valuenow={Math.min(indiceMatchAtual, matches.length)}
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                  style={{
                    width: `${(Math.min(indiceMatchAtual, matches.length) / matches.length) * 100}%`,
                  }}
                />
              </div>
            </section>

            {indiceMatchAtual < matches.length ? (() => {
              const { perfil, pontuacaoMatch } = matches[indiceMatchAtual];
              const semestreAtual = calcularSemestreAtual(
                perfil.anoDeIngresso,
                perfil.semestreDeIngresso,
              );
              const areasAluno = separarAreas(perfil.areasDeInteresse ?? "");
              const todasCompetencias = [
                ...(perfil.especializacao?.trim() ? [perfil.especializacao.trim()] : []),
                ...areasAluno,
              ];
              // Destaca primeiro as áreas que o usuário logado ainda não possui;
              // se todas coincidirem, exibe todas para não deixar o quadro vazio.
              const complementares = todasCompetencias.filter(
                (item) => !minhasAreasSet.has(item.toLowerCase()),
              );
              const competenciasExibidas =
                complementares.length > 0 ? complementares : todasCompetencias;

              const emailAluno = perfil.usuario?.email?.trim() || "";
              const contatoAluno = perfil.contato?.trim() || "";
              const jaSelecionado = perfisSelecionados.some(
                (selecionado) => selecionado.id === perfil.id,
              );

              return (
                <article
                  key={perfil.id}
                  className="bg-white rounded-[12px] px-6 py-7 sm:px-14 sm:py-9 shadow-2xs space-y-5"
                >
                  {/* Cabeçalho do Aluno */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-9">
                    <Image
                      src="/matches/profile.svg"
                      alt={`Foto de perfil de ${perfil.nome}`}
                      width={132}
                      height={114}
                      className="w-24 sm:w-[132px] h-auto shrink-0"
                    />

                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-2xl sm:text-[32px] font-bold text-black leading-tight">
                          {perfil.nome}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
                          <Sparkles size={13} />
                          Compatibilidade: {pontuacaoMatch}/4
                        </span>
                      </div>

                      <p className="text-lg sm:text-2xl font-normal text-black">
                        {nomeDoCurso(perfil.curso)} - {semestreAtual}º Semestre
                      </p>

                      <p className="text-base sm:text-2xl font-normal text-black/70 sm:pl-6">
                        Disponibilidade {perfil.disponibilidade}
                      </p>

                      {perfil.descricao && (
                        <p className="text-sm text-slate-600 pt-1 leading-relaxed">
                          {perfil.descricao}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Caixa Salmão: Competências complementares */}
                  <div className="sm:ml-14 bg-[#f3b5ae]/80 border border-[#d98880] rounded-[12px] px-6 sm:px-9 py-4 space-y-3">
                    <p className="text-base sm:text-xl font-normal text-[#c93402]">
                      Competências que ele possui e que faltam no seu grupo:
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {competenciasExibidas.length > 0 ? (
                        competenciasExibidas.map((comp) => (
                          <span
                            key={comp}
                            className="inline-flex items-center justify-center bg-[#f98e6a] text-black text-base sm:text-xl font-normal px-5 py-1 rounded-[30px]"
                          >
                            {comp}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-[#c93402]/80">
                          Nenhuma competência específica informada.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contato informado no perfil */}
                  <div className="sm:ml-14 bg-emerald-50 border border-emerald-200 rounded-[12px] px-6 sm:px-9 py-4 space-y-2.5">
                    <p className="text-base sm:text-xl font-semibold text-emerald-950">
                      Contato informado no perfil:
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {emailAluno && (
                        <span className="inline-flex items-center bg-white text-emerald-950 text-base sm:text-xl font-normal px-4 py-1 rounded-[8px]">
                          {emailAluno}
                        </span>
                      )}
                      {contatoAluno && contatoAluno !== emailAluno && (
                        <span className="inline-flex items-center bg-white text-emerald-950 text-base sm:text-xl font-normal px-4 py-1 rounded-[8px]">
                          {contatoAluno}
                        </span>
                      )}
                      {!emailAluno && !contatoAluno && (
                        <span className="text-sm text-emerald-900">
                          Nenhum contato informado.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ações da recomendação */}
                  <div className="pt-2 flex flex-col-reverse sm:flex-row justify-center gap-3 sm:gap-5">
                    <button
                      type="button"
                      onClick={() => avaliarPerfil(perfil, false)}
                      disabled={enviandoPedidoId !== null}
                      className="min-h-[50px] min-w-[180px] px-6 rounded-[10px] border border-slate-300 text-slate-700 text-base font-semibold flex items-center justify-center gap-2 transition hover:bg-slate-50 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                    >
                      <X size={20} />
                      Passar
                    </button>
                    <button
                      type="button"
                      onClick={() => convidarParaGrupo(perfil)}
                      disabled={jaSelecionado || enviandoPedidoId !== null}
                      className={`min-w-[260px] sm:min-w-[320px] h-[50px] px-6 rounded-[12px] text-white text-base sm:text-[19px] font-normal flex items-center justify-center gap-2 transition ${
                        jaSelecionado
                          ? "bg-emerald-600 cursor-default"
                          : enviandoPedidoId !== null
                            ? "bg-[#0344fd] cursor-wait opacity-60"
                          : "bg-[#0344fd] hover:bg-blue-700 active:scale-[0.99] cursor-pointer"
                      }`}
                    >
                      {jaSelecionado ? <Check size={20} /> : <UserPlus size={19} />}
                      {jaSelecionado
                        ? "Pedido enviado"
                        : enviandoPedidoId === perfil.id
                          ? "Enviando pedido..."
                          : "Convidar para o Grupo"}
                    </button>
                  </div>
                  {erroEnvioPedido && (
                    <p className="text-center text-sm text-red-700" role="alert">
                      {erroEnvioPedido}
                    </p>
                  )}
                </article>
              );
            })() : (
              <section className="bg-white rounded-[12px] px-6 py-8 sm:px-10 border border-slate-200 space-y-5 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <Check size={24} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Você avaliou todos os perfis
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600">
                    {perfisSelecionados.length > 0
                      ? `${perfisSelecionados.length} pedido${perfisSelecionados.length === 1 ? "" : "s"} de contato enviado${perfisSelecionados.length === 1 ? "" : "s"}.`
                      : "Nenhum pedido de contato foi enviado."}
                  </p>
                </div>
                {perfisSelecionados.length > 0 && (
                  <ul className="mx-auto max-w-xl divide-y divide-slate-100 text-left">
                    {perfisSelecionados.map((perfil) => (
                      <li key={perfil.id} className="flex items-center justify-between gap-4 py-3">
                        <span className="font-semibold text-slate-800">{perfil.nome}</span>
                        <span className="text-sm text-slate-500">{nomeDoCurso(perfil.curso)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => setIndiceMatchAtual(0)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[#1c38f2] px-5 text-sm font-semibold text-white transition hover:bg-blue-700 cursor-pointer"
                >
                  Rever recomendações
                </button>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
