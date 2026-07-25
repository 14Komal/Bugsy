"use client";

import Editor from "@monaco-editor/react";
import { useSyncExternalStore } from "react";
import { getCurrentTheme, THEME_CHANGE_EVENT } from "@/components/ThemeToggle";

const MONACO_LANGUAGE: Record<string, string> = {
  javascript: "javascript",
  python: "python",
};

function subscribe(callback: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, callback);
}

function getServerSnapshot(): "light" | "dark" {
  return "dark";
}

export default function CodeEditor({
  language,
  value,
  onChange,
}: {
  language: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const theme = useSyncExternalStore(subscribe, getCurrentTheme, getServerSnapshot);

  return (
    <Editor
      height="420px"
      theme={theme === "dark" ? "vs-dark" : "vs"}
      language={MONACO_LANGUAGE[language] ?? "plaintext"}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        scrollBeyondLastLine: false,
        automaticLayout: true,
      }}
    />
  );
}
