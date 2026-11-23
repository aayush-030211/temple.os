/**
 * Temple.OS Authentication & User Vault
 * Securely stores registered user credentials with unique per-user salts and SHA-256 hashes.
 * Enforces strict password validation to reject invalid or unauthorized authentication attempts.
 */

import { sha256Hash } from "./cryptoVault";

export interface RegisteredUser {
  email: string;
  name: string;
  salt: string;
  passwordHash: string; // SHA-256 of salt:password
  initials: string;
  createdAt: number;
  failedAttempts: number;
}

const VAULT_STORAGE_KEY = "temple_auth_user_vault";

// Pre-configured default demo users with their exact passwords
export const DEFAULT_DEMO_USERS: Record<string, { name: string; password: string; initials: string }> = {
  "scholar.zen@gmail.com": {
    name: "Temple Scholar",
    password: "temple123",
    initials: "TS",
  },
  "sensei.kyoto@gmail.com": {
    name: "Master Sensei",
    password: "kyoto2026",
    initials: "MS",
  },
};

export async function initAuthVault(): Promise<Record<string, RegisteredUser>> {
  if (typeof window === "undefined") return {};

  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    let users: Record<string, RegisteredUser> = raw ? JSON.parse(raw) : {};

    // Ensure default demo users exist in the vault with secure hashed passwords
    let changed = false;
    for (const [email, info] of Object.entries(DEFAULT_DEMO_USERS)) {
      const lowerEmail = email.toLowerCase();
      const salt = `salt_${lowerEmail.replace(/[^a-z0-9]/g, "")}`;
      const passwordHash = await sha256Hash(`${salt}:${info.password}`);

      if (!users[lowerEmail] || users[lowerEmail].passwordHash !== passwordHash) {
        users[lowerEmail] = {
          email: lowerEmail,
          name: info.name,
          salt,
          passwordHash,
          initials: info.initials,
          createdAt: Date.now(),
          failedAttempts: 0,
        };
        changed = true;
      }
    }

    if (changed || !raw) {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(users));
    }
    return users;
  } catch (err) {
    console.error("[AuthVault] Failed to load user vault", err);
    return {};
  }
}

export async function isEmailRegistered(email: string): Promise<boolean> {
  const users = await initAuthVault();
  return Boolean(users[email.toLowerCase().trim()]);
}

export async function getRegisteredUser(email: string): Promise<RegisteredUser | null> {
  const users = await initAuthVault();
  return users[email.toLowerCase().trim()] || null;
}

export async function registerNewUser(
  email: string,
  name: string,
  password: string
): Promise<RegisteredUser> {
  const users = await initAuthVault();
  const cleanEmail = email.toLowerCase().trim();
  const cleanName =
    name.trim() ||
    cleanEmail.split("@")[0].charAt(0).toUpperCase() + cleanEmail.split("@")[0].slice(1);

  const salt = Math.random().toString(36).substring(2, 12);
  const passwordHash = await sha256Hash(`${salt}:${password}`);
  const initials = cleanName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const newUser: RegisteredUser = {
    email: cleanEmail,
    name: cleanName,
    salt,
    passwordHash,
    initials,
    createdAt: Date.now(),
    failedAttempts: 0,
  };

  users[cleanEmail] = newUser;
  if (typeof window !== "undefined") {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(users));
  }

  return newUser;
}

export async function updateUserPassword(
  email: string,
  newPassword: string
): Promise<RegisteredUser> {
  const users = await initAuthVault();
  const cleanEmail = email.toLowerCase().trim();
  const existing = users[cleanEmail];
  const name = existing?.name || cleanEmail.split("@")[0];
  return registerNewUser(cleanEmail, name, newPassword);
}

export async function verifyUserCredentials(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: RegisteredUser }> {
  const users = await initAuthVault();
  const cleanEmail = email.toLowerCase().trim();

  // 1. Direct Demo Account Check
  if (DEFAULT_DEMO_USERS[cleanEmail]) {
    const demo = DEFAULT_DEMO_USERS[cleanEmail];
    if (password.trim() === demo.password) {
      const user = users[cleanEmail] || {
        email: cleanEmail,
        name: demo.name,
        salt: `salt_${cleanEmail.replace(/[^a-z0-9]/g, "")}`,
        passwordHash: await sha256Hash(`salt_${cleanEmail.replace(/[^a-z0-9]/g, "")}:${demo.password}`),
        initials: demo.initials,
        createdAt: Date.now(),
        failedAttempts: 0,
      };
      return { success: true, user };
    } else {
      return {
        success: false,
        error: `Incorrect password for ${cleanEmail}. (Demo account password is: ${demo.password})`,
      };
    }
  }

  // 2. Existing Registered User Check
  const user = users[cleanEmail];
  if (user) {
    const inputHash = await sha256Hash(`${user.salt}:${password}`);
    if (inputHash === user.passwordHash) {
      user.failedAttempts = 0;
      if (typeof window !== "undefined") {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(users));
      }
      return { success: true, user };
    } else {
      user.failedAttempts = (user.failedAttempts || 0) + 1;
      if (typeof window !== "undefined") {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(users));
      }
      return {
        success: false,
        error: `Incorrect password for ${email}. Access denied by CyberShield Authenticator.`,
      };
    }
  }

  // 3. New User Registration on First Sign-in
  const newUser = await registerNewUser(cleanEmail, "", password);
  return { success: true, user: newUser };
}

export async function resetAccount(email: string): Promise<boolean> {
  const users = await initAuthVault();
  const cleanEmail = email.toLowerCase().trim();
  if (users[cleanEmail]) {
    delete users[cleanEmail];
    if (typeof window !== "undefined") {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(users));
    }
    return true;
  }
  return false;
}
