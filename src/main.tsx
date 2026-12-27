import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./styles/main.css";
createRoot(document.getElementById("root")!).render(<App />);
\nif ("serviceWorker" in navigator && import.meta.env.PROD) {\n  window.addEventListener("load", () => { void navigator.serviceWorker.register("/sw.js").catch(() => undefined); });\n}\n