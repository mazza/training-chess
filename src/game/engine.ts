import type { AiMove } from "./search";

type Response = { id: number; move?: AiMove; error?: string };

export type Engine = {
  think(sans: string[], level: number): Promise<AiMove>;
  dispose(): void;
  readonly alive: boolean;
};

export function createEngine(): Engine {
  const worker = new Worker(new URL("./ai.worker.ts", import.meta.url), { type: "module" });
  let nextId = 0;
  let alive = true;
  const pending = new Map<number, { reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();

  function failAll(error: Error) {
    for (const job of pending.values()) {
      clearTimeout(job.timer);
      job.reject(error);
    }
    pending.clear();
  }

  function kill(error: Error) {
    if (!alive) return;
    alive = false;
    failAll(error);
    worker.terminate();
  }

  worker.addEventListener("error", () => kill(new Error("falha no worker")));
  worker.addEventListener("messageerror", () => kill(new Error("mensagem inválida do worker")));

  const engine: Engine = {
    get alive() {
      return alive;
    },
    think(sans, level) {
      if (!alive) return Promise.reject(new Error("worker encerrado"));
      const id = ++nextId;
      return new Promise<AiMove>((resolve, reject) => {
        const timer = setTimeout(() => {
          kill(new Error("tempo esgotado"));
        }, 8000);

        pending.set(id, { reject, timer });

        function onMessage(event: MessageEvent<Response>) {
          if (event.data.id !== id) return;
          clearTimeout(timer);
          pending.delete(id);
          worker.removeEventListener("message", onMessage);
          if (event.data.move) resolve(event.data.move);
          else reject(new Error(event.data.error ?? "sem lance"));
        }

        worker.addEventListener("message", onMessage);
        worker.postMessage({ id, sans, level });
      });
    },
    dispose() {
      kill(new Error("encerrado"));
    },
  };

  return engine;
}
