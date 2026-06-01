import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Zap,
  Stethoscope,
  BookOpen,
  NotebookPen,
  Trophy,
  Award,
  CalendarRange,
  Sparkles,
  LifeBuoy,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { getLevelInfo } from "@/lib/levelSystem";
import { useEquippedTitle } from "@/hooks/useEquippedTitle";
import { TitleBadge } from "@/components/gamification/TitleBadge";
import { fetchUserAchievements } from "@/lib/achievementService";
import { getUserTitles } from "@/lib/titleService";

export default function Inicio() {
  const { user, profile, isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const { equippedTitle } = useEquippedTitle(user?.id);

  const [conquistas, setConquistas] = useState({ medals: 0, titles: 0, loaded: false });

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    Promise.all([
      fetchUserAchievements(user.id).catch(() => [] as Awaited<ReturnType<typeof fetchUserAchievements>>),
      getUserTitles(user.id).catch(() => [] as Awaited<ReturnType<typeof getUserTitles>>),
    ]).then(([achs, titles]) => {
      if (cancelled) return;
      setConquistas({ medals: achs.length, titles: titles.length, loaded: true });
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  const firstName =
    profile?.display_name ||
    profile?.name?.split(" ")[0] ||
    user?.displayName ||
    user?.name?.split(" ")[0] ||
    "Doutor";

  // XP vem do Supabase — mesma fonte usada em Conquistas e Rankings
  const xp = profile?.xp_total ?? 0;
  const info = useMemo(() => getLevelInfo(xp), [xp]);
  const streak = profile?.streak_atual ?? 0;

  const buttons = useMemo(() => {
    const grid = [
      {
        title: "Resumos",
        icon: BookOpen,
        subtitle: "Conteúdo essencial",
        colorClass: "border-[#3B82F6]",
        iconColor: "text-[#3B82F6]",
      },
      {
        title: "Notas",
        icon: NotebookPen,
        subtitle: "Suas anotações",
        colorClass: "border-[#EAB308]",
        iconColor: "text-[#EAB308]",
      },
      {
        title: "Rankings",
        icon: Trophy,
        subtitle: "Veja sua posição",
        colorClass: "border-[#8B5CF6]",
        iconColor: "text-[#8B5CF6]",
      },
      {
        title: "Conquistas",
        icon: Award,
        subtitle: "Medalhas e marcos",
        colorClass: "border-[#10B981]",
        iconColor: "text-[#10B981]",
      },
      {
        title: "Plano de estudos",
        icon: CalendarRange,
        subtitle: "Sua rotina",
        colorClass: "border-[#06B6D4]",
        iconColor: "text-[#06B6D4]",
      },
      {
        title: "Assistente IA",
        icon: Sparkles,
        subtitle: "Tire dúvidas",
        colorClass: "border-[#6366F1]",
        iconColor: "text-[#6366F1]",
      },
      {
        title: "Ajuda",
        icon: LifeBuoy,
        subtitle: "Suporte e FAQ",
        colorClass: "border-[#6B7280]",
        iconColor: "text-[#6B7280]",
      },
    ];
    if (isAdmin) {
      grid.unshift({
        title: "Painel Admin",
        icon: ShieldCheck,
        subtitle: "Gerenciar conteúdos",
        colorClass: "border-[#6366F1]",
        iconColor: "text-[#6366F1]",
      });
    }
    return grid;
  }, [isAdmin]);

  const handleCtaClick = () => setLocation("/treino");

  const handleGridClick = (title: string) => {
    switch (title) {
      case "Painel Admin":
        return setLocation("/admin");
      case "Resumos":
        return setLocation("/resumos");
      case "Notas":
        return setLocation("/notas");
      case "Plano de estudos":
        return setLocation("/plano");
      case "Rankings":
        return setLocation("/rankings");
      case "Conquistas":
        return setLocation("/conquistas");
      case "Ajuda":
        return setLocation("/ajuda");
      default:
        return toast.info(`Em breve: ${title}`);
    }
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* 1. Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="px-1 pt-2 pb-1"
      >
        <h1 className="text-3xl font-bold tracking-tight">
          Bem-vindo de volta, {firstName}
        </h1>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-muted-foreground font-medium">Pronto para evoluir hoje?</p>
          {equippedTitle && (
            <TitleBadge title={equippedTitle} size="sm" />
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 2. Streak Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="p-5 flex justify-between items-center rounded-2xl shadow-sm border-border/50 bg-card/70 backdrop-blur-md hover:shadow-md transition-shadow h-full">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Sequência diária
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tabular-nums text-foreground">
                  {streak}
                </span>
                <span className="text-sm font-bold text-muted-foreground">
                  {streak === 1 ? "dia" : "dias"}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-medium mt-0.5">
                {streak === 0 ? "Comece hoje sua sequência" : "Mantenha o ritmo amanhã!"}
              </span>
            </div>
            <div className="w-12 h-12 rounded-full flex items-center justify-center gradient-primary glow-primary shadow-lg shrink-0">
              <Zap className="text-white h-5 w-5 fill-current" />
            </div>
          </Card>
        </motion.div>

        {/* 3. Progress / Level Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className="p-5 rounded-2xl shadow-sm border-border/50 bg-card/70 backdrop-blur-md flex flex-col gap-3 hover:shadow-md transition-shadow h-full">
            {/* Header */}
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Progresso geral
                </span>
                <span className="text-base font-bold text-foreground leading-tight mt-0.5">
                  {info.name}
                </span>
              </div>
              <div className="shrink-0 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-extrabold border border-primary/20 tabular-nums">
                Nível {info.level}
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-2">
              <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${info.pct}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-500 to-purple-500"
                />
              </div>
              <div className="flex justify-between items-center text-xs text-muted-foreground font-medium">
                <span className="tabular-nums">
                  {info.xpInCurrentLevel.toLocaleString("pt-BR")}
                  {" / "}
                  {info.xpForCurrentLevel.toLocaleString("pt-BR")} XP
                </span>
                <span className="tabular-nums text-right">
                  {info.xpRestante > 0
                    ? `${info.xpRestante.toLocaleString("pt-BR")} XP → Nível ${info.level + 1}`
                    : "Nível máximo!"}
                </span>
              </div>
            </div>

            {/* Total XP */}
            <div className="flex items-center gap-1.5 pt-0.5 border-t border-border/40">
              <span className="text-[11px] text-muted-foreground font-medium">
                Total acumulado:
              </span>
              <span className="text-[11px] font-extrabold tabular-nums text-primary">
                {xp.toLocaleString("pt-BR")} XP
              </span>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* 4. MAIN CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.99 }}
        className="cursor-pointer group"
        onClick={handleCtaClick}
      >
        <div className="relative min-h-[120px] rounded-2xl p-6 flex justify-between items-center gradient-primary shadow-lg glow-primary overflow-hidden border border-white/10">
          <div className="absolute top-[-50%] right-[-10%] w-[150%] h-[200%] bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.2)_0%,transparent_60%)] pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-1">
            <h2 className="text-2xl font-bold text-white tracking-tight">Iniciar treino</h2>
            <p className="text-white/80 text-sm font-medium">
              Simule estações da prova prática
            </p>
          </div>

          <div className="relative z-10 opacity-80 group-hover:opacity-100 transition-opacity flex items-center justify-center transform group-hover:scale-110 duration-300">
            <Stethoscope className="w-14 h-14 text-white" strokeWidth={1.5} />
            <ArrowRight className="absolute -bottom-2 -right-2 w-5 h-5 text-white/60 group-hover:text-white group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      </motion.div>

      {/* 5. GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
        {buttons.map((btn, i) => {
          const Icon = btn.icon;
          return (
            <motion.div
              key={btn.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 + i * 0.05 }}
              className="h-full"
            >
              <Card
                className="relative h-full p-4 flex flex-col gap-3 rounded-xl shadow-sm border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden group"
                onClick={() => handleGridClick(btn.title)}
              >
                <div
                  className={`absolute top-0 left-0 w-full h-[3px] border-t-[3px] ${btn.colorClass}`}
                />
                <div className="flex-1 flex flex-col items-start gap-2 pt-1">
                  <Icon
                    className={`w-[22px] h-[22px] ${btn.iconColor} group-hover:scale-110 transition-transform`}
                    strokeWidth={1.5}
                  />
                  <div className="flex flex-col mt-1">
                    <span className="font-bold text-card-foreground leading-tight text-[15px]">
                      {btn.title}
                    </span>
                    {btn.title === "Conquistas" && conquistas.loaded ? (
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[10px] font-semibold text-muted-foreground">🏅 {conquistas.medals}/12</span>
                        <span className="text-muted-foreground/40 text-[10px]">·</span>
                        <span className="text-[10px] font-semibold text-muted-foreground">🏆 {conquistas.titles}</span>
                      </div>
                    ) : (
                      <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
                        {btn.subtitle}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
