"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  TemplateFile,
  TemplateFolder,
  TemplateItem,
} from "../lib/path-to-json";

export type PaletteCommand = {
  label: string;
  shortcut?: string;
  run: () => void;
};

export const fileName = (f: TemplateFile) =>
  f.fileExtension ? `${f.filename}.${f.fileExtension}` : f.filename;

export const listFiles = (
  items: TemplateItem[],
  dir = "",
): { path: string; file: TemplateFile }[] =>
  items.flatMap((item) =>
    "folderName" in item
      ? listFiles(item.items, `${dir}${item.folderName}/`)
      : [{ path: dir + fileName(item), file: item }],
  );

// VS Code model: Ctrl+P searches files, a leading ">" (Ctrl+Shift+P) searches commands; cmdk does the fuzzy ranking
export function CommandPalette({
  open,
  commandMode,
  onOpenChange,
  templateData,
  commands,
  onOpenFile,
}: {
  open: boolean;
  commandMode: boolean;
  onOpenChange: (open: boolean) => void;
  templateData: TemplateFolder;
  commands: PaletteCommand[];
  onOpenFile: (file: TemplateFile) => void;
}) {
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (open) setSearch(commandMode ? "> " : "");
  }, [open, commandMode]);
  const showCommands = search.startsWith(">");

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      showCloseButton={false}
      className="top-[12%] translate-y-0 sm:max-w-xl"
    >
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder="Search files by name (type > for commands)"
      />
      <CommandList>
        <CommandEmpty>No matches.</CommandEmpty>
        {showCommands ? (
          <CommandGroup heading="Commands">
            {commands.map((c) => (
              <CommandItem
                key={c.label}
                value={`> ${c.label}`}
                onSelect={() => run(c.run)}
              >
                {c.label}
                {c.shortcut && <CommandShortcut>{c.shortcut}</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : (
          <CommandGroup heading="Files">
            {/* shortcut: renders every file (import caps repos at 300), virtualize if that cap grows */}
            {listFiles(templateData.items).map(({ path, file }) => (
              <CommandItem
                key={path}
                value={path}
                onSelect={() => run(() => onOpenFile(file))}
              >
                <FileText />
                <span>{fileName(file)}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">
                  {path}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
