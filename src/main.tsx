import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import App from "./App";
import { hiu } from "./inti";
hiu.src = "/logo.png";
hiu
  .decode()
  .catch(() => {})
  .finally(() => createRoot(document.getElementById("root")!).render(<App />));
