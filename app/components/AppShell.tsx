"use client";

import Link from "next/link";
import { AudioLines, FolderClock, Mic2, Moon, Settings, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const navItems = [
  { href: "/", label: "New Voiceover", icon: Mic2 },
  { href: "/projects", label: "Project History", icon: FolderClock },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("voiceover-agent-theme");
    if (storedTheme === "dark" || storedTheme === "light") {
      setTheme(storedTheme);
    }
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem("voiceover-agent-theme", nextTheme);
  }

  return (
    <main className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)]" data-theme={theme}>
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[280px_1fr]">
        <aside className="border-r border-[var(--shell-border)] bg-[var(--shell-bg)] px-5 py-6 text-white">
          <div className="mb-8 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-teal-500 text-white shadow-lg shadow-teal-950/20">
              <AudioLines size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Voiceover Agent</h1>
              <p className="text-sm text-emerald-100/75">AI voice director for product demos.</p>
            </div>
          </div>

          <nav className="grid gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-emerald-50 hover:bg-white/10"
                  href={item.href}
                  key={item.href}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-semibold text-emerald-50 hover:bg-white/10"
            onClick={toggleTheme}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </aside>

        <section className="min-w-0 px-5 py-6 lg:px-8">
          {children}
        </section>
      </div>
    </main>
  );
}
