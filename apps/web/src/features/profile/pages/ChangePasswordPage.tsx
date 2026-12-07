
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import axios from "axios";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";

import { useAppDispatch } from "../../../app/store/hooks";
import { clearCredentials } from "../../../app/store/authSlice";
import { changePassword } from "../../../services/api/authApi";

import PasswordRequirements from "../../auth/components/PasswordRequirements";
import { passwordSchema } from "../../auth/validation/password.schema";

export default function ChangePasswordPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    const passwordResult = passwordSchema.safeParse(newPassword);

    if (!passwordResult.success) {
      setError(passwordResult.error.issues[0]?.message ?? "Invalid password");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Your new password must be different from your current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation password do not match.");
      return;
    }

    try {
      setIsSubmitting(true);

      await changePassword({
        currentPassword,
        newPassword,
      });

      // Clear the current user's authentication state after success.
      dispatch(clearCredentials());

      // Redirect to login and prevent returning to the protected page.
      navigate("/login", {
        replace: true,
        state: {
          message:
            "Password changed successfully. Please log in with your new password.",
        },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error?.message ||
            err.response?.data?.message ||
            "Unable to change your password. Please try again.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordField = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    visible: boolean,
    toggleVisibility: () => void,
    placeholder: string,
    autoComplete: string,
  ) => (
    <div>
      <label className="mb-2 block text-sm font-medium text-text">
        {label}
      </label>

      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={72}
          className="w-full rounded-xl border border-border bg-surface px-4 py-3 pr-12 text-sm text-text outline-none transition placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
        />

        <button
          type="button"
          onClick={toggleVisibility}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );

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
            ACCOUNT SECURITY
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
            Change password
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Update your password to keep your account secure.
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-start gap-4 border-b border-border pb-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <LockKeyhole size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-text">
                Password information
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                Enter your current password and choose a new one.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 pt-6">
            {passwordField(
              "Current password",
              currentPassword,
              setCurrentPassword,
              showCurrentPassword,
              () => setShowCurrentPassword((value) => !value),
              "Enter your current password",
              "current-password",
            )}

            {passwordField(
              "New password",
              newPassword,
              setNewPassword,
              showNewPassword,
              () => setShowNewPassword((value) => !value),
              "Enter your new password",
              "new-password",
            )}

            <PasswordRequirements password={newPassword} />

            {passwordField(
              "Confirm new password",
              confirmPassword,
              setConfirmPassword,
              showConfirmPassword,
              () => setShowConfirmPassword((value) => !value),
              "Re-enter your new password",
              "new-password",
            )}

            <div className="rounded-xl bg-surface-secondary p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-primary"
                />

                <div>
                  <p className="text-sm font-medium text-text">
                    Password security
                  </p>

                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    Choose a strong password that you do not use on other websites.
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
                  setNewPassword("");
                  setConfirmPassword("");
                  setError("");
                }}
              >
                Clear fields
              </Button>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Updating..." : "Update password"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  );
}
