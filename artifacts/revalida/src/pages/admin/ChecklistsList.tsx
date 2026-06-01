import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Plus, Search, ClipboardList, Pencil, Trash2, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { type Checklist } from "@/lib/checklistStorage";
import { listAllChecklists, deleteChecklistById } from "@/lib/checklistService";
import { useAuth } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function ChecklistsList() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadChecklists = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await listAllChecklists();
      setChecklists(data);
    } catch (e) {
      console.warn("[ChecklistsList] load error:", e);
      toast.error("Não foi possível carregar os checklists.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChecklists();
  }, [loadChecklists]);

  const handleDelete = async () => {
    if (!itemToDelete || !user?.id) return;
    setIsDeleting(true);
    try {
      await deleteChecklistById(itemToDelete, user.id);
      setChecklists((prev) => prev.filter((c) => c.id !== itemToDelete));
      toast.success("Checklist excluído com sucesso");
      setItemToDelete(null);
    } catch (e) {
      console.warn("[ChecklistsList] delete error:", e);
      toast.error("Erro ao excluir. Você só pode excluir checklists criados por você.");
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredChecklists = checklists.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.grandeArea.toLowerCase().includes(q) ||
      c.subarea.toLowerCase().includes(q)
    );
  });

  const grandeAreaCounts = checklists.reduce(
    (acc, c) => {
      acc[c.grandeArea] = (acc[c.grandeArea] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-1 pt-2 pb-1"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Checklists</h1>
          <p className="text-muted-foreground mt-1 font-medium">
            Estações de avaliação prática
          </p>
        </div>
        <Button
          onClick={() => setLocation("/admin/checklists/novo")}
          className="gradient-primary text-white border-0 shadow-sm whitespace-nowrap"
        >
          <Plus className="w-4 h-4 mr-2" />
          Criar novo checklist
        </Button>
      </motion.div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título ou área..."
            className="pl-9 h-11 bg-card rounded-xl border-border/50 shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {checklists.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1">
            <span className="inline-flex items-center rounded-full bg-muted/50 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground border">
              {checklists.length} checklists
            </span>
            {Object.entries(grandeAreaCounts).map(([area, count]) => (
              <span
                key={area}
                className="inline-flex items-center rounded-full bg-muted/50 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground border"
              >
                {count} {area}
              </span>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredChecklists.length === 0 ? (
            <Card className="flex flex-col items-center justify-center p-12 text-center rounded-2xl shadow-sm border-border/50 mt-4">
              <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center mb-4 opacity-90 shadow-md">
                <ClipboardList className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-2">Nenhum checklist encontrado</h3>
              <p className="text-muted-foreground mb-6 max-w-sm">
                {searchQuery
                  ? "Sua busca não retornou resultados."
                  : "Comece criando o primeiro checklist para a prova prática."}
              </p>
              {!searchQuery && (
                <Button
                  onClick={() => setLocation("/admin/checklists/novo")}
                  className="gradient-primary text-white border-0"
                >
                  Criar primeiro checklist
                </Button>
              )}
            </Card>
          ) : (
            filteredChecklists.map((c, i) => {
              const totalScore = c.pepBlocks.reduce(
                (sum, block) => sum + block.scoreAdequado,
                0,
              );

              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                >
                  <Card className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between sm:items-center rounded-2xl shadow-sm border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all">
                    <div
                      className="flex flex-col gap-1 cursor-pointer flex-1"
                      onClick={() => setLocation(`/admin/checklists/editar/${c.id}`)}
                    >
                      <h3 className="font-bold text-lg leading-tight hover:text-primary transition-colors line-clamp-2">
                        {c.title}
                      </h3>
                      <p className="text-sm font-medium text-muted-foreground">
                        {c.grandeArea} • {c.subarea}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                          {c.pepBlocks.length} blocos PEP
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 bg-muted rounded-md border">
                          {totalScore.toFixed(1)} pts
                        </span>
                        <span className="text-xs text-muted-foreground">
                          atualizado em{" "}
                          {new Date(c.updatedAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 self-end sm:self-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-foreground"
                        onClick={() => setLocation(`/admin/checklists/editar/${c.id}`)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <AlertDialog
                        open={itemToDelete === c.id}
                        onOpenChange={(open) => !open && setItemToDelete(null)}
                      >
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-destructive"
                            onClick={() => setItemToDelete(c.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir checklist?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita. O checklist "{c.title}" será
                              removido permanentemente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeleting}>
                              Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleDelete}
                              disabled={isDeleting}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              {isDeleting && (
                                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                              )}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
