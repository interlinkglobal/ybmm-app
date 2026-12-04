import { Download } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type InstallPrompt = Event & { prompt: () => Promise<unknown> };

const InstallContext = createContext({ installed: false, install: async () => false });

export function InstallProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt>();
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const updateMode = () => setInstalled(standalone.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => { setPrompt(undefined); setInstalled(true); };
    updateMode();
    standalone.addEventListener("change", updateMode);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      standalone.removeEventListener("change", updateMode);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return false;
    setPrompt(undefined);
    try {
      await prompt.prompt();
      return true;
    } catch {
      return false;
    }
  }

  return <InstallContext.Provider value={{ installed, install }}>{children}</InstallContext.Provider>;
}

export function InstallApp() {
  const { installed, install } = useContext(InstallContext);
  const [showHelp, setShowHelp] = useState(false);
  if (installed) return null;

  return <div className="relative shrink-0">
    <button
      type="button"
      className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-background text-foreground"
      title="Install app"
      aria-label="Install app"
      aria-expanded={showHelp}
      onClick={async () => {
        if (showHelp) { setShowHelp(false); return; }
        if (!(await install())) setShowHelp(true);
      }}
    >
      <Download aria-hidden="true" className="h-4 w-4" />
    </button>
    {showHelp && <p role="status" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-border bg-card p-3 text-xs text-card-foreground shadow-md">
      On iPhone or iPad, open Safari’s Share menu and choose Add to Home Screen. On other devices, look for Install app or Add to Home screen in your browser menu.
    </p>}
  </div>;
}
