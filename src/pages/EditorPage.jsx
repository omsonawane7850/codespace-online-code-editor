import { useCallback, useEffect, useMemo, useState } from "react";

import { Navigate, useParams } from "react-router-dom";

import { SandpackProvider, SandpackLayout } from "@codesandbox/sandpack-react";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import StatusBar from "../components/layout/StatusBar";
import WorkspaceToolbar from "../components/layout/WorkspaceToolbar";

import FileExplorer from "../components/editor/FileExplorer";
import EditorPanel from "../components/editor/EditorPanel";
import ProjectFilesSync from "../components/editor/ProjectFilesSync";

import PreviewPanel from "../components/preview/PreviewPanel";

import initialFiles from "../data/initialFiles";

import { themes } from "../data/themes";

import { loadEditorState, clearEditorState } from "../utils/editorState";
import {
  detectEntry,
  usesTailwind,
  hideTemplateLeftovers,
  stripTemplateLeftovers,
} from "../utils/projectKind";

import { useTheme } from "../hooks/useTheme";
import { useProjects } from "../hooks/useProjects";
import { useViewport } from "../hooks/useViewport";

// Files that Sandpack's "react" template injects on its own.
// Any of these that the project does not really own gets hidden.
const TEMPLATE_PATHS = [
  "/App.js",
  "/index.js",
  "/styles.css",
  "/public/index.html",
];

// Files that Sandpack's "static" template injects on its own
const STATIC_TEMPLATE_PATHS = ["/index.js", "/styles.css"];

// If any of these exist, the project is a JS/React project, not a plain HTML site
const JS_ENTRIES = [
  "/src/main.jsx",
  "/src/main.js",
  "/src/index.jsx",
  "/src/index.js",
  "/index.jsx",
  "/index.js",
];

// Entry files that clearly mean "this upload is its own project"
// (plain /index.js is excluded: it is also the starter's entry)
const OWN_ENTRIES = [
  "/src/main.jsx",
  "/src/main.js",
  "/src/index.jsx",
  "/src/index.js",
  "/index.jsx",
];

const ROOT_HTML = /^\/[^/]+\.html$/i;

const TAILWIND_URL = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4";

// Defined outside the component so the reference never changes between renders
const providerStyle = {
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minHeight: 0,
  width: "100%",
  height: "auto",
};

const codeOf = (file) => (typeof file === "string" ? file : (file?.code ?? ""));

const isVisibleFile = (files, path) => files[path] && !files[path].hidden;

const hasJsEntry = (files) =>
  JS_ENTRIES.some((path) => isVisibleFile(files, path));

const hasRootHtml = (files) =>
  Object.keys(files).some((path) => ROOT_HTML.test(path));

// Plain HTML site: has /index.html and no JS entry file
function isStaticProject(files) {
  return Boolean(isVisibleFile(files, "/index.html")) && !hasJsEntry(files);
}

// Does this upload bring its own runnable project (HTML page or own JS entry)?
function bringsOwnProject(incoming) {
  return (
    hasRootHtml(incoming) ||
    Object.keys(incoming).some((path) => OWN_ENTRIES.includes(path))
  );
}

// Remove starter files that the user never edited
function removeUntouchedStarter(files) {
  const result = { ...files };

  for (const [path, starter] of Object.entries(initialFiles)) {
    if (result[path] && codeOf(result[path]) === starter.code) {
      delete result[path];
    }
  }

  return result;
}

// Locks the browser page itself (html + body) while the editor is open, so
// nothing can scroll and no white body background shows below the workspace.
// Only the editor / preview scroll inside their own panels.
// It is undone when leaving the editor, so "My Projects" still scrolls normally.
function useLockPageScroll(background) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const previous = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      htmlBackground: html.style.background,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
      bodyBackground: body.style.background,
    };

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    html.style.background = background;

    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.background = background;

    // In case the page was already scrolled before opening the editor
    window.scrollTo(0, 0);

    return () => {
      html.style.overflow = previous.htmlOverflow;
      html.style.overscrollBehavior = previous.htmlOverscroll;
      html.style.background = previous.htmlBackground;

      body.style.overflow = previous.bodyOverflow;
      body.style.overscrollBehavior = previous.bodyOverscroll;
      body.style.background = previous.bodyBackground;
    };
  }, [background]);
}

// Main Editor Page
function EditorPage() {
  const { projectId } = useParams();

  const { projects, updateProjectFiles } = useProjects();

  const { theme } = useTheme();

  // Bumped after import so the workspace remounts with the new files
  const [reloadCount, setReloadCount] = useState(0);

  // Find current project using URL ID
  const currentProject = projects.find((project) => project.id === projectId);

  // Invalid project ID
  if (projectId && !currentProject) {
    return <Navigate to="/" replace />;
  }

  const projectFiles = currentProject?.files || initialFiles;

  // Folder / ZIP ("replace") removes every old file, including starter code.
  // Files ("merge") add to the project. Special cases for merge:
  //  - untouched starter files are dropped when the upload is runnable
  //  - an HTML page uploaded into a JS project can replace the project (asks first)
  // Returns a message string, or nothing on plain success.
  function handleImport(newFiles, mode) {
    if (!currentProject) {
      return "Open a project first (create one from the sidebar)";
    }

    if (mode === "replace") {
      const confirmed = window.confirm(
        "Importing will delete all current files in this project and replace them with the imported ones. Continue?",
      );

      if (!confirmed) return "Import cancelled";
    }

    // Drop hidden placeholder files from the old project before merging
    const visibleOldFiles = Object.fromEntries(
      Object.entries(currentProject.files).filter(([, file]) => !file.hidden),
    );

    let merged =
      mode === "replace"
        ? { ...newFiles }
        : { ...visibleOldFiles, ...newFiles };

    // 1. New runnable upload -> remove starter files the user never edited
    if (mode === "merge" && bringsOwnProject(newFiles)) {
      merged = removeUntouchedStarter(merged);
    }

    // 2. HTML page uploaded into a project that has its own JS app:
    //    both cannot run together, so offer to replace the project
    if (
      mode === "merge" &&
      hasRootHtml(newFiles) &&
      !hasJsEntry(newFiles) &&
      hasJsEntry(merged)
    ) {
      const confirmed = window.confirm(
        "This project already has its own JavaScript app, so an HTML page cannot run next to it. Replace the whole project with the uploaded HTML page? All current files will be deleted.",
      );

      if (!confirmed) return "Import cancelled (HTML page was not added)";

      merged = { ...newFiles };
    }

    let note = "";

    // 3. No JS entry left -> this is an HTML project. Preview needs /index.html.
    if (!hasJsEntry(merged)) {
      if (!merged["/index.html"]) {
        const htmlPath =
          Object.keys(newFiles).find((path) => ROOT_HTML.test(path)) ||
          Object.keys(merged).find((path) => ROOT_HTML.test(path));

        if (htmlPath) {
          merged["/index.html"] = merged[htmlPath];
          delete merged[htmlPath];

          note = `${htmlPath.slice(1)} renamed to index.html so it can run in the preview`;
        }
      }

      // The React starter's package.json can break the static preview
      if (merged["/index.html"] && !newFiles["/package.json"]) {
        delete merged["/package.json"];
      }
    }

    updateProjectFiles(currentProject.id, stripTemplateLeftovers(merged));

    clearEditorState(currentProject.id);

    setReloadCount((count) => count + 1);

    return note || undefined;
  }

  return (
    <EditorWorkspace
      key={`${projectId || "default"}-${reloadCount}`}
      projectId={projectId}
      projectFiles={projectFiles}
      theme={theme}
      onImport={handleImport}
    />
  );
}

// Editor Workspace
function EditorWorkspace({ projectId, projectFiles, theme, onImport }) {
  // Screen size: "desktop" (1280+) | "laptop" (1024+) | "tablet" (768+) | "mobile"
  const viewport = useViewport();

  const isMobile = viewport === "mobile";
  const sideBySide = viewport === "desktop" || viewport === "laptop";

  // No page scroll in the editor, and the page background matches the theme
  useLockPageScroll(themes[theme].vars["--bg"]);

  // Phones show one panel at a time
  const [mobilePanel, setMobilePanel] = useState("code");

  // Drawers (sidebar below 1280px, file explorer below 1024px)
  const [navOpen, setNavOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);

  const openNav = useCallback(() => setNavOpen(true), []);
  const closeNav = useCallback(() => setNavOpen(false), []);
  const openExplorer = useCallback(() => setExplorerOpen(true), []);
  const closeExplorer = useCallback(() => setExplorerOpen(false), []);

  // After picking a file: close the drawer and go back to the code
  const handleFileSelect = useCallback(() => {
    setExplorerOpen(false);
    setMobilePanel("code");
  }, []);

  // Autorun is on, so "Run" just brings the output into view on phones
  const handleRun = useCallback(() => {
    if (isMobile) setMobilePanel("preview");
  }, [isMobile]);

  // Project files with old starter-template leftovers removed
  const [cleanFiles] = useState(() =>
    stripTemplateLeftovers(
      Object.fromEntries(
        Object.entries(projectFiles).filter(([, file]) => !file.hidden),
      ),
    ),
  );

  // Plain HTML project? Then use Sandpack's "static" template
  const [isStatic] = useState(() => isStaticProject(cleanFiles));

  // Real entry file of this project (/index.html, src/main.jsx, index.js, ...)
  const [entry] = useState(() =>
    isStatic ? "/index.html" : detectEntry(cleanFiles),
  );

  // Project files + hidden overrides so template files never show or run
  const [files] = useState(() => {
    if (isStatic) {
      const hidden = {};

      for (const path of STATIC_TEMPLATE_PATHS) {
        if (!cleanFiles[path]) {
          hidden[path] = { code: "", hidden: true };
        }
      }

      return { ...cleanFiles, ...hidden };
    }

    const base = hideTemplateLeftovers(cleanFiles, entry);

    const extraHidden = {};

    for (const path of TEMPLATE_PATHS) {
      if (!cleanFiles[path] && path !== entry) {
        extraHidden[path] = { code: "", hidden: true };
      }
    }

    return { ...base, ...extraHidden };
  });

  // Restore last active file + open tabs, minus anything hidden
  const [editorState] = useState(() => {
    const saved = loadEditorState(projectId, cleanFiles);

    const isVisible = (path) => files[path] && !files[path].hidden;

    const visibleFiles = (saved.visibleFiles || []).filter(isVisible);

    let activeFile;

    if (isVisible(saved.activeFile)) {
      activeFile = saved.activeFile;
    } else if (isStatic) {
      activeFile = "/index.html";
    } else {
      activeFile = visibleFiles[0] || Object.keys(files).find(isVisible);
    }

    return { activeFile, visibleFiles };
  });

  // Tailwind in preview (Vite plugin doesn't run here, so use the browser build)
  const [tailwind] = useState(() => usesTailwind(cleanFiles));

  // Stable references: new objects on every render can make Sandpack
  // think its props changed and reset the editor content
  const customSetup = useMemo(() => ({ entry }), [entry]);

  const options = useMemo(
    () => ({
      activeFile: editorState.activeFile,
      visibleFiles: editorState.visibleFiles,
      externalResources: tailwind ? [TAILWIND_URL] : [],
      autorun: true,
      recompileMode: "delayed",
      recompileDelay: 500,
    }),
    [editorState, tailwind],
  );

  // Row on laptop/desktop, stacked (editor above preview) on tablet and phone
  const layoutStyle = useMemo(
    () => ({
      display: "flex",
      flexDirection: sideBySide ? "row" : "column",
      flexWrap: "nowrap",
      flex: 1,
      minHeight: 0,
      width: "100%",
      border: "none",
      borderRadius: 0,
      gap: "1px",
      background: "var(--border)",
      overflow: "hidden",
    }),
    [sideBySide],
  );

  // On phones only the selected panel is shown (the other stays mounted)
  const hideCode = isMobile && mobilePanel !== "code";
  const previewClass =
    isMobile && mobilePanel !== "preview" ? "hidden" : "flex";

  return (
    <div
      style={themes[theme].vars}
      className="fixed inset-0 flex flex-col overflow-hidden bg-(--bg) text-(--text)"
    >
      <Header onMenuClick={openNav} onRun={handleRun} />

      <div className="flex min-h-0 flex-1">
        <Sidebar open={navOpen} onClose={closeNav} />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <WorkspaceToolbar
            onToggleExplorer={openExplorer}
            mobilePanel={mobilePanel}
            onMobilePanelChange={setMobilePanel}
          />

          <SandpackProvider
            template={isStatic ? "static" : "react"}
            files={files}
            theme={theme === "light" ? "light" : "dark"}
            customSetup={customSetup}
            style={providerStyle}
            options={options}
          >
            <ProjectFilesSync projectId={projectId} />

            <SandpackLayout style={layoutStyle}>
              <FileExplorer
                onImport={onImport}
                open={explorerOpen}
                onClose={closeExplorer}
                onFileSelect={handleFileSelect}
              />

              {/* "contents" = wrapper does not affect the layout.
                  "hidden" = the whole editor is hidden on the Output tab (phones). */}
              <div className={hideCode ? "hidden" : "contents"}>
                <EditorPanel className="flex" />
              </div>

              <PreviewPanel className={previewClass} />
            </SandpackLayout>
          </SandpackProvider>

          <StatusBar />
        </main>
      </div>
    </div>
  );
}

export default EditorPage;
