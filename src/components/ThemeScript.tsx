const THEME_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("bugsy-theme");
    var isDark = stored ? stored === "dark" : true;
    document.documentElement.classList.toggle("dark", isDark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "#0a0a0a" : "#ffffff");
  } catch (e) {}
})();
`;

// Runs before hydration so the correct theme class is on <html> for the
// very first paint -- avoids both a flash of the wrong theme and a
// server/client hydration mismatch (nothing in the React tree branches on
// theme state; only this class + CSS `dark:` variants do).
export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
