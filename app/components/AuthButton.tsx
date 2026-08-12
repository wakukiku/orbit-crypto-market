"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  createClient,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";

type Mode = "login" | "signup" | "reset";

export function AuthButton() {
  const modalRef = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false),
    [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [client, setClient] = useState<SupabaseClient | null>(null),
    [session, setSession] = useState<Session | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const closeAuth = () => {
    setOpen(false);
    setMode("login");
    setMessage("");
  };

  useEffect(() => {
    let subscription: { unsubscribe: () => void } | undefined;
    fetch("/api/auth/config")
      .then((r) => r.json())
      .then((config) => {
        if (!config.configured) {
          setConfigured(false);
          return;
        }
        const supabase = createClient(config.url, config.anonKey);
        setClient(supabase);
        setConfigured(true);
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        subscription = supabase.auth.onAuthStateChange((_event, next) =>
          setSession(next),
        ).data.subscription;
      })
      .catch(() => setConfigured(false));
    return () => subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    const openAuth = () => setOpen(true);
    const updateProfile = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      client?.auth.updateUser({ data: detail });
    };
    window.addEventListener("orbit-open-auth", openAuth);
    window.addEventListener("orbit-profile-update", updateProfile);
    return () => {
      window.removeEventListener("orbit-open-auth", openAuth);
      window.removeEventListener("orbit-profile-update", updateProfile);
    };
  }, [client]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("orbit-auth", {
        detail: session
          ? {
              email: session.user.email,
              favorites: session.user.user_metadata.favorites ?? [],
            }
          : null,
      }),
    );
  }, [session]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAuth();
    };
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node))
        closeAuth();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsideClick, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsideClick, true);
    };
  }, [open]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    if (!client) {
      setMessage("Сервис авторизации ещё не подключён.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await client.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMessage("Письмо отправлено. Подтвердите почту, чтобы войти.");
      } else if (mode === "reset") {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setMessage("Ссылка для восстановления отправлена на почту.");
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setOpen(false);
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? translateError(error.message)
          : "Не удалось выполнить запрос.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await client?.auth.signOut();
    setOpen(false);
  }
  const title =
    mode === "signup"
      ? "Создать аккаунт"
      : mode === "reset"
        ? "Восстановить доступ"
        : "С возвращением";

  return (
    <>
      <button
        className={session ? "account-button" : "login"}
        onClick={() => setOpen(true)}
      >
        {session ? (
          <>
            <span>{session.user.email?.[0].toUpperCase()}</span>
            {session.user.email}
          </>
        ) : (
          "Войти"
        )}
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="modal-backdrop auth-layer"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) closeAuth();
            }}
          >
            <section
              ref={modalRef}
              className="auth-modal"
              role="dialog"
              aria-modal="true"
              aria-label={title}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="close"
                onClick={closeAuth}
                aria-label="Закрыть окно входа"
              >
                ×
              </button>
              <div className="auth-mark" aria-hidden="true">
                O
              </div>
              {session ? (
                <div className="account-view">
                  <div className="account-avatar">
                    {session.user.email?.[0].toUpperCase()}
                  </div>
                  <span className="account-kicker">НАСТРОЙКИ ПРОФИЛЯ</span>
                  <h2>Ваш аккаунт</h2>
                  <p>{session.user.email}</p>
                  <div className="account-stat">
                    <span>Избранные активы</span>
                    <strong>
                      {(session.user.user_metadata.favorites ?? []).length}
                    </strong>
                  </div>
                  <p className="account-hint">
                    Избранное автоматически сохраняется в вашем профиле и
                    доступно на всех устройствах.
                  </p>
                  <button className="auth-submit" onClick={signOut}>
                    Выйти
                  </button>
                </div>
              ) : (
                <>
                  <div className="auth-heading">
                    <span>
                      {mode === "signup"
                        ? "НАЧНИТЕ ЗА МИНУТУ"
                        : mode === "reset"
                          ? "ВОССТАНОВЛЕНИЕ"
                          : "ЛИЧНЫЙ КАБИНЕТ"}
                    </span>
                    <h2>{title}</h2>
                    <p>
                      {mode === "signup"
                        ? "Сохраняйте монеты и настройки на всех устройствах."
                        : mode === "reset"
                          ? "Мы отправим безопасную ссылку на вашу почту."
                          : "Войдите, чтобы открыть избранное и персональные настройки."}
                    </p>
                  </div>
                  <form onSubmit={submit}>
                    <label>
                      Электронная почта
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>
                    {mode !== "reset" && (
                      <label>
                        Пароль
                        <input
                          type="password"
                          required
                          minLength={8}
                          autoComplete={
                            mode === "signup"
                              ? "new-password"
                              : "current-password"
                          }
                          placeholder="Не менее 8 символов"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </label>
                    )}
                    {mode === "login" && (
                      <button
                        type="button"
                        className="text-button forgot"
                        onClick={() => {
                          setMode("reset");
                          setMessage("");
                        }}
                      >
                        Забыли пароль?
                      </button>
                    )}
                    {configured === false && (
                      <p className="auth-notice">
                        Подключение почтового сервиса завершается. Форма будет
                        доступна сразу после настройки.
                      </p>
                    )}
                    {message && <p className="auth-message">{message}</p>}
                    <button
                      className="auth-submit"
                      disabled={busy || configured === null}
                    >
                      {busy
                        ? "Подождите…"
                        : mode === "signup"
                          ? "Зарегистрироваться"
                          : mode === "reset"
                            ? "Отправить ссылку"
                            : "Войти"}
                    </button>
                  </form>
                  <div className="auth-switch">
                    {mode === "login" ? (
                      <>
                        Нет аккаунта?{" "}
                        <button
                          onClick={() => {
                            setMode("signup");
                            setMessage("");
                          }}
                        >
                          Зарегистрироваться
                        </button>
                      </>
                    ) : (
                      <>
                        Уже есть аккаунт?{" "}
                        <button
                          onClick={() => {
                            setMode("login");
                            setMessage("");
                          }}
                        >
                          Войти
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className="auth-cancel"
                    onClick={closeAuth}
                  >
                    Продолжить без входа
                  </button>
                </>
              )}
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}

function translateError(message: string) {
  if (message.includes("Invalid login")) return "Неверная почта или пароль.";
  if (message.includes("already registered"))
    return "Аккаунт с такой почтой уже существует.";
  if (message.includes("Password should"))
    return "Пароль должен содержать не менее 8 символов.";
  if (message.includes("rate limit"))
    return "Слишком много попыток. Попробуйте немного позже.";
  return message;
}
