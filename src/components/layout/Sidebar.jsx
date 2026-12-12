import { useEffect } from "react";

import { NavLink } from "react-router-dom";

import { Folder, Plus, Search, Settings, FileCode2, X } from "lucide-react";

import { useProjects } from "../../hooks/useProjects";

// Static sidebar from 1280px up. Below that it is a slide-in drawer.
function Sidebar({ open = false, onClose }) {
  const { projects, openCreateProjectModal } = useProjects();

  // Latest 5 projects, newest first
  const recentProjects = [...projects].reverse().slice(0, 5);

  // Escape closes the drawer
  useEffect(() => {
    if (!open) return;

    function handleKey(event) {
      if (event.key === "Escape") onClose?.();
    }

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop (drawer mode only) */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 xl:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] shrink-0 flex-col overflow-y-auto border-r border-(--border) bg-(--sidebar) transition-transform duration-200 xl:static xl:z-auto xl:w-57.5 xl:max-w-none xl:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer header (hidden on desktop) */}
        <div className="flex items-center justify-between px-4 pt-4 xl:hidden">
          <span className="text-sm font-semibold">Menu</span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md p-1.5 text-(--muted) transition hover:bg-(--hover) hover:text-(--text)"
          >
            <X size={18} />
          </button>
        </div>

        {/* New Project */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              openCreateProjectModal();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-(--border) bg-(--surface) py-2.5 text-xs transition hover:bg-(--hover)"
          >
            <Plus size={16} />
            New Project
          </button>
        </div>

        {/* Navigation */}
        <div className="px-3">
          <p className="mb-3 px-2 text-[10px] font-semibold tracking-wider text-(--subtle)">
            WORKSPACE
          </p>

          <NavLink
            to="/"
            end
            onClick={onClose}
            className={({ isActive }) =>
              `mb-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs transition ${
                isActive
                  ? "bg-(--active) text-(--text)"
                  : "text-(--muted) hover:bg-(--hover) hover:text-(--text)"
              }`
            }
          >
            <Folder size={16} />
            My Projects
          </NavLink>

          {/* Explore: not built yet, so it is disabled */}
          <button
            type="button"
            disabled
            title="Coming soon"
            className="mb-1 flex w-full cursor-not-allowed items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-(--subtle)"
          >
            <Search size={16} />
            Explore
            <span className="ml-auto rounded border border-(--border) px-1.5 py-0.5 text-[9px]">
              Soon
            </span>
          </button>
        </div>

        {/* Recent Projects */}
        <div className="mt-8 px-3">
          <div className="mb-3 flex items-center justify-between px-2">
            <p className="text-[10px] font-semibold tracking-wider text-(--subtle)">
              RECENT PROJECTS
            </p>

            <span className="text-[10px] text-(--muted)">
              {projects.length}
            </span>
          </div>

          {recentProjects.map((project) => (
            <NavLink
              key={project.id}
              to={`/editor/${project.id}`}
              onClick={onClose}
              className={({ isActive }) =>
                `mb-1 flex w-full items-center gap-3 truncate rounded-md px-3 py-2.5 text-xs transition ${
                  isActive
                    ? "bg-(--active) text-(--text)"
                    : "text-(--muted) hover:bg-(--hover) hover:text-(--text)"
                }`
              }
            >
              <FileCode2 size={16} className="shrink-0" />
              <span className="truncate">{project.name}</span>
            </NavLink>
          ))}

          {projects.length === 0 && (
            <p className="px-3 py-2 text-xs text-(--subtle)">
              No recent projects
            </p>
          )}
        </div>

        {/* Settings: not built yet, so it is disabled */}
        <div className="mt-auto border-t border-(--border) p-3">
          <button
            type="button"
            disabled
            title="Coming soon"
            className="flex w-full cursor-not-allowed items-center gap-3 rounded-md px-3 py-2.5 text-xs text-(--subtle)"
          >
            <Settings size={16} />
            Settings
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
