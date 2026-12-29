import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ChessGame } from "@/components/game";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ChessGame />
  </StrictMode>,
);
