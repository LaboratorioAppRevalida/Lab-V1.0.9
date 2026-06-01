import { useRef, useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { formatInitials } from "@/lib/format";
import {
  LogOut,
  User as UserIcon,
  Mail,
  Calendar,
  MapPin,
  Phone,
  ShieldCheck,
  Pencil,
  X,
  Camera,
  Loader2,
  Check,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { uploadFile, resolveImage } from "@/lib/storageService";
import { logError } from "@/lib/errorLogger";
import { getUserTitles, equipTitle, type DbTitle, type DbUserTitle } from "@/lib/titleService";
import { TitleBadge } from "@/components/gamification/TitleBadge";
import {
  fetchAchievements,
  fetchUserAchievements,
  type DbAchievement,
} from "@/lib/achievementService";
import { AchievementBadge, type AchievementBadgeData } from "@/components/gamification/AchievementBadge";
import { ACHIEVEMENTS } from "@/lib/gamificationStorage";

type EditForm = {
  name: string;
  display_name: string;
  city_uf: string;
  phone: string;
  birth_date: string;
};

export default function Perfil() {
  const { user, profile, logout, updateProfile, reloadProfile } = useAuth();
  const [, setLocation] = useLocation();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<EditForm>({
    name: "",
    display_name: "",
    city_uf: "",
    phone: "",
    birth_date: "",
  });

  const [userTitles, setUserTitles]         = useState<(DbUserTitle & { title: DbTitle })[]>([]);
  const [equippingId, setEquippingId]       = useState<string | null>(null);
  const [allAchs, setAllAchs]               = useState<DbAchievement[]>([]);
  const [unlockedAchSlugs, setUnlockedAchSlugs] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      getUserTitles(user.id).catch(() => [] as (DbUserTitle & { title: DbTitle })[]),
      fetchAchievements().catch(() => [] as DbAchievement[]),
      fetchUserAchievements(user.id).catch(() => [] as Awaited<ReturnType<typeof fetchUserAchievements>>),
    ]).then(([titles, achs, userAchs]) => {
      setUserTitles(titles);
      setAllAchs(achs);
      setUnlockedAchSlugs(new Set(userAchs.map((ua) => ua.achievement.slug)));
    });
  }, [user?.id]);

  const handleEquip = async (titleId: string) => {
    if (!user?.id || equippingId) return;
    setEquippingId(titleId);
    try {
      await equipTitle(user.id, titleId);
      const updated = await getUserTitles(user.id);
      setUserTitles(updated);
      toast.success("Título equipado!");
    } catch {
      toast.error("Erro ao equipar título");
    } finally {
      setEquippingId(null);
    }
  };

  const isAdmin = user?.role === "admin";
  const avatarUrl = profile?.avatar_url ?? user?.avatarUrl;
  const [avatarVersion, setAvatarVersion] = useState(0);
  const resolvedAvatarSrc = avatarUrl
    ? resolveImage(avatarUrl, "avatars") + (avatarVersion ? `?v=${avatarVersion}` : "")
    : "";

  const handleLogout = async () => {
    await logout();
    toast.info("Você saiu da sua conta");
    setLocation("/login");
  };

  const handleEdit = () => {
    setForm({
      name: user?.name ?? "",
      display_name: user?.displayName ?? "",
      city_uf: user?.cityUf ?? "",
      phone: user?.phone ?? "",
      birth_date: user?.birthDate ?? "",
    });
    setEditing(true);
  };

  const handleCancel = () => setEditing(false);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("O nome é obrigatório");
      return;
    }
    setSaving(true);
    const success = await updateProfile({
      name: form.name.trim(),
      display_name: form.display_name.trim() || null,
      city_uf: form.city_uf.trim() || null,
      phone: form.phone.trim() || null,
      birth_date: form.birth_date || null,
    });
    setSaving(false);
    if (success) {
      toast.success("Perfil atualizado!");
      setEditing(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validar tipo e tamanho (máx 5MB)
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("A imagem deve ter no máximo 5MB.");
      return;
    }

    setUploadingAvatar(true);

    const result = await uploadFile({ file, bucket: "avatars", userId: user.id, slug: "avatar" });

    if (result.error) {
      toast.error("Falha no upload da foto. Verifique se o bucket 'avatars' está configurado.");
      logError("avatar_upload_failure", result.error, user.id);
      setUploadingAvatar(false);
      e.target.value = "";
      return;
    }

    const saved = await updateProfile({ avatar_url: result.storagePath });
    if (saved) {
      await reloadProfile();
      setAvatarVersion(Date.now());
      toast.success("Foto de perfil atualizada!");
    } else {
      toast.error("Foto enviada, mas não foi possível salvar a URL.");
    }

    setUploadingAvatar(false);
    e.target.value = "";
  };

  if (!user) {
    return (
      <div className="flex flex-col gap-6">
        <div className="px-1 pt-2 pb-1">
          <h1 className="text-3xl font-bold tracking-tight">Perfil</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="px-1 pt-2 pb-1">
        <h1 className="text-3xl font-bold tracking-tight">Perfil</h1>
        <p className="text-muted-foreground mt-1 font-medium">Gerencie suas informações</p>
      </div>

      <Card className="overflow-hidden border-border/50 shadow-sm">
        <div className="h-24 w-full gradient-primary opacity-20" />
        <CardContent className="pt-0 relative">

          {/* Avatar + nome */}
          <div className="flex flex-col items-center -mt-12 mb-6">
            {/* Avatar com botão de upload */}
            <div className="relative mb-4">
              <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                {resolvedAvatarSrc && (
                  <AvatarImage src={resolvedAvatarSrc} alt={user.name} className="object-cover" />
                )}
                <AvatarFallback className="gradient-primary text-white text-3xl font-bold">
                  {formatInitials(user.name)}
                </AvatarFallback>
              </Avatar>

              {/* Botão câmera sobreposto */}
              <button
                onClick={handleAvatarClick}
                disabled={uploadingAvatar}
                aria-label="Alterar foto de perfil"
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-background border-2 border-border/70 flex items-center justify-center shadow-sm hover:bg-muted transition-colors disabled:opacity-60"
              >
                {uploadingAvatar
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                  : <Camera className="w-3.5 h-3.5 text-muted-foreground" />
                }
              </button>

              {/* Input oculto */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>

            <h2 className="text-2xl font-bold text-center">{user.name}</h2>
            {user.displayName && user.displayName !== user.name && (
              <p className="text-muted-foreground font-medium mt-1">"{user.displayName}"</p>
            )}
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
              {isAdmin ? "Administrador" : "Estudante"}
            </div>
          </div>

          {/* Seção de informações */}
          {!editing ? (
            /* ── MODO VISUALIZAÇÃO ── */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-semibold text-lg">Informações Pessoais</h3>
                <Button variant="outline" size="sm" onClick={handleEdit} className="gap-1.5 h-8">
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium leading-none mb-1">E-mail</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </div>

                {user.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">Telefone</p>
                      <p className="text-sm text-muted-foreground">{user.phone}</p>
                    </div>
                  </div>
                )}

                {user.birthDate && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">Data de nascimento</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(user.birthDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                      </p>
                    </div>
                  </div>
                )}

                {(user.cityUf || user.country) && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">Localização</p>
                      <p className="text-sm text-muted-foreground">
                        {[user.cityUf, user.country].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ── MODO EDIÇÃO ── */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-semibold text-lg">Editar perfil</h3>
                <Button variant="ghost" size="sm" onClick={handleCancel} className="gap-1.5 h-8 text-muted-foreground">
                  <X className="w-3.5 h-3.5" /> Cancelar
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="name">Nome completo <span className="text-destructive">*</span></Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Seu nome"
                    className="h-10 bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="display_name">Apelido / Nickname</Label>
                  <Input
                    id="display_name"
                    value={form.display_name}
                    onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
                    placeholder="Como você quer ser chamado"
                    className="h-10 bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="city_uf">Cidade / Estado</Label>
                  <Input
                    id="city_uf"
                    value={form.city_uf}
                    onChange={(e) => setForm((f) => ({ ...f, city_uf: e.target.value }))}
                    placeholder="Ex: São Paulo/SP"
                    className="h-10 bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="h-10 bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <Label htmlFor="birth_date">Data de nascimento</Label>
                  <Input
                    id="birth_date"
                    type="date"
                    value={form.birth_date}
                    onChange={(e) => setForm((f) => ({ ...f, birth_date: e.target.value }))}
                    className="h-10 bg-background"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 h-11 gradient-primary text-white border-0 glow-primary disabled:opacity-70"
                >
                  {saving ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando…</>
                  ) : (
                    <><Check className="w-4 h-4 mr-2" /> Salvar alterações</>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Meus Títulos */}
          {userTitles.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h3 className="font-semibold text-base">Meus Títulos</h3>
                <span className="text-xs text-muted-foreground font-medium ml-auto">
                  {userTitles.length} desbloqueado{userTitles.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {userTitles.map((ut) => {
                  const isEquipped = ut.is_equipped;
                  const isLoading = equippingId === ut.title_id;
                  return (
                    <button
                      key={ut.id}
                      onClick={() => !isEquipped && handleEquip(ut.title_id)}
                      disabled={isEquipped || !!equippingId}
                      title={isEquipped ? "Equipado" : "Equipar"}
                      className={[
                        "transition-all rounded-full border",
                        isEquipped
                          ? "ring-2 ring-offset-1 cursor-default opacity-100"
                          : "opacity-70 hover:opacity-100 hover:scale-105 cursor-pointer",
                        isLoading ? "animate-pulse" : "",
                      ].join(" ")}
                      style={{ borderColor: ut.title.color, outlineColor: ut.title.color }}
                    >
                      <TitleBadge title={ut.title} size="md" />
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Clique num título para equipá-lo. O título equipado aparece no seu perfil e rankings.
              </p>
            </div>
          )}

          {/* Minhas Medalhas */}
          {(() => {
            const TIER_ORDER: Record<string, number> = { platina: 0, ouro: 1, prata: 2, bronze: 3 };
            const source = allAchs.length > 0 ? allAchs : ACHIEVEMENTS.map((a) => ({
              id: a.id, slug: a.id, title: a.titulo, description: a.descricao,
              tier: a.tier, icon: null, color: null,
              required_streak: a.requiredStreak ?? null,
              required_stations: a.requiredEstacoes ?? null,
              required_average: a.requiredMedia ?? null,
              is_active: true, created_at: "", updated_at: "",
            } as DbAchievement));

            const sorted = [...source].sort((a, b) => {
              const tierDiff = (TIER_ORDER[a.tier] ?? 4) - (TIER_ORDER[b.tier] ?? 4);
              if (tierDiff !== 0) return tierDiff;
              const aU = unlockedAchSlugs.has(a.slug);
              const bU = unlockedAchSlugs.has(b.slug);
              return aU === bU ? 0 : aU ? -1 : 1;
            });

            const badgeData = (a: DbAchievement): AchievementBadgeData => ({
              id: a.id, slug: a.slug, title: a.title, description: a.description,
              tier: a.tier as AchievementBadgeData["tier"],
              icon: a.icon, color: a.color,
              requirementLabel: a.required_streak
                ? `${a.required_streak} dias seguidos`
                : a.required_stations
                  ? `${a.required_stations} estações`
                  : a.required_average
                    ? `Média ${a.required_average.toFixed(1)}`
                    : undefined,
            });

            return (
              <div className="mt-6 pt-6 border-t">
                <div className="flex items-center gap-2 mb-3">
                  <Trophy className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-semibold text-base">Minhas Medalhas</h3>
                  <span className="text-xs text-muted-foreground font-medium ml-auto">
                    {unlockedAchSlugs.size} / {source.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {sorted.map((a) => (
                    <AchievementBadge
                      key={a.slug}
                      achievement={badgeData(a)}
                      unlocked={unlockedAchSlugs.has(a.slug)}
                    />
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Logout */}
          <div className="mt-8 pt-6 border-t flex justify-center">
            <Button variant="destructive" onClick={handleLogout} className="w-full sm:w-auto min-w-[200px] h-11">
              <LogOut className="w-4 h-4 mr-2" />
              Sair da conta
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
