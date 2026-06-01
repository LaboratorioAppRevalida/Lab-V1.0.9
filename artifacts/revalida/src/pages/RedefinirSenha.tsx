import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/lib/supabase";
import { BrandMark } from "@/components/BrandMark";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

const schema = z
  .object({
    senha: z.string().min(6, "A senha deve ter ao menos 6 caracteres"),
    confirmacao: z.string().min(1, "Confirme a nova senha"),
  })
  .refine((d) => d.senha === d.confirmacao, {
    message: "As senhas não coincidem",
    path: ["confirmacao"],
  });

type FormValues = z.infer<typeof schema>;

export default function RedefinirSenha() {
  const [, setLocation] = useLocation();
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [showSenha, setShowSenha] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { senha: "", confirmacao: "" },
  });

  // Aguarda o evento PASSWORD_RECOVERY do Supabase (disparado quando o hash da URL é detectado)
  useEffect(() => {
    // Verificar sessão atual (pode já ter sido parseada pelo supabase)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setIsReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setIsReady(true);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password: values.senha });
    setIsLoading(false);

    if (error) {
      toast.error("Não foi possível redefinir a senha. O link pode ter expirado.");
      return;
    }

    setConcluido(true);
    toast.success("Senha redefinida com sucesso!");
    setTimeout(() => {
      supabase.auth.signOut().then(() => setLocation("/login"));
    }, 2000);
  };

  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center p-4 bg-background overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full gradient-primary opacity-10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full gradient-primary opacity-10 blur-[100px] pointer-events-none" />

      <Card className="w-full max-w-md z-10 border-border/50 shadow-2xl backdrop-blur-sm bg-card/95">
        <CardHeader className="space-y-6 pb-4">
          <BrandMark />
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-bold">Nova senha</h1>
            <p className="text-sm text-muted-foreground">
              Crie uma senha segura para sua conta
            </p>
          </div>
        </CardHeader>

        <CardContent>
          {concluido ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <div>
                <p className="font-semibold text-base">Senha redefinida!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Redirecionando para o login…
                </p>
              </div>
            </div>
          ) : !isReady ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Verificando link de redefinição…</p>
              <p className="text-xs text-muted-foreground/60 text-center max-w-xs">
                Se esta tela não avançar, o link pode ter expirado. Solicite um novo link na tela anterior.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => setLocation("/esqueci-senha")}
              >
                Solicitar novo link
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="senha"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nova senha</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showSenha ? "text" : "password"}
                            placeholder="••••••••"
                            {...field}
                            className="h-11 bg-background pr-10"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowSenha((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="confirmacao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirmar nova senha</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showConfirm ? "text" : "password"}
                            placeholder="••••••••"
                            {...field}
                            className="h-11 bg-background pr-10"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowConfirm((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-11 text-base gradient-primary hover:opacity-90 glow-primary border-0 mt-2"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando…</>
                  ) : (
                    "Salvar nova senha"
                  )}
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
