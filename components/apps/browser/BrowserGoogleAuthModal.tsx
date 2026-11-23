"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  ExternalLink,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { GoogleAccount } from "./browser.types";
import { soundManager } from "@/lib/sound";
import {
  initAuthVault,
  getRegisteredUser,
  registerNewUser,
  verifyUserCredentials,
  resetAccount,
} from "@/lib/security/authVault";

interface BrowserGoogleAuthModalProps {
  account: GoogleAccount;
  onUpdateAccount: (account: GoogleAccount) => void;
  onClose: () => void;
  onNavigate: (url: string) => void;
}

export const GoogleLogoIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const BrowserGoogleAuthModal: React.FC<BrowserGoogleAuthModalProps> = ({
  account,
  onUpdateAccount,
  onClose,
  onNavigate,
}) => {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [isAccountKnown, setIsAccountKnown] = useState<boolean | null>(null);

  // Initialize vault on mount
  useEffect(() => {
    initAuthVault();
  }, []);

  // Detect whether entered email is already an existing registered account
  useEffect(() => {
    const raw = email.trim().toLowerCase();
    if (!raw) {
      setIsAccountKnown(null);
      return;
    }
    const fullEmail = raw.includes("@") ? raw : `${raw}@gmail.com`;
    getRegisteredUser(fullEmail).then((u) => {
      setIsAccountKnown(Boolean(u));
    });
  }, [email]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const raw = email.trim().toLowerCase();
    if (!raw) {
      soundManager.playError();
      setError("Please enter your Gmail address.");
      return;
    }

    const fullEmail = raw.includes("@") ? raw : `${raw}@gmail.com`;

    if (!password) {
      soundManager.playError();
      setError("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    soundManager.playClick();

    try {
      const existingUser = await getRegisteredUser(fullEmail);

      if (existingUser) {
        // --- 1. EXISTING USER: STRICT PASSWORD VERIFICATION ---
        const verification = await verifyUserCredentials(fullEmail, password);

        if (!verification.success) {
          // ❌ WRONG PASSWORD! HARD ACCESS DENIAL
          soundManager.playError();
          setIsSubmitting(false);
          setError(`Incorrect password for ${fullEmail}. Access denied by CyberShield Authenticator.`);
          setPassword(""); // Wipe password field for security
          return; // STOP! DO NOT PROCEED TO LOG IN
        }

        // ✅ PASSWORD IS VERIFIED & MATCHES
        const user = verification.user!;
        const sessionToken = `tok_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

        setPassword("");
        const authenticatedAccount: GoogleAccount = {
          signedIn: true,
          email: user.email,
          name: user.name,
          initials: user.initials,
          lastLogin: Date.now(),
          authVaultHash: user.passwordHash,
          sessionToken,
          securityLevel: "AES_256_GCM",
        };

        onUpdateAccount(authenticatedAccount);
        setIsSubmitting(false);
        soundManager.playSubmitConfirm();
        setIsSwitchingAccount(false);
      } else {
        // --- 2. NEW USER: REGISTER THIS ACCOUNT & SET ITS PASSWORD ---
        if (password.length < 4) {
          soundManager.playError();
          setIsSubmitting(false);
          setError("Password must be at least 4 characters long.");
          return;
        }

        const cleanName =
          name.trim() ||
          fullEmail.split("@")[0].charAt(0).toUpperCase() + fullEmail.split("@")[0].slice(1);

        const newUser = await registerNewUser(fullEmail, cleanName, password);
        const sessionToken = `tok_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

        setPassword("");
        const authenticatedAccount: GoogleAccount = {
          signedIn: true,
          email: newUser.email,
          name: newUser.name,
          initials: newUser.initials,
          lastLogin: Date.now(),
          authVaultHash: newUser.passwordHash,
          sessionToken,
          securityLevel: "AES_256_GCM",
        };

        onUpdateAccount(authenticatedAccount);
        setIsSubmitting(false);
        soundManager.playSubmitConfirm();
        setIsSwitchingAccount(false);
      }
    } catch (err) {
      soundManager.playError();
      setIsSubmitting(false);
      setError("Authentication error. Please try again.");
    }
  };

  const handleQuickDemoSignIn = async () => {
    soundManager.playClick();
    setIsSubmitting(true);
    setError(null);

    // Verify demo credentials with exact password 'temple123'
    const verification = await verifyUserCredentials("scholar.zen@gmail.com", "temple123");
    if (verification.success && verification.user) {
      const demoAccount: GoogleAccount = {
        signedIn: true,
        email: verification.user.email,
        name: verification.user.name,
        initials: verification.user.initials,
        lastLogin: Date.now(),
        authVaultHash: verification.user.passwordHash,
        sessionToken: `tok_demo_${Date.now()}`,
        securityLevel: "AES_256_GCM",
      };
      onUpdateAccount(demoAccount);
      setIsSubmitting(false);
      soundManager.playSubmitConfirm();
      setIsSwitchingAccount(false);
    } else {
      setIsSubmitting(false);
      soundManager.playError();
      setError("Demo authentication failed.");
    }
  };

  const handleResetPassword = async () => {
    soundManager.playClick();
    const raw = email.trim().toLowerCase();
    if (!raw) {
      soundManager.playError();
      setError("Enter the email address you wish to reset.");
      return;
    }
    const fullEmail = raw.includes("@") ? raw : `${raw}@gmail.com`;
    const success = await resetAccount(fullEmail);
    if (success) {
      soundManager.playSubmitConfirm();
      setError(null);
      setPassword("");
      setIsAccountKnown(false);
      setSuccessNotice(`Password for ${fullEmail} has been reset. You can now set a new password.`);
    } else {
      soundManager.playError();
      setError(`No registered account found for ${fullEmail}.`);
    }
  };

  const handleSignOut = () => {
    soundManager.playClick();
    onUpdateAccount({
      signedIn: false,
      email: "",
      name: "",
      initials: "",
    });
    setEmail("");
    setName("");
    setPassword("");
    setError(null);
    setSuccessNotice(null);
    setIsSwitchingAccount(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#2e2515]/45 backdrop-blur-[3px] select-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 8 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="w-full max-w-md bg-[#fdf8e8] border border-[#c2b18c] rounded-2xl shadow-[0_16px_40px_rgba(46,37,21,0.22)] overflow-hidden text-[#2e2515]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#f7e5c6] border-b border-[#c2b18c] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <GoogleLogoIcon className="w-5 h-5" />
            <div className="flex items-center space-x-1 font-semibold text-sm tracking-tight text-[#2e2515]">
              <span>Google Account</span>
              <span className="text-xs text-[#8b7c5c] font-normal">· Temple Browser</span>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full text-[#8b7c5c] hover:text-[#2e2515] hover:bg-[#ebd9b6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {account.signedIn && !isSwitchingAccount ? (
            /* Signed In Profile Card */
            <div className="space-y-5">
              <div className="flex items-center space-x-4 p-4 rounded-xl bg-[#f0e6cc] border border-[#ddceac]">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#4285F4] to-[#34A853] text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
                  {account.initials || "G"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-[#2e2515] truncate">{account.name}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                  <div className="text-xs text-[#8b7c5c] truncate">{account.email}</div>
                  <div className="flex items-center space-x-1.5 mt-1 text-[10px] text-emerald-700 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Google Services Sync Active</span>
                  </div>
                </div>
              </div>

              {/* Quick Launch Services Grid */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#8b7c5c] tracking-wide uppercase">
                  Connected Google Services
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onClose();
                      onNavigate("https://mail.google.com");
                    }}
                    className="flex items-center space-x-2 p-2.5 rounded-lg bg-[#ebd9b6]/70 hover:bg-[#ebd9b6] border border-[#c2b18c] text-left transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#EA4335]" />
                    <span className="font-medium text-[#2e2515]">Gmail Inbox</span>
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onClose();
                      onNavigate("temple://youtube");
                    }}
                    className="flex items-center space-x-2 p-2.5 rounded-lg bg-[#ebd9b6]/70 hover:bg-[#ebd9b6] border border-[#c2b18c] text-left transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#FF0000]" />
                    <span className="font-medium text-[#2e2515]">YouTube Engine</span>
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onClose();
                      onNavigate("https://drive.google.com");
                    }}
                    className="flex items-center space-x-2 p-2.5 rounded-lg bg-[#ebd9b6]/70 hover:bg-[#ebd9b6] border border-[#c2b18c] text-left transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#0F9D58]" />
                    <span className="font-medium text-[#2e2515]">Google Drive</span>
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onClose();
                      onNavigate("https://gemini.google.com");
                    }}
                    className="flex items-center space-x-2 p-2.5 rounded-lg bg-[#ebd9b6]/70 hover:bg-[#ebd9b6] border border-[#c2b18c] text-left transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#8E75FF]" />
                    <span className="font-medium text-[#2e2515]">Gemini AI</span>
                  </button>
                </div>
              </div>

              {/* Account Actions */}
              <div className="pt-2 flex items-center justify-between border-t border-[#ddceac]">
                <button
                  type="button"
                  onClick={() => setIsSwitchingAccount(true)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#a8621f] hover:bg-[#ebd9b6] transition-colors"
                >
                  Switch Account
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#f0e6cc] hover:bg-[#ebd9b6] border border-[#c2b18c] text-[#a83232] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            /* Sign In / Sign Up Form */
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="text-center space-y-1 pb-1">
                <h3 className="font-bold text-base text-[#2e2515]">
                  {isAccountKnown
                    ? "Welcome Back to Google"
                    : isAccountKnown === false
                    ? "Create Temple Google Account"
                    : "Sign in with your Google Account"}
                </h3>
                <p className="text-xs text-[#8b7c5c]">
                  {isAccountKnown
                    ? "Enter your password to verify and access your Google services."
                    : isAccountKnown === false
                    ? "Set your password to register this Gmail address securely."
                    : "Use your existing Gmail to unlock all Google services in Temple Browser."}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[#fde8e8] border border-[#f87171] text-[#a83232] text-xs flex items-start space-x-2 shadow-xs">
                  <ShieldAlert className="w-4 h-4 text-[#a83232] shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{error}</span>
                </div>
              )}

              {successNotice && (
                <div className="p-3 rounded-xl bg-[#e8f2e6] border border-[#a3d99d] text-[#2c6e2e] text-xs flex items-start space-x-2 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{successNotice}</span>
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#3f3520] flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#a8621f]" />
                    <span>Email or Gmail Address</span>
                  </label>
                  {isAccountKnown === true && (
                    <span className="text-[10px] font-mono text-emerald-700 font-semibold flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Account Found</span>
                    </span>
                  )}
                  {isAccountKnown === false && email.length > 3 && (
                    <span className="text-[10px] font-mono text-[#a8621f] font-semibold flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#a8621f]" />
                      <span>New Account</span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    autoFocus
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#fdf1d6] border border-[#c2b18c] focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/20 text-xs font-mono text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none transition-all shadow-inner"
                  />
                </div>
              </div>

              {/* Display Name (Only shown if creating a new account) */}
              {isAccountKnown === false && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#3f3520] flex items-center space-x-1.5">
                    <User className="w-3.5 h-3.5 text-[#a8621f]" />
                    <span>Full Name (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kenji Tanaka"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#fdf1d6] border border-[#c2b18c] focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/20 text-xs text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none transition-all shadow-inner"
                  />
                </div>
              )}

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#3f3520] flex items-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#a8621f]" />
                    <span>Password</span>
                  </label>
                  {isAccountKnown === true && (
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      className="text-[10px] text-[#a8621f] hover:underline"
                    >
                      Reset Password
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isAccountKnown ? "Enter your account password" : "Create a password (min 4 chars)"}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#fdf1d6] border border-[#c2b18c] focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/20 text-xs text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none transition-all shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b7c5c] hover:text-[#2e2515]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] font-semibold text-xs transition-colors flex items-center justify-center space-x-2 shadow-md disabled:opacity-50"
                >
                  <GoogleLogoIcon className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? "Verifying Credentials..."
                      : isAccountKnown
                      ? "Verify Password & Sign In"
                      : "Create Account & Sign In"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {/* Instant 1-Click Demo Account */}
                <button
                  type="button"
                  onClick={handleQuickDemoSignIn}
                  disabled={isSubmitting}
                  className="w-full py-2 px-4 rounded-xl bg-[#ebd9b6] hover:bg-[#e2ceab] border border-[#c2b18c] text-[#3f3520] font-medium text-xs transition-colors flex items-center justify-center space-x-2 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#a8621f]" />
                  <span>1-Click Sign in as Temple Scholar (Demo: temple123)</span>
                </button>

                {isSwitchingAccount && (
                  <button
                    type="button"
                    onClick={() => setIsSwitchingAccount(false)}
                    className="w-full py-1 text-center text-xs text-[#8b7c5c] hover:text-[#2e2515] transition-colors"
                  >
                    Cancel and keep current account
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Security & Sandbox Footer */}
        <div className="px-6 py-2.5 bg-[#f0e6cc] border-t border-[#ddceac] flex items-center justify-between text-[10px] text-[#8b7c5c]">
          <div className="flex items-center space-x-1.5">
            <Lock className="w-3 h-3 text-emerald-600" />
            <span>CyberShield Credential Verification Vault</span>
          </div>
          <span className="font-mono">SHA-256 + Salt</span>
        </div>
      </motion.div>
    </motion.div>
  );
};
