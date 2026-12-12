"use client";

import { ArrowLeft, Check, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatCurrency } from "@/lib/format";

interface AdminAccount {
  id: string;
  accountNumber: string;
  alias: string | null;
  broker: string;
  server: string;
  balance: number;
  equity: number;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "VIEWER";
  accountIds: string[];
}

export function AdminClient({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [savingAliasId, setSavingAliasId] = useState<string | null>(null);
  const [savedAliasId, setSavedAliasId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setUsers(data.users);
    setAccounts(data.accounts);
    const nextAliases: Record<string, string> = {};
    for (const acc of data.accounts as AdminAccount[]) {
      nextAliases[acc.id] = acc.alias ?? "";
    }
    setAliases(nextAliases);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function saveAlias(accountId: string) {
    setSavingAliasId(accountId);
    const res = await fetch(`/api/admin/accounts/${accountId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alias: aliases[accountId] ?? "" }),
    });
    setSavingAliasId(null);
    if (res.ok) {
      setSavedAliasId(accountId);
      setTimeout(() => setSavedAliasId(null), 1500);
      await loadData();
    }
  }

  async function handleCreateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password,
        role: "VIEWER",
        accountIds: selectedAccounts,
      }),
    });
    setCreating(false);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(err.error ?? "Failed to create user");
      return;
    }

    setName("");
    setEmail("");
    setPassword("");
    setSelectedAccounts([]);
    await loadData();
  }

  async function toggleUserAccount(user: AdminUser, accountId: string) {
    const exists = user.accountIds.includes(accountId);
    const nextIds = exists
      ? user.accountIds.filter((id) => id !== accountId)
      : [...user.accountIds, accountId];

    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountIds: nextIds }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  async function deleteUser(userId: string) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadData();
    }
  }

  async function deleteAccount(accountId: string, label: string) {
    if (!window.confirm(`Hapus akun "${label}" secara permanen?\n\nSemua posisi dan snapshot historis akan ikut terhapus.`)) return;
    setDeletingAccountId(accountId);
    const res = await fetch(`/api/admin/accounts/${accountId}`, {
      method: "DELETE",
    });
    setDeletingAccountId(null);
    if (res.ok) {
      await loadData();
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex h-8 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <h1 className="text-sm font-semibold tracking-tight">
              ADMIN SETTINGS
            </h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-4">
        {/* Account Aliases */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            MT5 Account Aliases
          </h2>

          {accounts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No MT5 accounts ingested yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                      #{acc.accountNumber} Â· {acc.broker}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                      Balance {formatCurrency(acc.balance)} Â· Equity{" "}
                      {formatCurrency(acc.equity)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={aliases[acc.id] ?? ""}
                      onChange={(e) =>
                        setAliases((prev) => ({
                          ...prev,
                          [acc.id]: e.target.value,
                        }))
                      }
                      placeholder="e.g. PropFirm - Phase 1"
                      className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#52525B] focus:outline-none sm:w-56"
                    />
                    <button
                      type="button"
                      disabled={savingAliasId === acc.id}
                      onClick={() => saveAlias(acc.id)}
                      className="flex h-8 shrink-0 items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-hover)] px-3 text-xs font-medium text-[var(--text-primary)] hover:opacity-80 disabled:opacity-50"
                    >
                      {savedAliasId === acc.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#10B981]" />
                          Saved
                        </>
                      ) : savingAliasId === acc.id ? (
                        "Saving..."
                      ) : (
                        "Save"
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={deletingAccountId === acc.id}
                      onClick={() => deleteAccount(acc.id, acc.alias || `#${acc.accountNumber}`)}
                      title="Delete this account permanently"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-rose-500/40 hover:text-rose-500 disabled:opacity-50"
                    >
                      {deletingAccountId === acc.id ? (
                        <span className="text-[10px]">...</span>
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Create Viewer User */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Create Viewer User
            </h2>
          </div>

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#52525B] focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#52525B] focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#52525B] focus:outline-none"
              />
            </div>

            {accounts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Assign Permitted Accounts:
                </p>
                <div className="flex flex-wrap gap-2">
                  {accounts.map((acc) => {
                    const checked = selectedAccounts.includes(acc.id);
                    return (
                      <label
                        key={acc.id}
                        className={`flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors ${
                          checked
                            ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--text-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setSelectedAccounts((prev) =>
                              checked
                                ? prev.filter((id) => id !== acc.id)
                                : [...prev, acc.id],
                            )
                          }
                        />
                        <span>{acc.alias || `#${acc.accountNumber}`}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {error && <p className="text-xs text-rose-500">{error}</p>}

            <button
              type="submit"
              disabled={creating}
              className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create Viewer"}
            </button>
          </form>
        </section>

        {/* Users & Access Matrix */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Users & Account Access
            </h2>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {users.map((u) => (
              <div key={u.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {u.name}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                          u.role === "ADMIN"
                            ? "bg-emerald-500/10 text-[#10B981]"
                            : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {u.email}
                    </p>
                  </div>

                  {u.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => deleteUser(u.id)}
                      title="Delete user"
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-rose-500/40 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {u.role === "VIEWER" && accounts.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {accounts.map((acc) => {
                      const assigned = u.accountIds.includes(acc.id);
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => toggleUserAccount(u, acc.id)}
                          className={`rounded border px-2 py-1 text-[11px] transition-colors ${
                            assigned
                              ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--text-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {acc.alias || `#${acc.accountNumber}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
