"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CmsApiError, loginCms } from "@/lib/cms-api-client";

type LoginFormState = {
  email: string;
  password: string;
};

const INITIAL_FORM_STATE: LoginFormState = {
  email: "",
  password: "",
};

function resolveErrorMessage(error: unknown): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Thông tin đăng nhập không hợp lệ hoặc phiên chưa được cấp quyền CMS.";
    }

    if (error.status >= 500) {
      return "Máy chủ CMS đang bận hoặc tạm gián đoạn. Vui lòng thử lại sau ít phút.";
    }

    return error.message;
  }

  if (error instanceof TypeError) {
    return "Không thể kết nối đến máy chủ CMS. Vui lòng kiểm tra API backend và kết nối mạng.";
  }

  return "Không thể đăng nhập CMS vào lúc này. Vui lòng thử lại.";
}

function CmsLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formState, setFormState] = useState<LoginFormState>(INITIAL_FORM_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  function syncFormStateFromDom() {
    const emailValue = emailInputRef.current?.value ?? "";
    const passwordValue = passwordInputRef.current?.value ?? "";

    setFormState((previousState) => {
      if (previousState.email === emailValue && previousState.password === passwordValue) {
        return previousState;
      }

      return {
        email: emailValue,
        password: passwordValue,
      };
    });
  }

  useEffect(() => {
    const timers = [
      window.setTimeout(syncFormStateFromDom, 0),
      window.setTimeout(syncFormStateFromDom, 250),
      window.setTimeout(syncFormStateFromDom, 1000),
    ];

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const redirectTarget = useMemo(() => {
    const nextPath = searchParams.get("next")?.trim();
    if (!nextPath) {
      return "/cms/dashboard";
    }

    return nextPath.startsWith("/cms/") ? nextPath : "/cms/dashboard";
  }, [searchParams]);

  const canSubmit = useMemo(() => {
    return formState.email.trim().length > 0 && formState.password.length >= 8;
  }, [formState.email, formState.password]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const submittedEmail =
      (typeof formData.get("email") === "string" ? String(formData.get("email")) : formState.email).trim();
    const submittedPassword =
      typeof formData.get("password") === "string"
        ? String(formData.get("password"))
        : formState.password;

    if (!submittedEmail || submittedPassword.length < 8) {
      setErrorMessage("Vui lòng nhập email hợp lệ và mật khẩu từ 8 ký tự trở lên.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    if (submittedEmail !== formState.email || submittedPassword !== formState.password) {
      setFormState({
        email: submittedEmail,
        password: submittedPassword,
      });
    }

    try {
      await loginCms(submittedEmail, submittedPassword);
      router.replace(redirectTarget);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="surface" style={{ padding: "1.2rem", maxWidth: 560, margin: "0 auto" }}>
      <p className="kicker">CMS</p>
      <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
        Đăng nhập dành cho Writer/Editor/Admin
      </h1>
      <p className="meta-text" style={{ marginTop: "0.65rem" }}>
        Hệ thống sử dụng JWT trong cookie HttpOnly và CSRF token cho các thao tác ghi dữ liệu.
      </p>

      <form onSubmit={handleSubmit} style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span>Email</span>
          <input
            ref={emailInputRef}
            name="email"
            type="email"
            autoComplete="username"
            placeholder="writer@news.local"
            value={formState.email}
            onChange={(event) =>
              setFormState((previousState) => ({
                ...previousState,
                email: event.target.value,
              }))
            }
            onInput={syncFormStateFromDom}
            onFocus={syncFormStateFromDom}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: 12,
              padding: "0.6rem 0.72rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span>Mật khẩu</span>
          <input
            ref={passwordInputRef}
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Tối thiểu 8 ký tự"
            value={formState.password}
            onChange={(event) =>
              setFormState((previousState) => ({
                ...previousState,
                password: event.target.value,
              }))
            }
            onInput={syncFormStateFromDom}
            onFocus={syncFormStateFromDom}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: 12,
              padding: "0.6rem 0.72rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          />
        </label>

        {errorMessage && (
          <p
            style={{
              margin: 0,
              padding: "0.55rem 0.65rem",
              borderRadius: 10,
              border: "1px solid color-mix(in srgb, var(--color-danger), transparent 50%)",
              background: "color-mix(in srgb, var(--color-danger), transparent 90%)",
              color: "var(--color-danger)",
              fontWeight: 600,
            }}
          >
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit || isSubmitting}
          style={{
            border: "1px solid var(--border-soft)",
            borderRadius: 12,
            padding: "0.68rem 0.95rem",
            fontWeight: 700,
            background: "color-mix(in srgb, var(--color-primary), transparent 85%)",
            color: "var(--color-primary)",
            cursor: canSubmit && !isSubmitting ? "pointer" : "not-allowed",
            opacity: canSubmit && !isSubmitting ? 1 : 0.6,
          }}
        >
          {isSubmitting ? "Đang đăng nhập và thiết lập phiên..." : "Đăng nhập CMS"}
        </button>

        <p className="meta-text" aria-live="polite" style={{ margin: 0 }}>
          {isSubmitting
            ? "Hệ thống đang xác thực tài khoản và cấp CSRF token. Vui lòng chờ trong giây lát."
            : "Đăng nhập thành công sẽ tự chuyển về khu vực CMS bạn đang mở."}
        </p>
      </form>
    </section>
  );
}

export default function CmsLoginPage() {
  return (
    <Suspense
      fallback={
        <section className="surface" style={{ padding: "1.2rem", maxWidth: 560, margin: "0 auto" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Đang tải trang đăng nhập CMS...
          </p>
        </section>
      }
    >
      <CmsLoginForm />
    </Suspense>
  );
}
