"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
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
  PENDENTE: "PEDIDO PENDENTE",
  ACEITO: "MATCH ACEITO",
  RECUSADO: "PEDIDO RECUSADO",
};

const CORES_STATUS: Record<StatusPedidoMatch, string> = {
  PENDENTE: "bg-amber-100 text-amber-900",
  ACEITO: "bg-green-100 text-green-900",
  RECUSADO: "bg-gray-200 text-gray-800",
};

function CartaoPedido({
  pedido,
  processando,
  erro,
  onResponder,
}: {
  pedido: PedidoMatchRespostaApi;
  processando: boolean;
  erro: string | null;
  onResponder: (pedido: PedidoMatchRespostaApi, status: "ACEITO" | "RECUSADO") => void;
}) {
  const perfil = pedido.remetente;
  const areas = separarAreas(perfil.areasDeInteresse ?? "");
  const semestre = calcularSemestreAtual(perfil.anoDeIngresso, perfil.semestreDeIngresso);
  const pendente = pedido.status === "PENDENTE";

  return (
    <article className="relative rounded-xl bg-white px-5 pb-8 pt-14 shadow-sm sm:px-8 lg:min-h-[369px] lg:px-[58px] lg:pb-8 lg:pt-[38px]">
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
            Quer se conectar com você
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
          loading="eager"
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

      {pendente ? (
        <div className="mx-auto mt-8 flex max-w-[593px] flex-col gap-3 sm:flex-row lg:mt-[56px] lg:gap-[5px]">
          <button
            type="button"
            onClick={() => onResponder(pedido, "RECUSADO")}
            disabled={processando}
            className="h-[45px] flex-1 rounded-[20px] bg-[#d9d9d9] text-sm text-black transition hover:bg-gray-300 disabled:cursor-wait disabled:opacity-60"
          >
            Recusar
          </button>
          <button
            type="button"
            onClick={() => onResponder(pedido, "ACEITO")}
            disabled={processando}
            className="flex h-[45px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[#1e3a8a] px-3 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60"
          >
            <Image src="/matches/heart.png" alt="" width={25} height={22} />
            Aceitar Match e Ver Contato
          </button>
        </div>
      ) : (
        pedido.status === "RECUSADO" && (
          <p className="mx-auto mt-8 max-w-[593px] text-sm text-slate-500">
            Este pedido foi recusado.
          </p>
        )
      )}

      {processando && (
        <p className="mt-3 text-center text-sm text-slate-500" role="status">
          Atualizando pedido...
        </p>
      )}
      {erro && (
        <p className="mt-3 text-center text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}
    </article>
  );
}

export default function MatchesRecebidosPage() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<PedidoMatchRespostaApi[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [pedidoEmProcessamento, setPedidoEmProcessamento] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<{ pedidoId: string; mensagem: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function carregarPedidos() {
      setCarregando(true);
      setErroCarga(null);
      try {
        const resposta = await fetch(`${API_URL}/pedidos-match/recebidos`, {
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
          setErroCarga("Não foi possível carregar os matches recebidos.");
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

  const responderPedido = useCallback(
    async (pedido: PedidoMatchRespostaApi, status: "ACEITO" | "RECUSADO") => {
      setPedidoEmProcessamento(pedido.id);
      setErroAcao(null);
      try {
        const resposta = await fetch(`${API_URL}/pedidos-match/${pedido.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });

        if (resposta.status === 401 || resposta.status === 403) {
          router.replace("/login");
          return;
        }
        if (!resposta.ok) {
          setErroAcao({
            pedidoId: pedido.id,
            mensagem: "Não foi possível atualizar este pedido. Tente novamente.",
          });
          return;
        }

        const atualizado: PedidoMatchRespostaApi = await resposta.json();
        setPedidos((atuais) =>
          atuais.map((item) => (item.id === atualizado.id ? atualizado : item)),
        );
      } catch {
        setErroAcao({
          pedidoId: pedido.id,
          mensagem: "Não foi possível conectar ao servidor para atualizar o pedido.",
        });
      } finally {
        setPedidoEmProcessamento(null);
      }
    },
    [router],
  );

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
            href="/matches/enviados"
            className="text-sm font-semibold text-[#1e3a8a] transition hover:underline"
          >
            Enviados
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
            Quem quer Conectar com Você
          </h1>
          <p className="mt-2 text-base leading-snug text-black sm:text-xl lg:text-2xl">
            Estudantes que deram like no seu perfil ou solicitaram entrar no seu grupo de projeto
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
            Carregando matches recebidos...
          </p>
        )}

        {!carregando && !erroCarga && pedidos.length === 0 && (
          <div className="rounded-xl bg-white px-6 py-12 text-center">
            <h2 className="text-xl font-bold text-[#111827]">Nenhum match recebido por enquanto</h2>
            <p className="mt-2 text-slate-600">
              Quando alguém quiser se conectar com você, o pedido aparecerá aqui.
            </p>
          </div>
        )}

        {pedidos.length > 0 && (
          <div className="space-y-6">
            {pedidos.map((pedido) => (
              <CartaoPedido
                key={pedido.id}
                pedido={pedido}
                processando={pedidoEmProcessamento === pedido.id}
                erro={erroAcao?.pedidoId === pedido.id ? erroAcao.mensagem : null}
                onResponder={responderPedido}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
