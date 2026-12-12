import { PanelLeft, MoreHorizontal } from "lucide-react";

import { useCurrentProject } from "../../hooks/useCurrentProject";

const PANELS = [
  { id: "code", label: "Code" },
  { id: "preview", label: "Output" },
];

// onToggleExplorer opens the file drawer (below 1024px).
// The Code / Output switch only shows on phones (below 768px).
function WorkspaceToolbar({
  onToggleExplorer,
  mobilePanel,
  onMobilePanelChange,
}) {
  const currentProject = useCurrentProject();

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-(--border) px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleExplorer}
          aria-label="Show files"
          title="Show files"
          className="shrink-0 rounded p-1.5 text-(--muted) transition hover:bg-(--hover) hover:text-(--text) lg:hidden"
        >
          <PanelLeft size={17} />
        </button>

        <span className="truncate text-sm font-medium">
          {currentProject?.name || "Untitled Project"}
        </span>

        <span className="hidden shrink-0 rounded border border-(--border) px-2 py-1 text-[10px] text-(--muted) sm:inline">
          React
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* Code / Output switch (phones only) */}
        <div className="flex rounded-md border border-(--border) p-0.5 md:hidden">
          {PANELS.map((panel) => (
            <button
              key={panel.id}
              type="button"
              onClick={() => onMobilePanelChange(panel.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition ${
                mobilePanel === panel.id
                  ? "bg-(--active) text-(--text)"
                  : "text-(--muted) hover:text-(--text)"
              }`}
            >
              {panel.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="hidden text-(--muted) transition hover:text-(--text) sm:block"
        >
          <MoreHorizontal size={19} />
        </button>
      </div>
    </div>
  );
}

export default WorkspaceToolbar;
