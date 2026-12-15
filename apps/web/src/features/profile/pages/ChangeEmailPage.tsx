
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import axios from "axios";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";

import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import { clearCredentials } from "../../../app/store/authSlice";

import {
  requestEmailChangeOtp,
  verifyEmailChangeOtp,
} from "../../../services/api/authApi";

import { Navigate } from "react-router-dom";

type Step = "request" | "verify";

export default function ChangeEmailPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const user = useAppSelector((state) => state.auth.user);

  const [step, setStep] = useState<Step>("request");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((value) => Math.max(0, value - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const getApiError = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      return (
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        fallback
      );
    }

    return fallback;
  };

  const handleRequestOtp = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const normalizedEmail = newEmail.trim().toLowerCase();

    if (!currentPassword.trim()) {
      setError("Please enter your current password.");
      return;
    }

    if (!normalizedEmail) {
      setError("Please enter your new email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (normalizedEmail === user?.email.toLowerCase()) {
      setError("Your new email must be different from your current email.");
      return;
    }

    try {
      setIsSubmitting(true);

      await requestEmailChangeOtp({
        currentPassword,
        newEmail: normalizedEmail,
      });

      setNewEmail(normalizedEmail);
      setStep("verify");
      setCooldown(30);
      setSuccess("Verification code sent to your new email address.");
    } catch (err: unknown) {
      setError(
        getApiError(
        err,
        "Unable to send the verification code. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the valid six-digit verification code.");
      return;
    }

    try {
      setIsSubmitting(true);

      await verifyEmailChangeOtp({
        newEmail,
        otp,
      });

      dispatch(clearCredentials());

      navigate("/login", {
        replace: true,
        state: {
          message:
            "Your email address has been changed successfully. Please log in using your new email address.",
        },
      });
    } catch (err: unknown) {
      setError(
        getApiError(
          err,
          "Unable to verify the code. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setSuccess("");

    if (cooldown > 0 || isResending) return;

    try {
      setIsResending(true);

      await requestEmailChangeOtp({
        currentPassword,
        newEmail,
      });

      setCooldown(30);
      setOtp("");
      setSuccess("A new verification code has been sent.");
    } catch (err: unknown) {
      setError(
        getApiError(
          err,
          "Unable to resend the verification code.",
        ),
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleBack = () => {
    setStep("request");
    setOtp("");
    setError("");
    setSuccess("");
  };

  if (user?.isGoogleLinked) {
    return <Navigate to="/account/profile" replace />;
  }

  return (
    <main className="min-h-screen bg-background page-wash px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/account/profile"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition hover:text-primary"
        >
          <ArrowLeft size={16} />
          Back to profile
        </Link>

        <div className="mb-8">
          <p className="text-sm font-medium text-primary">
            ACCOUNT SETTINGS
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
            Change email address
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Update the email address associated with your Stayse account.
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-start gap-4 border-b border-border pb-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {step === "request" ? (
                <Mail size={22} />
              ) : (
                <ShieldCheck size={22} />
              )}
            </div>

            <div>
              <h2 className="font-semibold text-text">
                {step === "request"
                  ? "Email address information"
                  : "Verify your new email"}
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                {step === "request"
                  ? "Confirm your identity and enter your new email address."
                  : `Enter the verification code sent to ${newEmail}.`}
              </p>
            </div>
          </div>

          {step === "request" ? (
            <form
              onSubmit={handleRequestOtp}
              className="space-y-6 pt-6"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-text">
                  Current email address
                </label>

                <input
                  type="email"
                  value={user?.email ?? ""}
                  disabled
                  className="w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-text-secondary outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text">
                  Current password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />

                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(event) =>
                      setCurrentPassword(event.target.value)
                    }
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    maxLength={72}
                    className="w-full rounded-xl border border-border bg-surface px-4 py-3 pl-11 text-sm text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text">
                  New email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />

                  <input
                    type="email"
                    value={newEmail}
                    onChange={(event) =>
                      setNewEmail(event.target.value)
                    }
                    placeholder="Enter your new email address"
                    autoComplete="email"
                    maxLength={255}
                    className="w-full rounded-xl border border-border bg-surface px-4 py-3 pl-11 text-sm text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-surface-secondary p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={19}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <div>
                    <p className="text-sm font-medium text-text">
                      Email verification
                    </p>

                    <p className="mt-1 text-xs leading-5 text-text-secondary">
                      We will send a six-digit verification code to your
                      new email address. Your current email will remain
                      unchanged until you verify the code.
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-error/10 px-4 py-3 text-sm text-error"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => {
                    setCurrentPassword("");
                    setNewEmail("");
                    setError("");
                  }}
                >
                  Clear fields
                </Button>

                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Sending code..." : "Send verification code"}
                </Button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleVerifyOtp}
              className="space-y-6 pt-6"
            >
              <div className="rounded-xl bg-surface-secondary p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                  Verification code sent to
                </p>

                <p className="mt-2 break-all font-semibold text-text">
                  {newEmail}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text">
                  Six-digit verification code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(event) =>
                    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-4 text-center text-xl font-semibold tracking-[0.5em] text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-error/10 px-4 py-3 text-sm text-error"
                >
                  {error}
                </p>
              )}

              {success && (
                <p
                  role="status"
                  className="rounded-lg bg-success/10 px-4 py-3 text-sm text-success"
                >
                  {success}
                </p>
              )}

              <div className="flex flex-col gap-2 text-sm">
                <p className="text-text-secondary">
                  Didn't receive the code?
                </p>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={cooldown > 0 || isResending || isSubmitting}
                  className="w-fit font-medium text-primary transition hover:text-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isResending
                    ? "Sending..."
                    : cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Resend verification code"}
                </button>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting || isResending}
                  onClick={handleBack}
                >
                  Change email
                </Button>

                <Button type="submit" disabled={isSubmitting || otp.length !== 6}>
                  {isSubmitting ? "Verifying..." : "Verify and change email"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </main>
  );
}
