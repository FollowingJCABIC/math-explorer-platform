const statusEl = document.getElementById("engine-status");
const roomCards = [...document.querySelectorAll("[data-engine-id]")];

function setSummary(text) {
  statusEl.textContent = text;
}

async function loadEngineStatus() {
  try {
    const response = await fetch("/api/engines");
    if (!response.ok) {
      throw new Error("Failed to load engine status.");
    }
    const payload = await response.json();
    const engines = payload.engines || [];
    const byId = new Map(engines.map((engine) => [engine.id, engine]));
    const availableCount = engines.filter((x) => x.available).length;
    setSummary(
      `${availableCount}/${engines.length} configured engine(s) available now.`
    );

    for (const card of roomCards) {
      const engineId = card.dataset.engineId;
      const meta = byId.get(engineId);
      const statusNode = card.querySelector(".room-status");
      if (!meta || !statusNode) continue;
      if (meta.available) {
        card.classList.add("room-ready");
        statusNode.textContent = "Ready";
      } else {
        card.classList.add("room-offline");
        statusNode.textContent = `Offline: ${meta.unavailable_reason || "missing dependency"}`;
      }
    }
  } catch (error) {
    setSummary("Could not read /api/engines. Confirm the server is running.");
  }
}

loadEngineStatus();
