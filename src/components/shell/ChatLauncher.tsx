import { Suspense, lazy, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useChatYield } from "@/hooks/useChatYield";

/* ══════════════════════════════════════════════════════════════════════════
   THE CHAT LAUNCHER — the button is static, the chat is loaded on intent

   The chat chunk is 43 KB gzip (markdown renderer, FAQ matcher, Framer
   panel). It used to be requested on every first visit, on every device,
   right after `load` — bytes and parse time spent on a feature most visitors
   never open. The launcher a visitor SEES does not need any of it, so it is
   rendered here, in the entry chunk, with the same class, position, label and
   `data-chat-launcher` hook the chat's own button has (every overlay guard and
   the footer-yield rule key on that attribute).

   The chunk is fetched the moment a pointer arrives on the button or it takes
   focus, and mounted on click, opened. While it resolves, the Suspense
   fallback IS this button again (`aria-busy`), so the launcher never blinks
   and two launchers never exist at once.
   ══════════════════════════════════════════════════════════════════════════ */

const loadChat = () => import("@/components/ChatBot");
const ChatBot = lazy(() => loadChat().then((m) => ({ default: m.ChatBot })));

type StubProps = { yieldToFooter: boolean; busy?: boolean; onOpen?: () => void };

function LauncherButton({ yieldToFooter, busy, onOpen }: StubProps) {
  const prefetch = () => { void loadChat().catch(() => undefined); };
  return (
    <button
      type="button"
      data-chat-launcher
      data-yield={yieldToFooter || undefined}
      aria-busy={busy || undefined}
      onClick={onOpen}
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className="chat-launcher fixed z-50 flex h-12 w-12 items-center justify-center md:h-14 md:w-14"
      style={{
        bottom: "calc(5.75rem + var(--shell-safe-bottom))",
        right: "max(1rem, var(--shell-safe-right))",
      }}
      aria-label="Sohbet aç"
    >
      <MessageCircle className="w-6 h-6" aria-hidden="true" />
    </button>
  );
}

export function ChatLauncher() {
  const { pathname } = useLocation();
  const yieldToFooter = useChatYield(pathname);
  const [wanted, setWanted] = useState(false);

  if (!wanted) return <LauncherButton yieldToFooter={yieldToFooter} onOpen={() => setWanted(true)} />;
  return (
    <Suspense fallback={<LauncherButton yieldToFooter={yieldToFooter} busy />}>
      <ChatBot defaultOpen />
    </Suspense>
  );
}
