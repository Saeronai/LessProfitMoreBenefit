const ideas = [
  {
    title: "Tauschregal fuer Kleidung",
    location: "Berlin",
    votes: 18,
    description: "Nachbarn koennen gut erhaltene Kleidung teilen statt neu zu kaufen."
  },
  {
    title: "Repair-Cafe im Viertel",
    location: "Hamburg",
    votes: 25,
    description: "Defekte Geraete werden gemeinsam repariert und nicht direkt entsorgt."
  },
  {
    title: "Foodsharing-Kalender",
    location: "Leipzig",
    votes: 14,
    description: "Lokale Termine fuer Foodsharing, Ernteaktionen und gemeinsames Kochen."
  },
  {
    title: "Fahrrad-Sammelfahrten",
    location: "Berlin",
    votes: 20,
    description: "Mehrere Menschen erledigen Besorgungen zusammen und sparen Autofahrten."
  },
  {
    title: "Gemeinschaftsgarten",
    location: "Koeln",
    votes: 22,
    description: "Freie Flaechen werden gemeinsam bepflanzt und als Treffpunkt genutzt."
  }
];

const locationFilter = document.getElementById("locationFilter");
const sortFilter = document.getElementById("sortFilter");
const ideasOverview = document.getElementById("ideasOverview");

function renderLocationOptions() {
  const locations = [...new Set(ideas.map(function (idea) {
    return idea.location;
  }))].sort();

  locations.forEach(function (location) {
    const option = document.createElement("option");
    option.value = location;
    option.textContent = location;
    locationFilter.appendChild(option);
  });
}

function sortIdeas(list, sortValue) {
  const sorted = [...list];

  if (sortValue === "votes-asc") {
    sorted.sort(function (a, b) {
      return a.votes - b.votes;
    });
  } else if (sortValue === "location-asc") {
    sorted.sort(function (a, b) {
      return a.location.localeCompare(b.location);
    });
  } else {
    sorted.sort(function (a, b) {
      return b.votes - a.votes;
    });
  }

  return sorted;
}

function renderIdeas() {
  const selectedLocation = locationFilter.value;
  const selectedSort = sortFilter.value;

  const filtered = ideas.filter(function (idea) {
    return selectedLocation === "alle" || idea.location === selectedLocation;
  });

  const sorted = sortIdeas(filtered, selectedSort);

  if (sorted.length === 0) {
    ideasOverview.innerHTML = '<p class="empty-state">Zu diesem Standort gibt es gerade keine Ideen.</p>';
    return;
  }

  ideasOverview.innerHTML = sorted
    .map(function (idea, index) {
      const rank = index === 0 ? "Top-Idee" : "Idee " + (index + 1);

      return `
        <article class="idea-item">
          <div class="idea-meta">
            <span class="rank">${rank}</span>
            <span>${idea.location}</span>
            <span>${idea.votes} Stimmen</span>
          </div>
          <h2>${idea.title}</h2>
          <p class="idea-text">${idea.description}</p>
        </article>
      `;
    })
    .join("");
}

locationFilter.addEventListener("change", renderIdeas);
sortFilter.addEventListener("change", renderIdeas);

renderLocationOptions();
renderIdeas();
