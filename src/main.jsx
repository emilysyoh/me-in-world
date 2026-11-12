import React from "react";
import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.css"; // 글씨체: SUIT (OFL)
import "./styles.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 휴대폰 홈 화면 앱(PWA)용 도우미 등록 (배포된 사이트에서만)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
