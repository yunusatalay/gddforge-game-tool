import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";

export function Toaster() {
  const { toasts } = useToast();
  // Index keeps <html lang> in sync with the interface language.
  const tr = document.documentElement.lang === "tr";

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription>{description}</ToastDescription>}
            </div>
            {action}
            <ToastClose aria-label={tr ? "Kapat" : "Close"} />
          </Toast>
        );
      })}
      <ToastViewport label={tr ? "Bildirimler ({hotkey})" : "Notifications ({hotkey})"} />
    </ToastProvider>
  );
}
