const STORIES = {
  bagru: {
    place: "Bagru, Rajasthan",
    language: "Marwari, Hindi",
    title: "The block remembers the hand",
    body: [
      "Before cloth touches dye, the wood is rubbed with castor oil and left overnight. The grain of a block gives away the village it came from, the way a handwriting gives away a hand. In Bagru, the teak is carved so the negative space carries the flower, not the outline of it.",
      "A printing courtyard has its own weather. The air smells of iron water and gum, and the cloth is washed again in the well before it is dried flat on the wall. One misaligned press cannot be painted over; it travels down the length of the fabric as a quiet correction everyone learns to read.",
      "What survives here is not a motif but a sequence of decisions made by hand: how much pressure, which dye first, when to stop. The block outlives the person who pressed it, and keeps their measure in the wood."
    ]
  },
  assam: {
    place: "Dhemaji, Assam",
    language: "Assamese",
    title: "The ledger at the river bend",
    body: [
      "Each crossing is a short line in pencil: two passengers, one sack of rice, a calf carried in the middle of the boat. The notebook is ruled cheaply and kept in a tin box when the wind turns. It is not a record kept for anyone else.",
      "The monsoon edits the entries. When the water rises over the landing, the numbers stop for weeks and the river sets the calendar instead. A bridge further downstream changes where people go, but not the habit of writing the crossing down.",
      "Read sideways, the little book is a map of small dependencies: who needed a lift to the clinic, which family sent grain ahead, how long the ferry waited for a late bus. Ordinary logistics, written with the care usually reserved for important things."
    ]
  },
  satara: {
    place: "Satara, Maharashtra",
    language: "Marathi",
    title: "Chillies on the terrace",
    body: [
      "By October the terrace becomes a second kitchen. Red chillies are strung on jute, millet is spread thin enough for the wind to pass through, and the old tin trunk comes out to hold the winter grain. The roof is measured not in square feet but in what it can dry before the rain arrives.",
      "The work has a pace you can hear: the soft slap of a palm smoothing grain, the clink of a steel bowl set down to cool, the scrape of a bamboo rake against coir. Nobody calls it preservation. It is simply what a household does so that January has food.",
      "In a season of loud harvest photographs, this is the quieter truth of the Deccan, a slow arithmetic of sun, space and patience carried out above the street."
    ]
  },
  kutch: {
    place: "Kutch, Gujarat",
    language: "Kutchi, Gujarati",
    title: "The bell in the lane",
    body: [
      "Bell metal refuses to be hurried. The alloy is poured into clay moulds wrapped in cloth and cow dung, then left to cool until the mould can be broken away without shocking the casting. The sound is tested by tapping the rim with a fingernail.",
      "A good vessel hums long after the hand has left it; a bad one dies in the palm. That single test settles a question no measurement on paper can. The workshop keeps its judgement in the ear rather than in a chart.",
      "From the lane, the notes overlap (a water vessel, a temple bell, a cow’s brass tag) until the whole street seems tuned to one another. The craft is loud, but the people making it are rarely asked to speak."
    ]
  },
  kannur: {
    place: "Kannur, Kerala",
    language: "Malayalam, Tamil",
    title: "Two scripts on one wall",
    body: [
      "At the bus stand, a Tamil notice has been painted over a Malayalam one, and both show through in the rain. Nobody calls it a border. Trade crossed this road long before the languages did, carrying pepper, cloth and news in both directions.",
      "The same overlap happens in the tea shop: an order called in one script, answered in another, with the bill settled without a translator. What looks like confusion from a distance is a practiced fluency up close.",
      "Language here is not an exhibit to be catalogued. It is a working arrangement, repainted every few monsoons, still legible to whoever arrives next."
    ]
  },
  leh: {
    place: "Leh, Ladakh",
    language: "Ladakhi",
    title: "Looms in the cold",
    body: [
      "In November the weaving moves indoors, close to the stove, where the wool keeps its warmth and the fingers keep their grip. A single shawl takes weeks. The pattern is counted aloud rather than written down, and the count belongs to whoever remembers it.",
      "The loom is tied to the room, not to a studio: a doorway for light, a kettle nearby, a pile of undyed fleece waiting its turn. Work fits around winter, not the other way around.",
      "When the count is lost, the cloth is unpicked back to the last straight line and begun again. There is no shame in the undoing; it is part of making something intended to last a lifetime."
    ]
  }
};

const reader = document.getElementById("reader");
const readerPlace = document.getElementById("reader-place");
const readerTitle = document.getElementById("reader-title");
const readerText = document.getElementById("reader-text");
const readerLanguage = document.getElementById("reader-language");
const readerClose = document.getElementById("reader-close");

function openStory(id) {
  const story = STORIES[id];
  if (!story) return;
  readerPlace.textContent = story.place;
  readerTitle.textContent = story.title;
  readerLanguage.textContent = story.language;
  readerText.replaceChildren();
  for (const paragraph of story.body) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    readerText.append(p);
  }
  if (typeof reader.showModal === "function") reader.showModal();
  else reader.setAttribute("open", "");
  readerClose.focus();
}

function closeStory() {
  if (typeof reader.close === "function") reader.close();
  else reader.removeAttribute("open");
}

for (const trigger of document.querySelectorAll("[data-story]")) {
  trigger.addEventListener("click", () => openStory(trigger.dataset.story));
}
readerClose.addEventListener("click", closeStory);
reader.addEventListener("click", (event) => {
  if (event.target === reader) closeStory();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && reader.open) closeStory();
});

// Category filter for the story rail
const chips = document.querySelectorAll(".chip");
const cards = document.querySelectorAll(".card");
const rail = document.getElementById("rail");
const emptyState = document.getElementById("empty-state");

for (const chip of chips) {
  chip.addEventListener("click", () => {
    const cat = chip.dataset.cat;
    for (const c of chips) {
      const active = c === chip;
      c.classList.toggle("is-active", active);
      c.setAttribute("aria-pressed", String(active));
    }
    let visible = 0;
    for (const card of cards) {
      const show = cat === "all" || card.dataset.cat === cat;
      card.hidden = !show;
      if (show) visible += 1;
    }
    emptyState.hidden = visible > 0;
    rail.scrollTo({ left: 0, behavior: "smooth" });
  });
}

// Rail arrows
const prev = document.getElementById("rail-prev");
const next = document.getElementById("rail-next");
const step = () => Math.min(rail.clientWidth * 0.8, 520);
prev.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
next.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));

// Contribute form: prepares a note locally, nothing is sent
const form = document.getElementById("note-form");
const formError = document.getElementById("form-error");
const prepared = document.getElementById("prepared");
const preparedText = document.getElementById("prepared-text");
const copyBtn = document.getElementById("copy-btn");
const copyStatus = document.getElementById("copy-status");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const place = String(data.get("place") || "").trim();
  const language = String(data.get("language") || "").trim();
  const story = String(data.get("story") || "").trim();

  if (!name || !place || !language || !story) {
    formError.hidden = false;
    prepared.hidden = true;
    return;
  }
  formError.hidden = true;
  preparedText.value = [
    "Unheard India: field note",
    `Name: ${name}`,
    `Place: ${place}`,
    `Language: ${language}`,
    "",
    story
  ].join("\n");
  prepared.hidden = false;
  copyStatus.textContent = "";
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(preparedText.value);
    copyStatus.textContent = "Copied to clipboard.";
  } catch {
    preparedText.select();
    copyStatus.textContent = "Select the text above and copy it.";
  }
});

// Kolam maker: click dots on a 7 by 7 grid to trace a line
(function kolamMaker() {
  const svg = document.getElementById("kolam-svg");
  const line = document.getElementById("kolam-line");
  const status = document.getElementById("kolam-status");
  if (!svg || !line) return;

  const N = 7;
  const START = 60;
  const STEP = 80;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const points = [];
  const path = [];

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const index = r * N + c;
      const x = START + c * STEP;
      const y = START + r * STEP;
      points[index] = { x, y };
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", 9);
      dot.setAttribute("class", "kolam-dot");
      dot.setAttribute("data-index", index);
      dot.setAttribute("tabindex", "0");
      dot.setAttribute("role", "button");
      dot.setAttribute("aria-label", `Dot ${r + 1}, ${c + 1}`);
      svg.insertBefore(dot, line);
    }
  }

  function render() {
    line.setAttribute("points", path.map((i) => `${points[i].x},${points[i].y}`).join(" "));
    for (const dot of svg.querySelectorAll(".kolam-dot")) {
      dot.classList.toggle("is-used", path.includes(Number(dot.dataset.index)));
    }
    status.textContent = path.length === 0
      ? "Start anywhere."
      : `${path.length} ${path.length === 1 ? "dot" : "dots"} joined.`;
  }

  function addDot(index) {
    if (path[path.length - 1] === index) return;
    path.push(index);
    render();
  }

  svg.addEventListener("click", (event) => {
    const dot = event.target.closest(".kolam-dot");
    if (dot) addDot(Number(dot.dataset.index));
  });
  svg.addEventListener("keydown", (event) => {
    const dot = event.target.closest && event.target.closest(".kolam-dot");
    if (dot && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      addDot(Number(dot.dataset.index));
    }
  });

  document.getElementById("kolam-undo").addEventListener("click", () => {
    path.pop();
    render();
  });
  document.getElementById("kolam-clear").addEventListener("click", () => {
    path.length = 0;
    render();
  });
  document.getElementById("kolam-save").addEventListener("click", () => {
    if (path.length < 2) {
      status.textContent = "Join at least two dots before saving.";
      return;
    }
    const pts = path.map((i) => `${points[i].x},${points[i].y}`).join(" ");
    const out = `<svg xmlns="${SVG_NS}" viewBox="0 0 600 600" width="600" height="600"><rect width="600" height="600" fill="#FFFBF2"/><polyline points="${pts}" fill="none" stroke="#3A2FD6" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const url = URL.createObjectURL(new Blob([out], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "unheard-kolam.svg";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = "Saved as unheard-kolam.svg.";
  });

  render();
})();
