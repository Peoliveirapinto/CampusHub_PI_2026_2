"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { calcularSemestreAtual, nomeDoCurso, separarAreas } from "../../../lib/perfil";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const ROTA_HUB = "/home_c/login";

type StatusPedidoMatch = "PENDENTE" | "ACEITO" | "RECUSADO";

interface PerfilRespostaApi {
  id: string;
  nome: string;
  curso: string;
  anoDeIngresso: number;
  semestreDeIngresso: number;
  contato: string;
  areasDeInteresse: string;
}

interface PedidoMatchRespostaApi {
  id: string;
  remetente: PerfilRespostaApi;
  destinatario: PerfilRespostaApi;
  status: StatusPedidoMatch;
  criadoEm: string;
}

const TEXTO_STATUS: Record<StatusPedidoMatch, string> = {
  PENDENTE: "AGUARDANDO RESPOSTA",
  ACEITO: "PEDIDO ACEITO",
  RECUSADO: "PEDIDO RECUSADO",
};

const CORES_STATUS: Record<StatusPedidoMatch, string> = {
  PENDENTE: "bg-amber-100 text-amber-900",
  ACEITO: "bg-green-100 text-green-900",
  RECUSADO: "bg-gray-200 text-gray-800",
};

const DESCRICAO_STATUS: Record<StatusPedidoMatch, string> = {
  PENDENTE: "Você enviou um pedido de conexão e aguarda uma resposta.",
  ACEITO: "Seu pedido de conexão foi aceito.",
  RECUSADO: "Seu pedido de conexão foi recusado.",
};

export default function MatchesEnviadosPage() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<PedidoMatchRespostaApi[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function carregarPedidos() {
      setCarregando(true);
      setErroCarga(null);
      try {
        const resposta = await fetch(`${API_URL}/pedidos-match/enviados`, {
          credentials: "include",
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
          setErroCarga("Não foi possível carregar os matches enviados.");
          return;
        }

        const dados: unknown = await resposta.json();
        if (!Array.isArray(dados)) {
          setErroCarga("O servidor retornou uma lista de matches inválida.");
          return;
        }
        if (!cancelado) setPedidos(dados as PedidoMatchRespostaApi[]);
      } catch {
        if (!cancelado) {
          setErroCarga("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregarPedidos();
    return () => {
      cancelado = true;
    };
  }, [router, tentativa]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f5f9] font-sans text-slate-900">
      <header className="relative z-40 flex h-[91px] items-center justify-between gap-4 border-b border-slate-900/20 bg-white px-6 sm:px-9">
        <Image
          src="/matches/header-line.svg"
          alt=""
          width={1440}
          height={1}
          className="absolute left-0 top-full max-w-full"
          aria-hidden="true"
        />
        <Link href={ROTA_HUB} className="flex shrink-0 items-center gap-3 hover:opacity-90">
          <span className="flex items-center justify-center rounded-xl bg-[#1e3a8a] px-3 py-1.5 text-lg font-bold leading-7 tracking-[0.45px] text-white">
            CH
          </span>
          <span className="text-[19.7px] font-bold leading-7 text-[#111827]">CampusHub</span>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-6">
          <Link
            href="/matches"
            className="hidden text-sm font-semibold text-[#1e3a8a] transition hover:underline sm:inline"
          >
            Recomendações
          </Link>
          <Link
            href="/matches/recebidos"
            className="text-sm font-semibold text-[#1e3a8a] transition hover:underline"
          >
            Recebidos
          </Link>
          <Link
            href={ROTA_HUB}
            className="text-base font-bold text-[#1c38f2] transition hover:underline sm:text-2xl"
          >
            <span className="sm:hidden">Hub</span>
            <span className="hidden sm:inline">Voltar ao Hub</span>
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[792px] flex-1 px-5 pb-12 pt-4 sm:px-8 lg:px-0">
        <div className="mb-8">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-black sm:text-3xl lg:text-4xl">
            Matches enviados
          </h1>
          <p className="mt-2 text-base leading-snug text-black sm:text-xl lg:text-2xl">
            Acompanhe os pedidos de conexão que você enviou.
          </p>
        </div>

        {erroCarga && (
          <div className="rounded-xl border border-red-200 bg-white p-5 text-center" role="alert">
            <p className="text-sm text-red-700">{erroCarga}</p>
            <button
              type="button"
              onClick={() => setTentativa((valor) => valor + 1)}
              className="mt-3 font-semibold text-[#1e3a8a] hover:underline"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && !erroCarga && (
          <p className="py-12 text-center text-slate-600" role="status">
            Carregando matches enviados...
          </p>
        )}

        {!carregando && !erroCarga && pedidos.length === 0 && (
          <div className="rounded-xl bg-white px-6 py-12 text-center">
            <h2 className="text-xl font-bold text-[#111827]">Nenhum pedido enviado por enquanto</h2>
            <p className="mt-2 text-slate-600">
              Quando você enviar um pedido de conexão, ele aparecerá aqui.
            </p>
            <Link
              href="/matches"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-[10px] bg-[#1e3a8a] px-5 text-sm font-semibold text-white transition hover:bg-blue-900"
            >
              Ver recomendações
            </Link>
          </div>
        )}

        {pedidos.length > 0 && (
          <div className="space-y-6">
            {pedidos.map((pedido) => {
              const perfil = pedido.destinatario;
              const areas = separarAreas(perfil.areasDeInteresse ?? "");
              const semestre = calcularSemestreAtual(
                perfil.anoDeIngresso,
                perfil.semestreDeIngresso,
              );

              return (
                <article
                  key={pedido.id}
                  className="relative rounded-xl bg-white px-5 pb-8 pt-14 shadow-sm sm:px-8 lg:min-h-[369px] lg:px-[58px] lg:pb-8 lg:pt-[38px]"
                >
                  <div
                    className={`absolute right-0 top-0 flex h-[42px] w-[196px] items-center justify-center rounded-bl-xl px-2 text-center text-xs font-bold ${CORES_STATUS[pedido.status]}`}
                  >
                    {TEXTO_STATUS[pedido.status]}
                  </div>

                  <div className="flex items-center gap-4 lg:gap-5">
                    <Image
                      src="/matches/profile.svg"
                      alt=""
                      width={85}
                      height={85}
                      className="h-[64px] w-auto shrink-0 lg:h-[85px]"
                    />
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold leading-tight text-black sm:text-2xl lg:text-[32px]">
                        {perfil.nome}
                      </h2>
                      <p className="text-sm text-[#3f5cbb] sm:text-base lg:text-2xl">
                        {nomeDoCurso(perfil.curso)} - {semestre}º Semestre
                      </p>
                      <p className="mt-1 text-sm text-black sm:text-base lg:text-xl">
                        {DESCRICAO_STATUS[pedido.status]}
                      </p>
                    </div>
                  </div>

                  <section className="relative mx-auto mt-5 min-h-[79px] w-full max-w-[624px] overflow-hidden">
                    <Image
                      src="/matches/skills-frame.svg"
                      alt=""
                      width={624}
                      height={79}
                      className="absolute left-0 top-0"
                      aria-hidden="true"
                    />
                    <div className="relative px-4 py-2 sm:px-6 lg:px-9">
                      <p className="text-[11px] leading-4 text-black sm:text-xs">
                        ÁREAS DE INTERESSE DO ESTUDANTE:
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {areas.length > 0 ? (
                          areas.map((area) => (
                            <span
                              key={area}
                              className="rounded-lg bg-[#577dae] px-3 py-1 text-xs font-bold leading-4 text-white"
                            >
                              {area}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">Nenhuma área informada</span>
                        )}
                      </div>
                    </div>
                  </section>

                  {pedido.status === "ACEITO" && (
                    <p className="mx-auto mt-5 max-w-[593px] break-words text-sm text-slate-700 sm:text-base">
                      Contato: <span className="font-semibold text-[#1e3a8a]">{perfil.contato}</span>
                    </p>
                  )}

                  {pedido.status === "PENDENTE" && (
                    <p className="mx-auto mt-8 max-w-[593px] text-center text-sm text-slate-500">
                      Aguardando resposta.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
