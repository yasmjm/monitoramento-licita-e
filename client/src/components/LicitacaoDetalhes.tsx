import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Loader2, AlertCircle, CheckCircle, Calendar } from "lucide-react";
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Licitacao } from "@shared/types";

interface LicitacaoDetalhesProps {
  licitacao: Licitacao;
  onRefresh: (numeroLicitacao: string) => void;
  isRefreshing: boolean;
}

export default function LicitacaoDetalhes({
  licitacao,
  onRefresh,
  isRefreshing,
}: LicitacaoDetalhesProps) {
  const [searchParticipante, setSearchParticipante] = useState("");
  const [searchConteudo, setSearchConteudo] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  // Queries
  const { data: mensagens = [], isLoading: carregandoMensagens } = trpc.licitacoes.mensagens.useQuery(
    { licitacaoId: licitacao.id, limit: 500 },
    { refetchInterval: 30000 } // Atualizar a cada 30 segundos
  );

  const { data: ultimoLog } = trpc.licitacoes.ultimoLog.useQuery(
    { licitacaoId: licitacao.id },
    { refetchInterval: 10000 } // Atualizar a cada 10 segundos
  );

  // Filtrar mensagens
  const mensagensFiltradasFinal = useMemo(() => {
    return mensagens.filter((msg) => {
      const participanteMatch =
        searchParticipante === "" ||
        msg.participante.toLowerCase().includes(searchParticipante.toLowerCase());

      const conteudoMatch =
        searchConteudo === "" ||
        msg.mensagem.toLowerCase().includes(searchConteudo.toLowerCase());

      let dataMatch = true;
      if (dataInicio || dataFim) {
        const msgData = new Date(msg.dataHora);
        if (dataInicio) {
          const inicio = new Date(dataInicio);
          dataMatch = dataMatch && msgData >= inicio;
        }
        if (dataFim) {
          const fim = new Date(dataFim);
          fim.setHours(23, 59, 59, 999);
          dataMatch = dataMatch && msgData <= fim;
        }
      }

      return participanteMatch && conteudoMatch && dataMatch;
    });
  }, [mensagens, searchParticipante, searchConteudo, dataInicio, dataFim]);

  const participantesUnicos = useMemo(() => {
    return Array.from(new Set(mensagens.map((m) => m.participante))).sort();
  }, [mensagens]);

  return (
    <div className="space-y-6">
      {/* Header com Status */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="font-mono text-2xl">{licitacao.numeroLicitacao}</CardTitle>
              <CardDescription className="mt-2">
                {licitacao.totalMensagens} mensagens capturadas
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => onRefresh(licitacao.numeroLicitacao)}
                disabled={isRefreshing}
                variant="outline"
                size="sm"
              >
                {isRefreshing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Atualizando...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Atualizar
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">Status</p>
              <Badge variant={licitacao.status === "ativa" ? "default" : "secondary"}>
                {licitacao.status}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Última Atualização</p>
              <p className="text-sm font-medium">
                {format(new Date(licitacao.ultimaAtualizacao), "HH:mm:ss", { locale: ptBR })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Novas Mensagens</p>
              <p className="text-sm font-medium text-blue-600">{licitacao.novasMensagens}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Próximo Scraping</p>
              <p className="text-sm font-medium">
                {licitacao.proximoScrapingAgendado
                  ? format(new Date(licitacao.proximoScrapingAgendado), "HH:mm:ss", { locale: ptBR })
                  : "Não agendado"}
              </p>
            </div>
          </div>

          {/* Status do Último Scraping */}
          {ultimoLog && (
            <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                {ultimoLog.status === "sucesso" ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : ultimoLog.status === "erro" ? (
                  <AlertCircle className="w-4 h-4 text-red-600" />
                ) : (
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                )}
                <span className="text-sm font-medium">
                  {ultimoLog.status === "sucesso"
                    ? "Último scraping bem-sucedido"
                    : ultimoLog.status === "erro"
                      ? "Erro no último scraping"
                      : "Scraping em progresso"}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {ultimoLog.iniciadoEm &&
                  format(new Date(ultimoLog.iniciadoEm), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
              </p>
              {ultimoLog.erroMensagem && (
                <p className="text-xs text-red-600 mt-1">{ultimoLog.erroMensagem}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Participante</label>
              <Input
                placeholder="Filtrar por participante"
                value={searchParticipante}
                onChange={(e) => setSearchParticipante(e.target.value)}
                className="text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Conteúdo</label>
              <Input
                placeholder="Filtrar por conteúdo"
                value={searchConteudo}
                onChange={(e) => setSearchConteudo(e.target.value)}
                className="text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Data Início</label>
              <Input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Data Fim</label>
              <Input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-3">
            {mensagensFiltradasFinal.length} de {mensagens.length} mensagens
          </p>
        </CardContent>
      </Card>

      {/* Histórico de Mensagens */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Histórico de Mensagens</CardTitle>
        </CardHeader>
        <CardContent>
          {carregandoMensagens ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              <span className="text-sm text-slate-600">Carregando mensagens...</span>
            </div>
          ) : mensagensFiltradasFinal.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500">Nenhuma mensagem encontrada</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {mensagensFiltradasFinal.map((msg, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {msg.participante}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {format(new Date(msg.dataHora), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 break-words">{msg.mensagem}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
