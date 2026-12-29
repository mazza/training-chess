/* Classic worker. Patches streaming compile so a .wasm served as a generic
   file still loads, then starts the single-thread Stockfish build.
   Hash: wasmUrl,engineUrl — Stockfish reads only the first part.

   instantiateWasm only uses the success callback and drops the promise, so a
   failed fetch or compile never rejects the engine and never fires "error".
   Rethrow on a timer so the Worker error event lands immediately. */
self.addEventListener("unhandledrejection", function (event) {
  event.preventDefault();
  var reason = event.reason;
  var error = reason instanceof Error ? reason : new Error(reason ? String(reason) : "wasm");
  setTimeout(function () {
    throw error;
  }, 0);
});

self.WebAssembly.instantiateStreaming = function (source, imports) {
  return Promise.resolve(source)
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.arrayBuffer();
    })
    .then(function (bytes) {
      return WebAssembly.instantiate(bytes, imports);
    });
};
var engine = decodeURIComponent(self.location.hash.slice(1).split(",")[1] || "");
if (engine) importScripts(engine);
