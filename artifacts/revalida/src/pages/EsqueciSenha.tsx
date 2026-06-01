import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/lib/supabase";
import { BrandMark } from "@/components/BrandMark";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CheckCircle2, ArrowLeft, Mail } from "lucide-react";

const schema = z.object({
  email: z.string().email("E-mail inválido"),
});

export default function EsqueciSenha() {
  const [enviado, setEnviado] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setIsLoading(true);
    setErro(null);

    const redirectTo =
      window.location.origin +
      (import.meta.env.BASE_URL ?? "/").replace(/\/$/, "") +
      "/redefinir-senha";

    const { error } = await supabase.auth.resetPasswordForEmail(
      values.email.trim(),
      { redirectTo },
    );

    setIsLoading(false);

    if (error) {
      setErro("Não foi possível enviar o e-mail. Verifique o endereço e tente novamente.");
      return;
    }

    setEnviado(true);
  };

  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center p-4 bg-background overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full gradient-primary opacity-10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full gradient-primary opacity-10 blur-[100px] pointer-events-none" />

      <Card className="w-full max-w-md z-10 border-border/50 shadow-2xl backdrop-blur-sm bg-card/95">
        <CardHeader className="space-y-6 pb-4">
          <BrandMark />
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-bold">Recuperar senha</h1>
            <p className="text-sm text-muted-foreground">
              Informe seu e-mail cadastrado para receber o link de redefinição
            </p>
          </div>
        </CardHeader>

        <CardContent>
          {enviado ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <div>
                <p className="font-semibold text-base">E-mail enviado!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Verifique sua caixa de entrada e clique no link para criar uma nova senha.
                </p>
              </div>
              <Link href="/login">
                <Button variant="outline" className="mt-2 gap-2">
                  <ArrowLeft className="w-4 h-4" /> Voltar ao login
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                            <Input
                              placeholder="seu@email.com"
                              {...field}
                              className="h-11 bg-background pl-9"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {erro && (
                    <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                      {erro}
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-11 text-base gradient-primary hover:opacity-90 glow-primary border-0 mt-2"
                    disabled={isLoading}
                  >
                    {isLoading ? "Enviando..." : "Enviar link de redefinição"}
                  </Button>
                </form>
              </Form>

              <div className="mt-5 text-center">
                <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors">
                  <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao login
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
