import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles.css";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { ToastProvider } from "@/lib/toast";
import { DialogProvider } from "@/lib/dialog";
import { AuthProvider } from "@/lib/auth";
import App from "@/App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <I18nProvider>
      <ThemeProvider>
        <ToastProvider>
          <DialogProvider>
            <AuthProvider>
              <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || "/"}>
                <App />
              </BrowserRouter>
            </AuthProvider>
          </DialogProvider>
        </ToastProvider>
      </ThemeProvider>
    </I18nProvider>
  </StrictMode>
);
