"use client";

import React, { useState, useEffect } from "react";
import {
  Bot,
  Send,
  RefreshCw,
  Cpu,
  Server,
  Activity,
  Check,
  AlertCircle,
  HardDrive,
  Clock,
  ShieldCheck,
  Key,
  Copy,
  Globe,
} from "lucide-react";

interface ApiKeyInfo {
  id: number;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string;
}

function formatUtc(value: string): string {
  return new Date(value.replace(" ", "T") + "Z").toLocaleString("tr-TR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

interface BotSystemPanelProps {
  sysConfig: any;
  onSaveSysConfig: (cfg: any) => Promise<void>;
  sysConfigSaved: string;
}

export default function BotSystemPanel({
  sysConfig,
  onSaveSysConfig,
  sysConfigSaved,
}: BotSystemPanelProps) {
  // Bot states
  const [botConfig, setBotConfig] = useState({
    configured: false,
    tokenMasked: "",
    chatId: "",
    enabled: true,
    morningSummaryTime: "08:30",
    lastSummaryDate: "",
  });
  const [editToken, setEditToken] = useState("");
  const [editChatId, setEditChatId] = useState("");
  const [editEnabled, setEditEnabled] = useState(true);
  const [editMorningTime, setEditMorningTime] = useState("08:30");
  const [botSaving, setBotSaving] = useState(false);
  const [botMsg, setBotMsg] = useState("");
  const [testSending, setTestSending] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([]);
  const [keyName, setKeyName] = useState("");
  const [newKey, setNewKey] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyMsg, setKeyMsg] = useState("");
  const [ynetmonKeyInput, setYnetmonKeyInput] = useState("");
  const [ynetmonSaving, setYnetmonSaving] = useState(false);
  const [ynetmonMsg, setYnetmonMsg] = useState("");

  // System status state
  const [systemData, setSystemData] = useState<any>(null);
  const [systemLoading, setSystemLoading] = useState(true);

  const fetchBotConfig = async () => {
    try {
      const res = await fetch("/api/bot");
      if (res.ok) {
        const data = await res.json();
        setBotConfig(data);
        setEditChatId(data.chatId || "");
        setEditEnabled(Boolean(data.enabled));
        setEditMorningTime(data.morningSummaryTime || "08:30");
      }
    } catch (err) {
      console.error("Bot ayarları çekilemedi:", err);
    }
  };

  const fetchSystemData = async () => {
    setSystemLoading(true);
    try {
      const res = await fetch("/api/system/status");
      if (res.ok) {
        const data = await res.json();
        setSystemData(data);
      }
    } catch (err) {
      console.error("Sistem durumu çekilemedi:", err);
    } finally {
      setSystemLoading(false);
    }
  };

  useEffect(() => {
    fetchBotConfig();
    fetchSystemData();
  }, []);

  useEffect(() => {
    if (Array.isArray(sysConfig?.apiKeys)) setApiKeys(sysConfig.apiKeys);
  }, [sysConfig?.apiKeys]);

  const callApiKeyAction = async (action: "create" | "revoke", payload: object) => {
    setKeyBusy(true);
    setKeyMsg("");
    try {
      const res = await fetch("/api/hub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "api_key", action, payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "İşlem başarısız");
      setApiKeys(data.apiKeys);
      return data;
    } catch (err: any) {
      setKeyMsg(`Hata: ${err.message}`);
      return null;
    } finally {
      setKeyBusy(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await callApiKeyAction("create", { name: keyName.trim() });
    if (data) {
      setNewKey(data.key);
      setKeyCopied(false);
      setKeyName("");
    }
  };

  const handleCopyKey = async () => {
    try {
      // Clipboard access needs HTTPS or localhost; over plain HTTP the field is selected by hand.
      await navigator.clipboard.writeText(newKey);
      setKeyCopied(true);
    } catch {
      setKeyMsg("Otomatik kopyalanamadı. Anahtara tıklayıp elle kopyala.");
    }
  };

  const handleRevokeKey = async (k: ApiKeyInfo) => {
    if (!window.confirm(`"${k.name}" iptal edilsin mi? Bu anahtarı kullanan uygulama hemen erişimi kaybeder.`)) return;
    await callApiKeyAction("revoke", { id: k.id });
  };

  const handleSaveBotSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBotSaving(true);
    setBotMsg("");
    try {
      const payload: any = {
        action: "update_settings",
        chat_id: editChatId,
        enabled: editEnabled,
        morning_summary_time: editMorningTime,
      };
      if (editToken.trim()) {
        payload.token = editToken.trim();
      }
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setBotMsg("✅ Telegram ayarları başarıyla kaydedildi.");
        setEditToken("");
        fetchBotConfig();
      } else {
        setBotMsg(`❌ Hata: ${data.error || "Kaydedilemedi"}`);
      }
    } catch (err: any) {
      setBotMsg(`❌ Bağlantı hatası: ${err.message}`);
    } finally {
      setBotSaving(false);
      setTimeout(() => setBotMsg(""), 4000);
    }
  };

  const handleSendTestMessage = async () => {
    setTestSending(true);
    setBotMsg("");
    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_message" }),
      });
      const data = await res.json();
      if (res.ok) {
        setBotMsg("🎉 Test mesajı Telegram'a gönderildi!");
      } else {
        setBotMsg(`❌ Test başarısız: ${data.error || "İletilemedi"}`);
      }
    } catch (err: any) {
      setBotMsg(`❌ Hata: ${err.message}`);
    } finally {
      setTestSending(false);
      setTimeout(() => setBotMsg(""), 4000);
    }
  };

  const handleTriggerMorningSummary = async () => {
    setBotMsg("");
    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "trigger_morning_summary" }),
      });
      const data = await res.json();
      if (res.ok) {
        setBotMsg("📬 Sabah özeti Telegram'a iletildi!");
        fetchBotConfig();
      } else {
        setBotMsg(`❌ Hata: ${data.error}`);
      }
    } catch (err: any) {
      setBotMsg(`❌ Hata: ${err.message}`);
    } finally {
      setTimeout(() => setBotMsg(""), 4000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* CARD 1: TELEGRAM BOT & NOTIFICATION ENGINE */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 sm:p-3 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
              <Bot className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex flex-wrap items-center gap-2">
                <span>Telegram Asistan Botu</span>
                {botConfig.configured ? (
                  <span className="text-[10px] sm:text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    🟢 Aktif
                  </span>
                ) : (
                  <span className="text-[10px] sm:text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                    ⚪ Yapılandırılmadı
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-400">
                Uzaktan not ekleme, görev açma, her sabah günlük özet ve hatırlatmalar.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              onClick={handleSendTestMessage}
              disabled={testSending || !botConfig.configured}
              className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-white transition border border-zinc-700/60"
            >
              <Send className="w-3.5 h-3.5 text-sky-400" />
              {testSending ? "Gönderiliyor..." : "Test Mesajı Gönder"}
            </button>
            <button
              onClick={handleTriggerMorningSummary}
              disabled={!botConfig.configured}
              className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-indigo-300 transition border border-indigo-500/30"
            >
              <Clock className="w-3.5 h-3.5" />
              Sabah Özetini Tetikle
            </button>
          </div>
        </div>

        {botMsg && (
          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-200">
            {botMsg}
          </div>
        )}

        <form onSubmit={handleSaveBotSettings} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-medium mb-1.5">
                Bot Token (@BotFather)
              </label>
              <input
                type="password"
                value={editToken}
                onChange={(e) => setEditToken(e.target.value)}
                placeholder={botConfig.tokenMasked ? `Mevcut: ${botConfig.tokenMasked}` : "Token girin (123456:ABC-DEF...)"}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Değiştirmek istemiyorsanız boş bırakın.
              </p>
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5">
                Yetkili Chat ID (Yönetici)
              </label>
              <input
                type="text"
                value={editChatId}
                onChange={(e) => setEditChatId(e.target.value)}
                placeholder="Örn: 123456789"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Boş bırakırsanız botla Telegram'da ilk <code>/start</code> yapan hesap yönetici
                olarak bağlanır.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-zinc-400 font-medium mb-1.5">
                Günlük Sabah Özeti Saati
              </label>
              <input
                type="time"
                value={editMorningTime}
                onChange={(e) => setEditMorningTime(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Her sabah bu saatte günün işleri ve notları özet olarak Telegram'a iletilir.
              </p>
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editEnabled}
                  onChange={(e) => setEditEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 bg-zinc-950 border-zinc-800 focus:ring-0"
                />
                <span className="text-sm font-medium text-white">
                  Telegram Bot Dinleyicisi (Polling) Açık
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={botSaving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition shadow-md shadow-indigo-600/20"
            >
              {botSaving ? "Kaydediliyor..." : "Ayarları Kaydet"}
            </button>
          </div>
        </form>
      </div>

      {/* CARD 2: LIVE HOMELAB & DOCKER PROCESSES */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Canlı Homelab & Docker Süreçleri
            </h3>
          </div>
          <button
            onClick={fetchSystemData}
            disabled={systemLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${systemLoading ? "animate-spin" : ""}`} />
            Yenile
          </button>
        </div>

        {systemData ? (
          <div className="space-y-4">
            {/* System Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                <span className="text-[11px] text-zinc-500 block mb-1">Bellek (RAM)</span>
                <p className="text-base font-bold text-white font-mono">
                  {systemData.memory?.usedMb} / {systemData.memory?.totalMb} MB
                </p>
                <div className="w-full bg-zinc-900 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full rounded-full transition-all"
                    style={{ width: `${systemData.memory?.percentUsed || 0}%` }}
                  />
                </div>
                <span className="text-[10px] text-emerald-400 font-mono mt-1 block">
                  %{systemData.memory?.percentUsed} Kullanımda
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                <span className="text-[11px] text-zinc-500 block mb-1">CPU Yükü</span>
                <p className="text-base font-bold text-white font-mono">
                  {systemData.cpu?.loadAvg?.join(", ")}
                </p>
                <p className="text-[11px] text-zinc-400 mt-2 truncate">
                  {systemData.cpu?.cores} Çekirdek • {systemData.cpu?.model}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                <span className="text-[11px] text-zinc-500 block mb-1">Sistem Çalışma Süresi</span>
                <p className="text-base font-bold text-white font-mono">
                  {systemData.uptimeHours} Saat
                </p>
                <p className="text-[11px] text-zinc-400 mt-2 truncate">
                  {systemData.hostname} ({systemData.platform})
                </p>
              </div>
            </div>

            {/* Docker Containers Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400 px-1">
                <span>
                  Docker Konteynerleri (
                  {systemData.docker?.runningCount || 0}/
                  {systemData.docker?.containersCount || 0} Aktif)
                </span>
                <span className="text-[11px] text-zinc-500 font-mono">
                  Socket: {systemData.docker?.socketPath}
                </span>
              </div>

              {!systemData.docker?.available ? (
                <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-amber-400/90 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {systemData.docker?.error ||
                      "Docker soketine erişilemedi. Docker servisinin çalıştığından emin olun."}
                  </span>
                </div>
              ) : systemData.docker?.containers?.length === 0 ? (
                <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-500 text-center">
                  Çalışan veya durdurulmuş Docker konteyneri bulunamadı.
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/60 rounded-xl border border-zinc-800/80 bg-zinc-950 overflow-hidden">
                  {systemData.docker.containers.map((c: any) => {
                    const isRunning = c.state === "running";
                    return (
                      <div
                        key={c.id}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isRunning ? "bg-emerald-400" : "bg-rose-500"
                            }`}
                          />
                          <span className="font-semibold text-white font-mono truncate">
                            {c.names[0] || c.id}
                          </span>
                          <span className="text-[11px] text-zinc-500 font-mono truncate hidden sm:inline">
                            {c.image}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[11px] px-2 py-0.5 rounded ${
                            isRunning
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-zinc-500 text-xs">Sistem verileri alınıyor...</div>
        )}
      </div>

      {/* CARD 3: DNS & DATA CONFIGURATION */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-800 pb-3 gap-2.5">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-indigo-400 shrink-0" />
            <h3 className="text-sm font-semibold text-white">
              AdGuard Home DNS & Sunucu Depolama Ayarları
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-emerald-400">
              DB: {sysConfig.dbSizeKb} KB
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-indigo-300">
              Görsel: {sysConfig.uploadedFilesCount} Dosya
            </span>
          </div>
        </div>

        {sysConfigSaved && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            {sysConfigSaved}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveSysConfig(sysConfig);
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-medium mb-1">
                Yerel Domain (AdGuard Home)
              </label>
              <input
                type="text"
                value={sysConfig.localDomain}
                onChange={(e) =>
                  onSaveSysConfig({ ...sysConfig, localDomain: e.target.value })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-zinc-400 font-medium mb-1">
                Sunucu Depolama Dizini (Host)
              </label>
              <input
                type="text"
                value={sysConfig.hostDataDir}
                onChange={(e) =>
                  onSaveSysConfig({ ...sysConfig, hostDataDir: e.target.value })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono"
              />
            </div>
          </div>
        </form>
      </div>

      {/* CARD 4: REST API & CLI INTEGRATION KEY */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-800 pb-3 gap-2.5">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                API Anahtarları
              </h3>
              <p className="text-xs text-zinc-500">
                Antigravity (AGY) ve terminalden SSH kullanmadan doğrudan not ve görev eklemek için kullanılır.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-amber-300 text-xs font-mono">
            /api/v1/*
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <form onSubmit={handleCreateKey}>
            <label htmlFor="api-key-name" className="block text-zinc-400 font-medium mb-1">
              Yeni anahtar üret (her uygulama için ayrı)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="api-key-name"
                type="text"
                maxLength={60}
                placeholder="Uygulama adı, ör. YHeylab"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={!keyName.trim() || keyBusy}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition shrink-0"
              >
                Anahtar Üret
              </button>
            </div>
          </form>

          {newKey && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800 space-y-2">
              <p className="text-amber-200">
                Anahtarı şimdi kopyala. Bu sayfadan ayrılınca bir daha gösterilmez.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Yeni API anahtarı"
                  value={newKey}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-amber-300 font-mono"
                />
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 transition shrink-0"
                >
                  {keyCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {keyCopied ? "Kopyalandı" : "Kopyala"}
                </button>
              </div>
            </div>
          )}

          {keyMsg && <p role="alert" className="text-rose-400">{keyMsg}</p>}

          {apiKeys.length === 0 ? (
            <p className="text-zinc-500">Henüz anahtar yok. API ve CLI, anahtar üretilene kadar kapalı.</p>
          ) : (
            <ul className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-950">
              {apiKeys.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-sm text-white truncate">{k.name}</div>
                    <div className="text-zinc-500">
                      <span className="font-mono">{k.prefix}…</span> · Oluşturma: {formatUtc(k.created_at)} · Son
                      kullanım: {k.last_used_at ? formatUtc(k.last_used_at) : "hiç"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={keyBusy}
                    onClick={() => handleRevokeKey(k)}
                    className="px-3 py-1.5 border border-rose-900 text-rose-400 hover:bg-rose-950 disabled:opacity-50 rounded-lg font-medium transition shrink-0"
                  >
                    İptal Et
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 font-mono text-[11px] text-zinc-400 overflow-x-auto space-y-1">
            <div className="text-zinc-500">// Örnek Hızlı Not Ekleme (cURL / HTTP):</div>
            <div className="text-emerald-400">
              curl -X POST http://10.10.50.1:3080/api/v1/notes \
            </div>
            <div className="pl-4 text-zinc-300">
              -H &quot;X-API-Key: ANAHTAR&quot; \
            </div>
            <div className="pl-4 text-zinc-300">
              -H &quot;Content-Type: application/json&quot; \
            </div>
            <div className="pl-4 text-zinc-300">
              -d &apos;&#123;&quot;content&quot;: &quot;Yeni not&quot;, &quot;priority&quot;: &quot;medium&quot;&#125;&apos;
            </div>
          </div>
        </div>
      </div>

      {/* CARD 5: YNETMON API KEY INTEGRATION */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-800 pb-3 gap-2.5">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                YNetMon API Entegrasyonu
              </h3>
              <p className="text-xs text-zinc-500">
                YDevHub Telegram botu ve CLI araçlarının canlı ağ trafiği ve güvenlik alarmlarını çekmesi için kullanılır.
              </p>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-lg border text-xs font-mono flex items-center gap-1.5 ${
            sysConfig?.ynetmonConfigured
              ? "bg-emerald-950/60 border-emerald-800 text-emerald-400"
              : "bg-zinc-950 border-zinc-800 text-zinc-500"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${sysConfig?.ynetmonConfigured ? "bg-emerald-400" : "bg-zinc-600"}`} />
            {sysConfig?.ynetmonConfigured ? "API Anahtarı Tanımlı" : "Bağlantı Bekleniyor"}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-zinc-400 font-medium mb-1">
              YNetMon API Anahtarı (X-API-Key)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="password"
                placeholder={sysConfig?.ynetmonConfigured ? "•••••••••••••••••••• (Değiştirmek için yeni anahtar girin)" : "YNetMon'dan üretilen API anahtarını yapıştırın (ynm_...)"}
                value={ynetmonKeyInput}
                onChange={(e) => setYnetmonKeyInput(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-sky-300 font-mono tracking-wider focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                disabled={!ynetmonKeyInput.trim() || ynetmonSaving}
                onClick={async () => {
                  if (!ynetmonKeyInput.trim()) return;
                  setYnetmonSaving(true);
                  setYnetmonMsg("");
                  try {
                    await onSaveSysConfig({
                      ...sysConfig,
                      ynetmonApiKey: ynetmonKeyInput.trim(),
                    });
                    setYnetmonKeyInput("");
                    setYnetmonMsg("YNetMon API anahtarı başarıyla güncellendi.");
                    setTimeout(() => setYnetmonMsg(""), 3500);
                  } catch (err: any) {
                    setYnetmonMsg("Hata: " + err.message);
                  } finally {
                    setYnetmonSaving(false);
                  }
                }}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 transition shrink-0"
              >
                {ynetmonSaving ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </div>
            {ynetmonMsg && (
              <p className={`mt-1.5 text-xs ${ynetmonMsg.startsWith("Hata") ? "text-rose-400" : "text-emerald-400"}`}>
                {ynetmonMsg}
              </p>
            )}
          </div>

          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 text-[11.5px] text-zinc-400 leading-relaxed">
            💡 <strong>Nasıl Alınır?</strong> YNetMon panelinde <em>5. Alarmlar &amp; Ayarlar</em> sekmesinden <strong>Yeni Anahtar Üret</strong> butonuna basarak üretilen <code>ynm_...</code> anahtarını buraya yapıştırıp kaydedin. Telegram botu üzerinden <code>/ag</code>, <code>/alarmlar</code> ve <code>/cihazlar</code> sorguları bu anahtarla yetkilendirilir.
          </div>
        </div>
      </div>
    </div>
  );
}
