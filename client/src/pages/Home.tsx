import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, RefreshCw, MessageSquare, AlertCircle, CheckCircle } from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import LicitacaoDetalhes from "@/components/LicitacaoDetalhes";

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const [novaLicitacao, setNovaLicitacao] = useState("");
  const [licitacaoSelecionada, setLicitacaoSelecionada] = useState<number | null>(null);

  // Queries
  const { data: licitacoes = [], isLoading: carregandoLicitacoes, refetch: refetchLicitacoes } = trpc.licitacoes.listar.useQuery();

  // Mutations
  const adicionarMutation = trpc.licitacoes.adicionar.useMutation({
    onSuccess: () => {
      setNovaLicitacao("");
      toast.success("Licitação adicionada com sucesso!");
      refetchLicitacoes();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao adicionar licitação");
    },
  });

  const removerMutation = trpc.licitacoes.remover.useMutation({
    onSuccess: () => {
      toast.success("Licitação removida com sucesso!");
      refetchLicitacoes();
      setLicitacaoSelecionada(null);
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao remover licitação");
    },
  });

  const refreshMutation = trpc.licitacoes.refresh.useMutation({
    onSuccess: (data) => {
      toast.success(data.mensagem);
      refetchLicitacoes();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao executar refresh");
    },
  });

  const handleAdicionarLicitacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaLicitacao.trim()) {
      toast.error("Digite o número da licitação");
      return;
    }
    adicionarMutation.mutate({ numeroLicitacao: novaLicitacao.trim() });
  };

  const handleRemover = (id: number) => {
    if (confirm("Tem certeza que deseja remover esta licitação?")) {
      removerMutation.mutate({ id });
    }
  };

  const handleRefresh = (numeroLicitacao: string) => {
    refreshMutation.mutate({ numeroLicitacao });
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  const licitacaoAtual = licitacoes.find((l) => l.id === licitacaoSelecionada);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Monitoramento de Licitações-e</h1>
          <p className="text-slate-600">Acompanhe em tempo real as mensagens do chat de licitações</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Painel Esquerdo - Lista de Licitações */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Licitações Monitoradas</CardTitle>
                <CardDescription>Adicione novas licitações para monitorar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Formulário de Adição */}
                <form onSubmit={handleAdicionarLicitacao} className="space-y-2">
                  <Input
                    placeholder="Número da licitação"
                    value={novaLicitacao}
                    onChange={(e) => setNovaLicitacao(e.target.value)}
                    disabled={adicionarMutation.isPending}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={adicionarMutation.isPending}
                  >
                    {adicionarMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Adicionando...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar
                      </>
                    )}
                  </Button>
                </form>

                {/* Lista de Licitações */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {carregandoLicitacoes ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                  ) : licitacoes.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">
                      Nenhuma licitação monitorada
                    </p>
                  ) : (
                    licitacoes.map((lic) => (
                      <div
                        key={lic.id}
                        onClick={() => setLicitacaoSelecionada(lic.id)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          licitacaoSelecionada === lic.id
                            ? "bg-blue-50 border-blue-300"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-sm font-semibold text-slate-900">
                              {lic.numeroLicitacao}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                variant={lic.status === "ativa" ? "default" : "secondary"}
                                className="text-xs"
                              >
                                {lic.status}
                              </Badge>
                              {lic.novasMensagens > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                  {lic.novasMensagens} nova{lic.novasMensagens > 1 ? "s" : ""}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              {lic.totalMensagens} mensagens
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemover(lic.id);
                            }}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                            title="Remover"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Painel Direito - Detalhes da Licitação */}
          <div className="lg:col-span-2">
            {licitacaoAtual ? (
              <LicitacaoDetalhes
                licitacao={licitacaoAtual}
                onRefresh={handleRefresh}
                isRefreshing={refreshMutation.isPending}
              />
            ) : (
              <Card>
                <CardContent className="flex items-center justify-center py-16">
                  <div className="text-center">
                    <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">
                      Selecione uma licitação para visualizar as mensagens
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
