import { Suspense, lazy, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";

/* ══════════════════════════════════════════════════════════════════════════
   THE CHAT ENTRY — in the page, where a question is asked

   Until 2026-10-29 the chat had a floating launcher on every route. It
   covered the last letters of every lead line at 1440 and the hero part,
   the spec grid and body copy at 375; with the back-to-top square on the
   other side the site carried two widgets on every screen. The launcher is
   gone. The chat opens from the SSS hero ("Soru sor") and the contact
   studio’s direct line, as an ordinary action in the page’s own flow.

   The chat chunk (markdown renderer, FAQ matcher, Framer panel) is still
   loaded on intent: fetched when a pointer arrives on the entry or it takes
   focus, mounted on click, already open. Closing the chat unmounts it, so
   no launcher of its own is ever drawn.

   `data-chat-launcher` stays on the entry: the overlay guard asserts that
   nothing by that name is fixed-positioned any more, and the chat specs
   open it by that hook.
   ══════════════════════════════════════════════════════════════════════════ */

const loadChat = () => import("@/components/ChatBot");
const ChatBot = lazy(() => loadChat().then((m) => ({ default: m.ChatBot })));

export function ChatEntry({
  children,
  className = "shell-action shell-action--ghost",
  mark = true,
}: {
  children: ReactNode;
  /** The entry’s own classes; the default is the shell’s ghost action. */
  className?: string;
  /** The action’s arrow mark; off for entries that carry their own icon. */
  mark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const prefetch = () => { void loadChat().catch(() => undefined); };
  return (
    <>
      <button
        type="button"
        data-chat-launcher
        className={className}
        onClick={() => setOpen(true)}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {mark ? <><span>{children}</span><ArrowRight className="shell-action-mark" aria-hidden="true" /></> : children}
      </button>
      {/* Through a portal: the chat’s panel is `position: fixed`, and the
          entry sits inside a band whose arrival animation leaves a transform
          on an ancestor — rendered in place, the panel was fixed to the hero
          and clipped to a strip. On `body` it is fixed to the viewport. */}
      {open && createPortal(
        <Suspense fallback={null}>
          <ChatBot defaultOpen onClose={() => setOpen(false)} />
        </Suspense>,
        document.body,
      )}
    </>
  );
}
