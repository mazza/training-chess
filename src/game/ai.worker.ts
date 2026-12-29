import { Chess } from "chess.js";
import { chooseMove, type AiMove } from "./search";

type Request = { id: number; sans: string[]; level: number };
type Response = { id: number; move?: AiMove; error?: string };

addEventListener("message", (event: MessageEvent<Request>) => {
  const { id, sans, level } = event.data;
  try {
    const chess = new Chess();
    for (const san of sans) chess.move(san);
    const move = chooseMove(chess, level);
    const response: Response = { id, move };
    postMessage(response);
  } catch (error) {
    const response: Response = {
      id,
      error: error instanceof Error ? error.message : "falha no motor",
    };
    postMessage(response);
  }
});
