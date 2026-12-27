"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  Sparkles,
  Trash2,
  Upload,
  UserCog,
  X,
} from "lucide-react";
import { signOutAction } from "@/app/perfil/actions";
import {
  ASCENDANCY_AVATAR_OPTIONS,
  CLASS_AVATAR_OPTIONS,
  MAX_AVATAR_DATA_URL_LENGTH,
} from "@/lib/class-avatars";

export interface HeaderProfileUser {
  id: string;
  name: string;
  username: string;
  email: string;
  image: string | null;
  hasPassword: boolean;
}

interface ProfileModalButtonProps {
  user: HeaderProfileUser;
}

type ModalTab = "avatar" | "account" | "password";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      el.src = objectUrl;
    });

    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Não foi possível processar a imagem no navegador.");
    }

    // Recorte quadrado centralizado
    const minDim = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minDim) / 2;
    const sy = (img.naturalHeight - minDim) / 2;

    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

    let dataUrl = canvas.toDataURL("image/webp", 0.85);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    }
    if (dataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    }
    if (dataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
      throw new Error("A imagem ainda ficou muito grande. Tente outra foto.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ProfileModalButton({ user }: ProfileModalButtonProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<ModalTab>("avatar");

  // Estado sincronizado do perfil exibido no botão e no cabeçalho do modal
  const [savedName, setSavedName] = useState(user.name);
  const [savedUsername, setSavedUsername] = useState(user.username);
  const [savedImage, setSavedImage] = useState<string | null>(user.image);
  const [hasPassword, setHasPassword] = useState(user.hasPassword);

  // Sincroniza quando o Server Component re-renderiza
  useEffect(() => {
    setSavedName(user.name);
    setSavedUsername(user.username);
    setSavedImage(user.image);
    setHasPassword(user.hasPassword);
  }, [user.name, user.username, user.image, user.hasPassword]);

  // Estado da aba Avatar
  const [draftImage, setDraftImage] = useState<string | null>(user.image);
  const [avatarGroup, setAvatarGroup] = useState<"classes" | "ascendancies">(
    "classes"
  );
  const [ascClassFilter, setAscClassFilter] = useState<string>("all");
  const [processingUpload, setProcessingUpload] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Estado da aba Dados da Conta
  const [nameInput, setNameInput] = useState(user.name);
  const [usernameInput, setUsernameInput] = useState(user.username);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Estado da aba Senha
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const openModal = () => {
    setDraftImage(savedImage);
    setNameInput(savedName);
    setUsernameInput(savedUsername);
    setAvatarFeedback(null);
    setProfileFeedback(null);
    setPasswordFeedback(null);
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarFeedback({
        type: "error",
        text: "Selecione um arquivo de imagem válido (PNG, JPG ou WebP).",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setAvatarFeedback({
        type: "error",
        text: "A imagem deve ter no máximo 10 MB antes da otimização.",
      });
      return;
    }

    setProcessingUpload(true);
    setAvatarFeedback(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setDraftImage(dataUrl);
    } catch (err) {
      setAvatarFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Não foi possível processar a foto selecionada.",
      });
    } finally {
      setProcessingUpload(false);
    }
  };

  const handleSaveAvatar = async () => {
    setSavingAvatar(true);
    setAvatarFeedback(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: draftImage }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { image?: string | null };
      };

      if (!res.ok) {
        setAvatarFeedback({
          type: "error",
          text: data.error ?? "Não foi possível salvar o avatar.",
        });
        return;
      }

      const nextImg = data.user?.image ?? null;
      setSavedImage(nextImg);
      setDraftImage(nextImg);
      setAvatarFeedback({
        type: "success",
        text: nextImg
          ? "Avatar atualizado com sucesso!"
          : "Avatar removido. Suas iniciais voltaram a ser exibidas.",
      });
      router.refresh();
    } catch {
      setAvatarFeedback({
        type: "error",
        text: "Erro de comunicação ao salvar o avatar.",
      });
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameInput.trim(),
          username: usernameInput.trim().toLowerCase().replace(/^@/, ""),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { name?: string; username?: string };
      };

      if (!res.ok) {
        setProfileFeedback({
          type: "error",
          text: data.error ?? "Não foi possível atualizar os dados da conta.",
        });
        return;
      }

      if (data.user?.name) {
        setSavedName(data.user.name);
        setNameInput(data.user.name);
      }
      if (data.user?.username) {
        setSavedUsername(data.user.username);
        setUsernameInput(data.user.username);
      }
      setProfileFeedback({
        type: "success",
        text: "Dados da conta atualizados com sucesso!",
      });
      router.refresh();
    } catch {
      setProfileFeedback({
        type: "error",
        text: "Erro de comunicação ao salvar o perfil.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: "error",
        text: "A nova senha deve ter pelo menos 8 caracteres.",
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        type: "error",
        text: "A confirmação da nova senha não confere.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPasswordFeedback({
          type: "error",
          text: data.error ?? "Não foi possível alterar sua senha.",
        });
        return;
      }

      setHasPassword(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordFeedback({
        type: "success",
        text: "Senha atualizada com sucesso!",
      });
    } catch {
      setPasswordFeedback({
        type: "error",
        text: "Erro de comunicação ao alterar a senha.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const avatarDirty = draftImage !== savedImage;
  const firstName = savedName.trim().split(/\s+/)[0] ?? "Meu Perfil";

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#f2bf43]/50 bg-[#f2bf43]/15 px-2.5 py-1.5 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] sm:px-3 sm:text-sm"
        aria-label="Abrir configurações da conta e perfil"
      >
        {savedImage ? (
          <img
            src={savedImage}
            alt={savedName}
            className="h-6 w-6 rounded-md object-cover ring-1 ring-[#f2bf43]/40"
          />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f2bf43]/25 font-display text-[11px] font-extrabold">
            {getInitials(savedName)}
          </span>
        )}
        <span className="hidden max-w-[110px] truncate sm:inline">
          {firstName}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeModal();
          }
        }}
        aria-labelledby="profile-modal-title"
        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#1b1b2b] p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-[#232333] via-[#1e1e30] to-[#171726] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {savedImage ? (
              <img
                src={savedImage}
                alt={savedName}
                className="h-12 w-12 shrink-0 rounded-xl border border-[#f2bf43]/40 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f2bf43]/40 bg-gradient-to-br from-[#f2bf43]/25 to-[#fc7c00]/15 font-display text-base font-extrabold text-[#f2bf43]">
                {getInitials(savedName)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="profile-modal-title"
                  className="truncate font-display text-base font-extrabold text-white sm:text-lg"
                >
                  {savedName}
                </h2>
                <span className="rounded-md border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#f2bf43]">
                  @{savedUsername}
                </span>
              </div>
              <p className="truncate text-xs text-[#a9a9b8]">
                {user.email || "Conta conectada"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
            aria-label="Fechar modal do perfil"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Abas internas */}
        <div
          role="tablist"
          aria-label="Configurações da conta"
          className="flex items-center gap-1.5 border-b border-white/10 bg-[#171726]/70 px-5 py-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "avatar"}
            onClick={() => setActiveTab("avatar")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "avatar"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#363647]/70 hover:text-white"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Foto & Avatar
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "account"}
            onClick={() => setActiveTab("account")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "account"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#363647]/70 hover:text-white"
            }`}
          >
            <UserCog className="h-3.5 w-3.5" />
            Dados da Conta
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "password"}
            onClick={() => setActiveTab("password")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "password"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#363647]/70 hover:text-white"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Senha
          </button>
        </div>

        {/* Corpo com rolagem interna */}
        <div className="max-h-[62vh] overflow-y-auto p-5">
          {activeTab === "avatar" && (
            <div className="space-y-5">
              {/* Prévia + Upload */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#232333] p-4">
                <div className="flex items-center gap-4">
                  {draftImage ? (
                    <img
                      src={draftImage}
                      alt="Pré-visualização do avatar"
                      className="h-16 w-16 rounded-2xl border-2 border-[#f2bf43]/60 object-cover shadow-lg"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#f2bf43]/40 bg-gradient-to-br from-[#f2bf43]/25 to-[#fc7c00]/15 font-display text-xl font-extrabold text-[#f2bf43]">
                      {getInitials(savedName)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-white">
                      Sua foto de perfil
                    </p>
                    <p className="mt-0.5 text-xs text-[#a9a9b8]">
                      Envie uma imagem do seu dispositivo ou escolha uma classe
                      do PoE 2 abaixo.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={processingUpload}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f2bf43]/50 bg-[#f2bf43]/15 px-3 py-2 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] disabled:opacity-50"
                  >
                    {processingUpload ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {processingUpload ? "Processando..." : "Carregar Foto"}
                  </button>

                  {draftImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftImage(null);
                        setAvatarFeedback(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#171726] px-3 py-2 text-xs font-semibold text-[#ceced6] transition hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  )}
                </div>
              </div>

              {/* Seletor: Classes vs Ascendências */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#a9a9b8]">
                    <Sparkles className="h-3.5 w-3.5 text-[#f2bf43]" />
                    Avatares de Path of Exile 2
                  </div>

                  <div className="inline-flex rounded-lg border border-white/10 bg-[#171726] p-0.5">
                    <button
                      type="button"
                      onClick={() => setAvatarGroup("classes")}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                        avatarGroup === "classes"
                          ? "bg-[#363647] text-white"
                          : "text-[#a9a9b8] hover:text-white"
                      }`}
                    >
                      Classes ({CLASS_AVATAR_OPTIONS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarGroup("ascendancies")}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                        avatarGroup === "ascendancies"
                          ? "bg-[#363647] text-white"
                          : "text-[#a9a9b8] hover:text-white"
                      }`}
                    >
                      Ascendências ({ASCENDANCY_AVATAR_OPTIONS.length})
                    </button>
                  </div>
                </div>

                {avatarGroup === "classes" ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {CLASS_AVATAR_OPTIONS.map((cls) => {
                      const selected = draftImage === cls.src;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => {
                            setDraftImage(cls.src);
                            setAvatarFeedback(null);
                          }}
                          className={`group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-2.5 text-center transition ${
                            selected
                              ? "border-[#f2bf43] bg-[#f2bf43]/15 ring-1 ring-[#f2bf43]/40"
                              : "border-white/10 bg-[#232333] hover:border-white/25 hover:bg-[#2c2c40]"
                          }`}
                        >
                          <div className="relative">
                            <img
                              src={cls.src}
                              alt={cls.labelPt}
                              className="h-14 w-14 rounded-full object-cover ring-2 ring-black/40 transition group-hover:scale-105"
                            />
                            {selected && (
                              <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#f2bf43] text-[#12121f] shadow">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              selected ? "text-[#f2bf43]" : "text-[#e2e2ea]"
                            }`}
                          >
                            {cls.labelPt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Filtro rápido por classe */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAscClassFilter("all")}
                        className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                          ascClassFilter === "all"
                            ? "bg-[#f2bf43] text-[#12121f]"
                            : "border border-white/10 bg-[#232333] text-[#ceced6] hover:text-white"
                        }`}
                      >
                        Todas
                      </button>
                      {CLASS_AVATAR_OPTIONS.map((cls) => (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => setAscClassFilter(cls.id)}
                          className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                            ascClassFilter === cls.id
                              ? "bg-[#f2bf43] text-[#12121f]"
                              : "border border-white/10 bg-[#232333] text-[#ceced6] hover:text-white"
                          }`}
                        >
                          {cls.labelPt}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {ASCENDANCY_AVATAR_OPTIONS.filter(
                        (asc) =>
                          ascClassFilter === "all" ||
                          asc.classId === ascClassFilter
                      ).map((asc) => {
                        const selected = draftImage === asc.src;
                        return (
                          <button
                            key={asc.id}
                            type="button"
                            onClick={() => {
                              setDraftImage(asc.src);
                              setAvatarFeedback(null);
                            }}
                            className={`group relative flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                              selected
                                ? "border-[#f2bf43] bg-[#f2bf43]/15 ring-1 ring-[#f2bf43]/40"
                                : "border-white/10 bg-[#232333] hover:border-white/25 hover:bg-[#2c2c40]"
                            }`}
                          >
                            <div className="relative">
                              <img
                                src={asc.src}
                                alt={asc.labelPt}
                                className="h-14 w-14 rounded-full object-cover ring-2 ring-black/40 transition group-hover:scale-105"
                              />
                              {selected && (
                                <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#f2bf43] text-[#12121f] shadow">
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </span>
                              )}
                            </div>
                            <div className="leading-tight">
                              <p
                                className={`text-xs font-semibold ${
                                  selected ? "text-[#f2bf43]" : "text-[#e2e2ea]"
                                }`}
                              >
                                {asc.labelPt}
                              </p>
                              <p className="mt-0.5 text-[10px] text-[#94a3b8]">
                                {asc.classLabelPt}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {avatarFeedback && (
                <div
                  role={avatarFeedback.type === "error" ? "alert" : "status"}
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                    avatarFeedback.type === "success"
                      ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
                      : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
                  }`}
                >
                  {avatarFeedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
                  )}
                  <span>{avatarFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!avatarDirty || savingAvatar}
                  onClick={handleSaveAvatar}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#f2bf43] px-4 py-2.5 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingAvatar ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingAvatar ? "Salvando..." : "Salvar Avatar"}
                </button>
              </div>
            </div>
          )}

          {activeTab === "account" && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-profile-name"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  Nome de exibição
                </label>
                <input
                  id="modal-profile-name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#171726] px-3.5 py-2.5 text-sm text-white focus:border-[#f2bf43] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-profile-username"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  Username (@identificador)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-[#94a3b8]">
                    @
                  </span>
                  <input
                    id="modal-profile-username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={30}
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-3.5 pl-8 text-sm text-white focus:border-[#f2bf43] focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#94a3b8]">
                  3 a 30 caracteres: letras minúsculas, números, hífen ou
                  sublinhado.
                </p>
              </div>

              <div>
                <label
                  htmlFor="modal-profile-email"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  E-mail da conta
                </label>
                <input
                  id="modal-profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#171726]/60 px-3.5 py-2.5 text-sm text-[#94a3b8]"
                />
              </div>

              {profileFeedback && (
                <div
                  role={profileFeedback.type === "error" ? "alert" : "status"}
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                    profileFeedback.type === "success"
                      ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
                      : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
                  }`}
                >
                  {profileFeedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
                  )}
                  <span>{profileFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#f2bf43] px-4 py-2.5 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62] disabled:opacity-50"
                >
                  {savingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingProfile ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          )}

          {activeTab === "password" && (
            <form onSubmit={handleSavePassword} className="space-y-4">
              <p className="text-xs text-[#a9a9b8]">
                {hasPassword
                  ? "Altere sua senha de acesso sempre que desejar."
                  : "Defina uma senha para entrar também com e-mail e senha."}
              </p>

              {hasPassword && (
                <div>
                  <label
                    htmlFor="modal-current-password"
                    className="mb-1 block text-xs font-semibold text-[#ceced6]"
                  >
                    Senha atual
                  </label>
                  <input
                    id="modal-current-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#171726] px-3.5 py-2.5 text-sm text-white focus:border-[#f2bf43] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="modal-new-password"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  Nova senha
                </label>
                <input
                  id="modal-new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo de 8 caracteres"
                  className="w-full rounded-xl border border-white/15 bg-[#171726] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-confirm-new-password"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  Confirmar nova senha
                </label>
                <input
                  id="modal-confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full rounded-xl border border-white/15 bg-[#171726] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>

              {passwordFeedback && (
                <div
                  role={passwordFeedback.type === "error" ? "alert" : "status"}
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                    passwordFeedback.type === "success"
                      ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
                      : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
                  }`}
                >
                  {passwordFeedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
                  )}
                  <span>{passwordFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#f2bf43]/50 bg-[#f2bf43]/15 px-4 py-2.5 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] disabled:opacity-50"
                >
                  {savingPassword ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {savingPassword ? "Atualizando..." : "Atualizar Senha"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Rodapé com botão Sair da Conta */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#171726]/80 px-5 py-3.5">
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1b2b] px-3.5 py-2 text-xs font-semibold text-[#fca5a5] transition hover:border-[#ef4444]/60 hover:bg-[#2a151c]"
            >
              <LogOut className="h-4 w-4" />
              Sair da Conta
            </button>
          </form>

          <button
            type="button"
            onClick={closeModal}
            className="cursor-pointer rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-white/10 hover:text-white"
          >
            Fechar
          </button>
        </div>
      </dialog>
    </>
  );
}
