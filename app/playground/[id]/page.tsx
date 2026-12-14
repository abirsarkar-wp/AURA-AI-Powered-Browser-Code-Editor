"use client";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { SidebarInset, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import LoadingStep from "@/modules/playground/components/loader";
import {PlaygroundEditor} from "@/modules/playground/components/playground-editor";
import { TemplateFileTree } from "@/modules/playground/components/playground-explorer";
import ToggleAI from "@/modules/playground/components/toggle-ai";
import { CommandPalette, fileName, type PaletteCommand } from "@/modules/playground/components/command-palette";
import { useAISuggestions } from "@/modules/playground/hooks/useAISuggestion";
import { useFileExplorer } from "@/modules/playground/hooks/useFileExplorer";
import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import { findFilePath } from "@/modules/playground/lib";
import { getEditorLanguage } from "@/modules/playground/lib/editor-config";
import {
  TemplateFile,
  TemplateFolder,
  TemplateItem,
} from "@/modules/playground/lib/path-to-json";
import dynamic from "next/dynamic";
import { loader } from "@monaco-editor/react";
import type { ImperativePanelHandle } from "react-resizable-panels";
import { useWebContainer } from "@/modules/webcontainers/hooks/useWebContainer";
import {
  AlertCircle,
  Command as CommandIcon,
  FileText,
  FolderOpen,
  PanelRight,
  Save,
  X,
} from "lucide-react";
import { useParams } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

// xterm (inside the preview) touches `document` when imported, which crashed server rendering of this page
const WebContainerPreview = dynamic(() => import("@/modules/webcontainers/components/webcontainer-preview"), { ssr: false });

const MainPlaygroundPage = () => {
  const { id } = useParams<{ id: string }>();
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteCommandMode, setPaletteCommandMode] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const previewPanelRef = useRef<ImperativePanelHandle>(null);
  const { toggleSidebar } = useSidebar();

  // Start downloading Monaco while the project data loads, instead of after it
  useEffect(() => {
    loader.init().catch(() => {});
  }, []);

  const { playgroundData, templateData, isLoading, error, saveTemplateData } =
    usePlayground(id);

    const aiSuggestions = useAISuggestions();

  const {
    setTemplateData,
    setActiveFileId,
    setPlaygroundId,
    setOpenFiles,
    activeFileId,
    closeAllFiles,
    closeFile,
    openFile,
    openFiles,

    handleAddFile,
    handleAddFolder,
    handleDeleteFile,
    handleDeleteFolder,
    handleRenameFile,
    handleRenameFolder,
    updateFileContent
  } = useFileExplorer();

  const {
    serverUrl,
    isLoading: containerLoading,
    error: containerError,
    instance,
    writeFileSync,
  } = useWebContainer({ templateData });

  const lastSyncedContent = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    setPlaygroundId(id);
  }, [id, setPlaygroundId]);

  useEffect(() => {
    if (templateData && !openFiles.length) {
      setTemplateData(templateData);
    }
  }, [templateData, setTemplateData, openFiles.length]);

  // Create wrapper functions that pass saveTemplateData
  const wrappedHandleAddFile = useCallback(
    (newFile: TemplateFile, parentPath: string) => {
      return handleAddFile(
        newFile,
        parentPath,
        writeFileSync!,
        instance,
        saveTemplateData
      );
    },
    [handleAddFile, writeFileSync, instance, saveTemplateData]
  );

  const wrappedHandleAddFolder = useCallback(
    (newFolder: TemplateFolder, parentPath: string) => {
      return handleAddFolder(newFolder, parentPath, instance, saveTemplateData);
    },
    [handleAddFolder, instance, saveTemplateData]
  );

  const wrappedHandleDeleteFile = useCallback(
    (file: TemplateFile, parentPath: string) => {
      return handleDeleteFile(file, parentPath, saveTemplateData);
    },
    [handleDeleteFile, saveTemplateData]
  );

  const wrappedHandleDeleteFolder = useCallback(
    (folder: TemplateFolder, parentPath: string) => {
      return handleDeleteFolder(folder, parentPath, saveTemplateData);
    },
    [handleDeleteFolder, saveTemplateData]
  );

  const wrappedHandleRenameFile = useCallback(
    (
      file: TemplateFile,
      newFilename: string,
      newExtension: string,
      parentPath: string
    ) => {
      return handleRenameFile(
        file,
        newFilename,
        newExtension,
        parentPath,
        saveTemplateData
      );
    },
    [handleRenameFile, saveTemplateData]
  );

  const wrappedHandleRenameFolder = useCallback(
    (folder: TemplateFolder, newFolderName: string, parentPath: string) => {
      return handleRenameFolder(
        folder,
        newFolderName,
        parentPath,
        saveTemplateData
      );
    },
    [handleRenameFolder, saveTemplateData]
  );

  const activeFile = openFiles.find((file) => file.id === activeFileId);
  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const handleFileSelect = (file: TemplateFile) => {
    openFile(file);
  };

  const handleSave = useCallback(
    async (fileId?: string) => {
      const targetFileId = fileId || activeFileId;
      if (!targetFileId) return;

      const fileToSave = openFiles.find((f) => f.id === targetFileId);

      if (!fileToSave) return;

      const latestTemplateData = useFileExplorer.getState().templateData;
      if (!latestTemplateData) return

      try {
            const filePath = findFilePath(fileToSave, latestTemplateData);
        if (!filePath) {
          toast.error(
            `Could not find path for file: ${fileToSave.filename}.${fileToSave.fileExtension}`
          );
          return;
        }

   const updatedTemplateData = JSON.parse(
          JSON.stringify(latestTemplateData)
        );

          const updateFileContent = (items: TemplateItem[]): TemplateItem[] =>
          items.map((item) => {
            if ("folderName" in item) {
              return { ...item, items: updateFileContent(item.items) };
            } else if (
              item.filename === fileToSave.filename &&
              item.fileExtension === fileToSave.fileExtension
            ) {
              return { ...item, content: fileToSave.content };
            }
            return item;
          });
        updatedTemplateData.items = updateFileContent(
          updatedTemplateData.items
        );

          // Sync with WebContainer
        if (writeFileSync) {
          await writeFileSync(filePath, fileToSave.content);
          lastSyncedContent.current.set(fileToSave.id, fileToSave.content);
          if (instance && instance.fs) {
            await instance.fs.writeFile(filePath, fileToSave.content);
          }
        }

        await saveTemplateData(updatedTemplateData);
        setTemplateData(updatedTemplateData);
// Update open files
        const updatedOpenFiles = openFiles.map((f) =>
          f.id === targetFileId
            ? {
                ...f,
                content: fileToSave.content,
                originalContent: fileToSave.content,
                hasUnsavedChanges: false,
              }
            : f
        );
        setOpenFiles(updatedOpenFiles);

    toast.success(
          `Saved ${fileToSave.filename}.${fileToSave.fileExtension}`
        );
      } catch (error) {
         console.error("Error saving file:", error);
        toast.error(
          `Failed to save ${fileToSave.filename}.${fileToSave.fileExtension}`
        );
        throw error;
      }
    },
    [
      activeFileId,
      openFiles,
      writeFileSync,
      instance,
      saveTemplateData,
      setTemplateData,
      setOpenFiles,
    ]
  );

  const handleSaveAll = useCallback(async () => {
    const unsavedFiles = openFiles.filter((f) => f.hasUnsavedChanges);

    if (unsavedFiles.length === 0) {
      toast.info("No unsaved changes");
      return;
    }

    try {
      await Promise.all(unsavedFiles.map((f) => handleSave(f.id)));
      toast.success(`Saved ${unsavedFiles.length} file(s)`);
    } catch {
      toast.error("Failed to save some files");
    }
  }, [openFiles, handleSave]);

  // Collapse instead of unmount, so hiding the preview keeps the dev server running
  const togglePreview = useCallback(() => {
    const panel = previewPanelRef.current;
    if (!panel) return;
    if (panel.isCollapsed()) panel.expand();
    else panel.collapse();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      let action: (() => void) | undefined;
      if (e.key === "F1" || (mod && key === "p")) {
        action = () => {
          setPaletteCommandMode(e.key === "F1" || e.shiftKey);
          setIsPaletteOpen((o) => !o);
        };
      }
      else if (mod && key === "s") action = e.shiftKey ? handleSaveAll : () => handleSave().catch(() => {});
      else if (mod && key === "j") action = togglePreview;
      else if (mod && key === "i") action = () => setIsChatOpen((o) => !o);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      action();
    };
    // Capture phase: runs before Monaco and the browser (print, downloads) see the keys
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handleSave, handleSaveAll, togglePreview]);

  const commands: PaletteCommand[] = [
    { label: "File: Save", shortcut: "Ctrl+S", run: () => handleSave().catch(() => {}) },
    { label: "File: Save All", shortcut: "Ctrl+Shift+S", run: handleSaveAll },
    { label: "View: Toggle Explorer", shortcut: "Ctrl+B", run: toggleSidebar },
    { label: "View: Toggle Preview & Terminal", shortcut: "Ctrl+J", run: togglePreview },
    { label: "AI: Open Chat", shortcut: "Ctrl+I", run: () => setIsChatOpen(true) },
    { label: `AI: ${aiSuggestions.isEnabled ? "Disable" : "Enable"} Inline Suggestions`, run: aiSuggestions.toggleEnabled },
    { label: "Editor: Close All Files", run: closeAllFiles },
  ];

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-red-600 mb-2">
          Something went wrong
        </h2>
        <p className="text-gray-600 mb-4">{error}</p>
        <Button onClick={() => window.location.reload()} variant="destructive">
          Try Again
        </Button>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <div className="w-full max-w-md p-6 rounded-lg shadow-sm border">
          <h2 className="text-xl font-semibold mb-6 text-center">
            Loading Playground
          </h2>
          <div className="mb-8">
            <LoadingStep
              currentStep={1}
              step={1}
              label="Loading playground data"
            />
            <LoadingStep
              currentStep={2}
              step={2}
              label="Setting up environment"
            />
            <LoadingStep currentStep={3} step={3} label="Ready to code" />
          </div>
        </div>
      </div>
    );
  }

  // No template data
  if (!templateData) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <FolderOpen className="h-12 w-12 text-amber-500 mb-4" />
        <h2 className="text-xl font-semibold text-amber-600 mb-2">
          No template data available
        </h2>
        <Button onClick={() => window.location.reload()} variant="outline">
          Reload Template
        </Button>
      </div>
    );
  }

  const statusItem = "px-2 h-full flex items-center hover:bg-accent hover:text-accent-foreground";

  return (
    <TooltipProvider>
      <>
        <TemplateFileTree
          data={templateData!}
          onFileSelect={handleFileSelect}
          selectedFile={activeFile}
          title="Explorer"
          onAddFile={wrappedHandleAddFile}
          onAddFolder={wrappedHandleAddFolder}
          onDeleteFile={wrappedHandleDeleteFile}
          onDeleteFolder={wrappedHandleDeleteFolder}
          onRenameFile={wrappedHandleRenameFile}
          onRenameFolder={wrappedHandleRenameFolder}
        />
        <SidebarInset className="h-svh overflow-hidden">
          {/* Title bar: one slim row, everything else lives in the palette */}
          <header className="flex h-10 shrink-0 items-center gap-1 border-b bg-sidebar px-2">
            <SidebarTrigger className="size-7" />
            <span className="truncate px-1 text-xs text-muted-foreground">
              {playgroundData?.title || "Code Playground"}
            </span>

            <button
              onClick={() => {
                setPaletteCommandMode(false);
                setIsPaletteOpen(true);
              }}
              className="mx-auto flex h-6 w-full max-w-sm items-center gap-2 rounded-md border bg-background px-2 text-xs text-muted-foreground hover:border-ring/60"
            >
              <CommandIcon className="h-3 w-3" />
              Search files and commands
              <kbd className="ml-auto font-mono text-[10px]">Ctrl+P</kbd>
            </button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon" variant="ghost" className="size-7" onClick={handleSaveAll} disabled={!hasUnsavedChanges} aria-label="Save all">
                  <Save className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Save All (Ctrl+Shift+S)</TooltipContent>
            </Tooltip>

            <ToggleAI
              isEnabled={aiSuggestions.isEnabled}
              onToggle={aiSuggestions.toggleEnabled}
              suggestionLoading={aiSuggestions.isLoading}
              activeFile={activeFile}
              isChatOpen={isChatOpen}
              onChatOpenChange={setIsChatOpen}
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon" variant="ghost" className="size-7" onClick={togglePreview} aria-label="Toggle preview" aria-pressed={isPreviewVisible}>
                  <PanelRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Toggle Preview (Ctrl+J)</TooltipContent>
            </Tooltip>
          </header>

          {/* The preview panel is always mounted so npm install starts on page load, not on first file open */}
          <ResizablePanelGroup direction="horizontal" className="min-h-0 flex-1">
            <ResizablePanel id="editor" order={1} defaultSize={62} minSize={30}>
              {openFiles.length > 0 ? (
                <div className="h-full flex flex-col">
                  <Tabs value={activeFileId || ""} onValueChange={setActiveFileId}>
                    <TabsList className="h-9 w-full justify-start overflow-x-auto rounded-none border-b bg-sidebar p-0">
                      {openFiles.map((file) => (
                        <TabsTrigger
                          key={file.id}
                          value={file.id}
                          onAuxClick={(e) => e.button === 1 && closeFile(file.id)}
                          className="group h-full flex-none rounded-none border-0 border-r border-t-2 border-t-transparent px-3 text-xs text-muted-foreground data-[state=active]:border-t-ring data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-border dark:data-[state=active]:border-t-ring dark:data-[state=active]:bg-background"
                        >
                          <FileText className="size-3" />
                          {fileName(file)}
                          <span
                            role="button"
                            aria-label={`Close ${fileName(file)}`}
                            className="ml-1 flex h-4 w-4 items-center justify-center rounded-sm hover:bg-accent"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeFile(file.id);
                            }}
                          >
                            {/* Dirty dot, swapped for the close icon on hover, as in VS Code */}
                            {file.hasUnsavedChanges && <span className="h-2 w-2 rounded-full bg-foreground group-hover:hidden" />}
                            <X className={file.hasUnsavedChanges ? "hidden size-3 group-hover:block" : "size-3 opacity-0 group-hover:opacity-100 group-data-[state=active]:opacity-100"} />
                          </span>
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  <div className="min-h-0 flex-1">
                    <PlaygroundEditor
                      activeFile={activeFile}
                      content={activeFile?.content || ""}
                      onContentChange={(value) =>
                        activeFileId && updateFileContent(activeFileId, value)
                      }
                      suggestion={aiSuggestions.suggestion}
                      suggestionLoading={aiSuggestions.isLoading}
                      suggestionPosition={aiSuggestions.position}
                      onAcceptSuggestion={(editor, monaco) => aiSuggestions.acceptSuggestion(editor, monaco)}
                      onRejectSuggestion={(editor) => aiSuggestions.rejectSuggestion(editor)}
                      onTriggerSuggestion={(type, editor) => aiSuggestions.fetchSuggestion(type, editor)}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-6 text-muted-foreground">
                  <p className="text-sm">Open a file to start coding</p>
                  <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-2 text-xs">
                    {[
                      ["Show All Commands", "Ctrl+Shift+P"],
                      ["Go to File", "Ctrl+P"],
                      ["Toggle Explorer", "Ctrl+B"],
                      ["Toggle Preview", "Ctrl+J"],
                      ["AI Chat", "Ctrl+I"],
                    ].map(([label, keys]) => (
                      <React.Fragment key={label}>
                        <dt className="text-right">{label}</dt>
                        <dd><kbd className="rounded border bg-sidebar px-1.5 py-0.5 font-mono">{keys}</kbd></dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </div>
              )}
            </ResizablePanel>

            <ResizableHandle />
            <ResizablePanel
              id="preview"
              order={2}
              ref={previewPanelRef}
              defaultSize={38}
              minSize={15}
              collapsible
              collapsedSize={0}
              onCollapse={() => setIsPreviewVisible(false)}
              onExpand={() => setIsPreviewVisible(true)}
            >
              <WebContainerPreview
                templateData={templateData}
                instance={instance}
                writeFileSync={writeFileSync}
                isLoading={containerLoading}
                error={containerError}
                serverUrl={serverUrl!}
                forceResetup={false}
              />
            </ResizablePanel>
          </ResizablePanelGroup>

          {/* Status bar */}
          <footer className="flex h-6 shrink-0 items-center border-t bg-sidebar text-[11px] text-muted-foreground">
            <span className="px-2">
              {hasUnsavedChanges ? `${openFiles.filter((f) => f.hasUnsavedChanges).length} unsaved` : "All saved"}
            </span>
            <span className="px-2">
              {serverUrl ? "● Dev server running" : containerError ? "Dev server failed" : "Starting dev server…"}
            </span>
            <span className="ml-auto" />
            <button className={statusItem} onClick={aiSuggestions.toggleEnabled} title="Toggle AI inline suggestions">
              {!aiSuggestions.isEnabled
                ? "AI off"
                : aiSuggestions.isLoading
                  ? "AI thinking…"
                  : aiSuggestions.suggestion
                    ? "AI: Tab to accept"
                    : "AI ready"}
            </button>
            {activeFile && <span className="px-2">{getEditorLanguage(activeFile.fileExtension || "")}</span>}
            <button
              className={statusItem}
              onClick={() => {
                setPaletteCommandMode(true);
                setIsPaletteOpen(true);
              }}
            >
              Ctrl+Shift+P
            </button>
          </footer>
        </SidebarInset>

        <CommandPalette
          open={isPaletteOpen}
          commandMode={paletteCommandMode}
          onOpenChange={setIsPaletteOpen}
          templateData={templateData}
          commands={commands}
          onOpenFile={handleFileSelect}
        />
      </>
    </TooltipProvider>
  );
};

export default MainPlaygroundPage;
