import { useState } from "react";

import { Link } from "react-router-dom";

import {
  Code2,
  ChevronDown,
  Download,
  Palette,
  Check,
  Play,
  Loader2,
  Menu,
} from "lucide-react";

import { themes } from "../../data/themes";

import { exportProjectZip } from "../../utils/zip";

import { useTheme } from "../../hooks/useTheme";
import { useCurrentProject } from "../../hooks/useCurrentProject";

// onMenuClick opens the sidebar drawer (screens below 1280px)
function Header({ onMenuClick, onRun }) {
  const { theme, setTheme } = useTheme();

  const currentProject = useCurrentProject();

  const [showThemes, setShowThemes] = useState(false);

  const [isExporting, setIsExporting] = useState(false);

  async function handleDownload() {
    if (!currentProject || isExporting) return;

    setIsExporting(true);

    try {
      await exportProjectZip(currentProject);
    } catch (error) {
      console.error("ZIP export failed:", error);
      window.alert("Export failed: " + error.message);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <header className="z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-(--border) bg-(--sidebar) px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-6">
        {/* Menu (opens sidebar drawer below 1280px) */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          title="Menu"
          className="shrink-0 rounded-md p-2 text-(--muted) transition hover:bg-(--hover) hover:text-(--text) xl:hidden"
        >
          <Menu size={20} />
        </button>

        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <Code2 size={22} />

          <span className="hidden text-[17px] font-semibold tracking-tight min-[420px]:inline">
            CodeSpace
          </span>
        </Link>

        {/* Breadcrumb (large screens only, the toolbar shows the name elsewhere) */}
        <div className="hidden min-w-0 items-center gap-3 text-sm text-(--muted) lg:flex">
          <Link to="/" className="transition hover:text-(--text)">
            My Projects
          </Link>

          <span>/</span>

          <span className="truncate font-medium text-(--text)">
            {currentProject?.name || "Untitled Project"}
          </span>

          <ChevronDown size={15} className="shrink-0" />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3 lg:gap-4">
        {/* Save Status */}
        <div className="hidden items-center gap-1.5 text-xs text-(--muted) md:flex">
          <Check size={14} />
          All changes saved
        </div>

        {/* Download ZIP */}
        <button
          type="button"
          onClick={handleDownload}
          disabled={!currentProject || isExporting}
          title={
            currentProject ? "Download as ZIP" : "Open a project to export"
          }
          className="rounded-md p-2 text-(--muted) transition hover:bg-(--hover) hover:text-(--text) disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isExporting ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Download size={17} />
          )}
        </button>

        {/* Theme Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowThemes(!showThemes)}
            className="rounded-md p-2 text-(--muted) transition hover:bg-(--hover) hover:text-(--text)"
            title="Change Theme"
          >
            <Palette size={18} />
          </button>

          {showThemes && (
            <div className="absolute right-0 top-11 z-50 w-52 max-w-[calc(100vw-1.5rem)] rounded-lg border border-(--border) bg-(--surface) p-2 shadow-2xl">
              <p className="px-2 py-2 text-[10px] font-semibold tracking-wider text-(--muted)">
                SELECT THEME
              </p>

              {Object.entries(themes).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTheme(key);
                    setShowThemes(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs transition ${
                    theme === key
                      ? "bg-(--active) text-(--text)"
                      : "text-(--muted) hover:bg-(--hover) hover:text-(--text)"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-(--border)"
                    style={{ background: item.vars["--bg"] }}
                  />

                  {item.name}

                  {theme === key && <Check size={14} className="ml-auto" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Run (on phones it switches to the Output panel) */}
        <button
          type="button"
          onClick={onRun}
          className="flex items-center gap-2 rounded-md bg-(--accent) px-3 py-2 text-xs font-semibold text-(--accent-text) transition hover:opacity-85 sm:px-3.5"
        >
          <Play size={13} fill="currentColor" />
          Run
        </button>

        {/* Profile */}
        <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-(--active) text-xs font-semibold sm:flex">
          OM
        </div>
      </div>
    </header>
  );
}

export default Header;
