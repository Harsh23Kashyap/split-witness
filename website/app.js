import { inspect, itemNumbers } from "./engine.mjs";
const $ = (id) => document.getElementById(id);
const policyNames = [
  "Singleton proxy",
  "Full-utility gap",
  "Deletion oracle",
  "Bounded repair",
];
const familyNames = {
  coverage: "Coverage",
  capped: "Capped additive",
  complements: "Complements",
  mixed: "Mixed",
};
let index,
  instance,
  allocation = 0,
  policy = 0,
  previousAllocation = null,
  notes = {},
  previousNote = null,
  requestId = 0,
  replayIndex = 0,
  timer;
try {
  const saved = JSON.parse(
    localStorage.getItem("split-witness-notes-v1") || "{}",
  );
  if (!saved || typeof saved !== "object" || Array.isArray(saved))
    throw Error("Invalid notes");
  notes = saved;
} catch {
  $("notice").textContent =
    "Saved notes could not be read. New notes can still be exported.";
}
function noteFor(id) {
  return typeof notes[id] === "string" ? notes[id] : "";
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("replay").textContent = "Replay saved repair";
}
function numbers(mask) {
  const values = itemNumbers(mask, instance.items).map((i) => i + 1);
  return values.length ? values.join(", ") : "none";
}
function options() {
  const cases = index.cases.filter(
    (c) => $("family").value === "all" || c.family === $("family").value,
  );
  $("instance").replaceChildren(
    ...cases.map(
      (c) =>
        new Option(
          `${familyNames[c.family]} · ${c.items} items · seed ${c.seed}`,
          c.id,
        ),
    ),
  );
  return loadCase(cases[0].id);
}
async function loadCase(id) {
  stop();
  const request = ++requestId;
  $("loading").hidden = false;
  if ($("retry").getAttribute("aria-disabled") !== "true") $("error").hidden = true;
  $("workspace").hidden = true;
  $("export").disabled = true;
  try {
    const metadata = index.cases.find((c) => c.id === Number(id));
    const response = await fetch(metadata.file);
    if (!response.ok) throw Error(response.status);
    const body = await response.text();
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(body),
    );
    const hash = [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (hash !== metadata.sha256) throw Error("data hash mismatch");
    const loaded = JSON.parse(body);
    if (request !== requestId) return;
    instance = loaded;
    policy = 0;
    allocation = instance.policies[0].mask;
    previousAllocation = null;
    replayIndex = 0;
    $("instance").value = id;
    render();
    $("workspace").hidden = false;
    drawChart(inspect(instance, allocation));
    $("export").disabled = false;
  } catch {
    if (request === requestId) {
      instance = null;
      $("workspace").hidden = true;
      $("export").disabled = true;
      $("error").hidden = false;
    }
  } finally {
    if (request === requestId) $("loading").hidden = true;
  }
}
function svgNode(tag, attrs, text) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
function drawChart(result) {
  const dark = document.documentElement.dataset.theme === "dark";
  const ink = dark ? "#f3ece2" : "#493f37",
    a = dark ? "#b7c9de" : "#53667d",
    b = dark ? "#d6b18b" : "#80583b";
  const svg = $("value-chart");
  svg.replaceChildren(
    svgNode(
      "title",
      { id: "chart-title" },
      "Actual values of both bundles for each agent",
    ),
    svgNode(
      "desc",
      { id: "chart-desc" },
      result.agents
        .map((r) => `Agent${r.agent + 1}: A${r.values[0]}, B${r.values[1]}`)
        .join("; "),
    ),
  );
  const width = Math.max(180, svg.getBoundingClientRect().width || 680);
  const columns = width < 560 * scale ? 2 : 4;
  const rows = 4 / columns;
  const cell = width / columns;
  const rowHeight = 190 * scale;
  svg.setAttribute("viewBox", `0 0 ${width} ${rows * rowHeight}`);
  const maximum = Math.max(1, ...result.agents.flatMap((r) => r.values));
  for (let i = 0; i < 4; i++) {
    const center = ((i % columns) + 0.5) * cell;
    const top = Math.floor(i / columns) * rowHeight;
    const baseline = top + 140 * scale;
    svg.append(
      svgNode(
        "text",
        {
          x: center,
          y: top + 174 * scale,
          "text-anchor": "middle",
          fill: ink,
          "font-size": 14 * scale,
        },
        `Agent ${i + 1}`,
      ),
    );
    for (let side = 0; side < 2; side++) {
      const value = result.agents[i].values[side];
      const height = (value / maximum) * 95 * scale;
      const x = center + (side ? 1 : -1) * cell * 0.22;
      svg.append(
        svgNode("rect", {
          x: x - cell * 0.14,
          y: baseline - height,
          width: cell * 0.28,
          height,
          rx: 3,
          fill: side ? b : a,
          "data-agent": i,
          "data-side": side,
          "data-value": value,
        }),
      );
      svg.append(
        svgNode(
          "text",
          {
            x,
            y: baseline - height - 12 * scale,
            "text-anchor": "middle",
            fill: ink,
            "font-size": 14 * scale,
          },
          `${side ? "B" : "A"} ${value}`,
        ),
      );
    }
  }
}
function render() {
  const result = inspect(instance, allocation),
    selectedAgent = Number($("agent").value);
  const witness = result.agents[selectedAgent];
  $("case-title").textContent =
    `${familyNames[instance.family]} · ${instance.items} items · seed ${instance.seed}`;
  $("mode").textContent =
    policy === null
      ? "Manual allocation — exact finite certificate"
      : policy === "replay"
        ? `Saved repair replay · step ${replayIndex} of ${instance.steps.length - 1}`
        : `Saved policy: ${policyNames[policy]}`;
  document
    .querySelectorAll("[data-policy]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.policy) === policy),
    );
  for (let side = 0; side < 2; side++) {
    const container = $(side ? "bundle-b" : "bundle-a");
    container.replaceChildren();
    for (const item of itemNumbers(result.bundles[side], instance.items)) {
      const button = document.createElement("button");
      button.className =
        "good" +
        (witness.witnesses[side].removed & (1 << item) ? " witness" : "");
      button.dataset.item = item;
      button.textContent = `Item ${item + 1}`;
      if (witness.witnesses[side].removed & (1 << item)) {
        const label = document.createElement("span");
        label.textContent = "witness";
        button.append(" ", label);
      }
      button.setAttribute("aria-description", `Move to bundle ${side ? "A" : "B"}`);
      button.addEventListener("click", () => {
        stop();
        previousAllocation = allocation;
        allocation ^= 1 << item;
        policy = null;
        render();
        document.querySelector(`[data-item="${item}"]`).focus();
      });
      container.append(button);
    }
    if (!container.children.length) {
      const empty = document.createElement("p");
      empty.className = "fine";
      empty.textContent = "Empty bundle. Move an item from the other tray.";
      container.append(empty);
    }
  }
  $("undo-move").disabled = previousAllocation === null;
  $("c").textContent = result.c;
  $("agent-witness").replaceChildren(
    ...witness.witnesses.map((w, side) => {
      const p = document.createElement("p");
      p.textContent = w.count
        ? `Agent ${selectedAgent + 1}: remove ${w.count} item${w.count === 1 ? "" : "s"} (${numbers(w.removed)}) hypothetically from ${side ? "B" : "A"}: residual value ${w.residualValue} ≤ other-bundle value ${w.threshold}.`
        : `Agent ${selectedAgent + 1}: ${side ? "B" : "A"} already has value ${w.residualValue} ≤ ${w.threshold}; no hypothetical removal needed.`;
      return p;
    }),
  );
  $("agents").replaceChildren(
    ...result.agents.map((r) => {
      const tr = document.createElement("tr");
      [r.agent + 1, ...r.values, r.c].forEach((v, i) => {
        const cell = document.createElement(i ? "td" : "th");
        if (!i) cell.scope = "row";
        cell.textContent = i ? String(v) : `Agent ${v}`;
        tr.append(cell);
      });
      return tr;
    }),
  );
  const descriptions = {
    coverage:
      "Each item supplies capabilities. An agent counts each distinct covered capability once; two redundant items need not add twice the value.",
    capped:
      "Item weights add until the agent’s cap is reached. Beyond that cap, further items do not increase this utility.",
    complements:
      "Only completed pairs contribute. An item by itself can have zero value while completing a pair adds value.",
    mixed:
      "Distinct capability coverage plus twice the weighted contribution of completed pairs.",
  };
  $("family-description").textContent = descriptions[instance.family];
  const agent = instance.agents[selectedAgent];
  $("requirements").textContent =
    instance.family === "capped"
      ? `Agent ${selectedAgent + 1} cap: ${agent.cap}. Item weights: ${agent.weights.join(", ")}.`
      : instance.family === "coverage"
        ? `Agent ${selectedAgent + 1} item capability counts: ${agent.coverage.map((mask) => itemNumbers(mask, 8).length).join(", ")}. Overlap is counted once.`
        : `Agent ${selectedAgent + 1} pair requirements: ${agent.pairs.map((p) => `items ${numbers(p.mask)} (weight ${p.weight})`).join("; ")}.`;
  $("note-text").textContent =
    noteFor(instance.id) || "No note for this instance.";
  $("step").disabled = instance.steps.length < 2;
  $("replay").disabled = instance.steps.length < 2;
  drawChart(result);
}
function replayStep() {
  if (replayIndex >= instance.steps.length - 1) {
    stop();
    return;
  }
  replayIndex++;
  allocation = instance.steps[replayIndex].mask;
  policy = "replay";
  previousAllocation = null;
  render();
  $("replay-status").textContent =
    `Saved step ${replayIndex}: c=${inspect(instance, allocation).c}. Moves and swaps follow the frozen repair objective.`;
  if (replayIndex === instance.steps.length - 1) stop();
}
$("family").addEventListener("change", options);
$("instance").addEventListener("change", () =>
  loadCase(Number($("instance").value)),
);
$("retry").onclick = async () => {
  const retry = $("retry");
  if (retry.getAttribute("aria-disabled") === "true") return;
  retry.setAttribute("aria-disabled", "true");
  try {
    if (index) await loadCase(Number($("instance").value));
    else await load();
    if (instance) {
      if (document.activeElement === retry) ($("instance"))?.focus({ preventScroll: true });
      $("error").hidden = true;
    }
  } finally {
    retry.removeAttribute("aria-disabled");
  }
};
document.querySelectorAll("[data-policy]").forEach((b) =>
  b.addEventListener("click", () => {
    stop();
    policy = Number(b.dataset.policy);
    allocation = instance.policies[policy].mask;
    previousAllocation = null;
    replayIndex = 0;
    $("replay-status").textContent = "";
    render();
  }),
);
$("agent").addEventListener("change", render);
$("undo-move").addEventListener("click", () => {
  stop();
  if (previousAllocation === null) return;
  allocation = previousAllocation;
  previousAllocation = null;
  policy = null;
  render();
});
$("step").addEventListener("click", () => {
  stop();
  if (policy !== "replay" || replayIndex >= instance.steps.length - 1) {
    replayIndex = 0;
    allocation = instance.steps[0].mask;
    policy = "replay";
    render();
  }
  replayStep();
});
$("replay").addEventListener("click", () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("replay-status").textContent =
      "Reduced motion is enabled. Use Next repair step.";
    return;
  }
  replayIndex = 0;
  allocation = instance.steps[0].mask;
  policy = "replay";
  previousAllocation = null;
  render();
  $("replay").textContent = "Pause replay";
  timer = setInterval(replayStep, 1200);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting) stop();
}).observe($("workspace"));
$("edit").addEventListener("click", () => {
  stop();
  $("note").value = noteFor(instance.id);
  $("ui-editor-modal").showModal();
});
$("ui-editor-modal").addEventListener("close", () => {
  if ($("ui-editor-modal").returnValue !== "save") return;
  previousNote = { id: instance.id, value: notes[instance.id] };
  notes[instance.id] = $("note").value;
  persist();
  $("undo-note").disabled = false;
  $("note-text").textContent =
    noteFor(instance.id) || "No note for this instance.";
});
function persist() {
  try {
    localStorage.setItem("split-witness-notes-v1", JSON.stringify(notes));
    $("notice").textContent = "Note saved in this browser.";
    return true;
  } catch {
    $("notice").textContent =
      "Browser storage is unavailable. Export to keep your note.";
    return false;
  }
}
$("undo-note").addEventListener("click", () => {
  if (!previousNote) return;
  if (previousNote.value === undefined) delete notes[previousNote.id];
  else notes[previousNote.id] = previousNote.value;
  previousNote = null;
  const saved = persist();
  $("undo-note").disabled = true;
  render();
  if (saved) $("notice").textContent = "Last note save undone.";
});
$("export").addEventListener("click", () => {
  const packet = {
    title: "Split Witness allocation review",
    protocol_commit: "8c7bdb3",
    case_key: instance.key,
    case_sha256: index.cases.find((c) => c.id === instance.id).sha256,
    items: instance.items,
    mode:
      policy === null
        ? "manual"
        : policy === "replay"
          ? "saved repair replay"
          : policyNames[policy],
    certificate: inspect(instance, allocation),
    preferences: instance.agents,
    registered_policies: instance.policies,
    note: noteFor(instance.id),
    limits:
      "Authored finite preferences. Hypothetical removals are agent-specific, not physical disposal/transfer. No scalable theorem algorithm or welfare guarantee.",
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(packet, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `split-witness-${instance.key}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("notice").textContent =
    "Allocation, preference tables and exact witnesses exported.";
});
$("theme").addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme").textContent = dark ? "Light" : "Dark";
  $("theme").setAttribute("aria-pressed", dark);
  if (instance) render();
});
let scale = 1;
let resizeFrame;
addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    if (instance) drawChart(inspect(instance, allocation));
  });
});
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    if (event.matches) stop();
  },
);
$("font").addEventListener("click", () => {
  scale = scale === 1 ? 1.15 : scale === 1.15 ? 1.3 : 1;
  document.documentElement.style.setProperty("--font-scale", scale);
  $("font").textContent = scale === 1 ? "A+" : `${Math.round(scale * 100)}%`;
  $("font").setAttribute(
    "aria-label",
    $("font").textContent + (scale === 1.3 ? " Reset text size" : " Increase text size"),
  );
  if (instance) drawChart(inspect(instance, allocation));
});
async function load() {
  if ($("retry").getAttribute("aria-disabled") !== "true") $("error").hidden = true;
  $("loading").hidden = false;
  try {
    const response = await fetch("index.json");
    if (!response.ok) throw Error(response.status);
    index = await response.json();
    if (index.cases.length !== 96) throw Error("incomplete index");
    $("instance").disabled = false;
    await options();
  } catch {
    $("error").hidden = false;
    $("loading").hidden = true;
  }
}
load();
