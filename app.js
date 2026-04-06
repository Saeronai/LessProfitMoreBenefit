import { firebaseSettings } from "./firebase-config.js";

const STORAGE_KEY = "less-profit-more-benefit-ideas";
const defaultIdeas = [
  {
    id: "demo-1",
    name: "Mira",
    location: "Hamburg",
    text: "Eine offene Karte mit verpackungsfreien Laeden, Repair-Cafes und Tauschorten in der Nachbarschaft.",
    votes: 9
  },
  {
    id: "demo-2",
    name: "Jonas",
    location: "Koeln",
    text: "Eine monatliche Fahrradgruppe, die gemeinsam Besorgungen ohne Auto erledigt und neue Routen teilt.",
    votes: 6
  },
  {
    id: "demo-3",
    name: "Aylin",
    location: "Leipzig",
    text: "Ein lokaler Kalender fuer Foodsharing, Urban Gardening und gemeinsames Kompostieren im Viertel.",
    votes: 8
  }
];

const form = document.getElementById("ideaForm");
const nameInput = document.getElementById("nameInput");
const locationInput = document.getElementById("locationInput");
const ideaInput = document.getElementById("ideaInput");
const feedback = document.getElementById("formFeedback");
const ideaList = document.getElementById("ideaList");
const ideaCount = document.getElementById("ideaCount");
const platformStatus = document.getElementById("platformStatus");

let currentIdeas = [];
let activeStore = null;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sortIdeas(ideas) {
  return [...ideas].sort(function (a, b) {
    if (b.votes !== a.votes) {
      return b.votes - a.votes;
    }

    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function updateCount(ideas) {
  const label = ideas.length === 1 ? "Idee" : "Ideen";
  ideaCount.innerText = ideas.length + " " + label;
}

function renderIdeas(ideas) {
  currentIdeas = sortIdeas(ideas);
  updateCount(currentIdeas);

  if (currentIdeas.length === 0) {
    ideaList.innerHTML = '<p class="empty-state">Noch keine Ideen vorhanden.</p>';
    return;
  }

  ideaList.innerHTML = currentIdeas
    .map(function (idea, index) {
      const rankLabel = index === 0 ? "Top-Idee" : "Platz " + (index + 1);

      return `
        <article class="idea-item">
          <div class="idea-meta">
            <span class="rank">${rankLabel}</span>
            <span>${escapeHtml(idea.location)}</span>
            <span>von ${escapeHtml(idea.name)}</span>
          </div>
          <p class="idea-text">${escapeHtml(idea.text)}</p>
          <div class="vote-row">
            <strong>${idea.votes} Stimmen</strong>
            <button type="button" class="vote-button" data-id="${escapeHtml(idea.id)}">Bewerten</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function loadLocalIdeas() {
  const storedIdeas = localStorage.getItem(STORAGE_KEY);

  if (!storedIdeas) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultIdeas));
    return defaultIdeas;
  }

  try {
    return JSON.parse(storedIdeas);
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultIdeas));
    return defaultIdeas;
  }
}

function saveLocalIdeas(ideas) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
}

function setFeedback(message, isError) {
  feedback.innerText = message;
  feedback.style.color = isError ? "#8b1e1e" : "";
}

function validateIdeaInput() {
  const newIdea = {
    name: nameInput.value.trim(),
    location: locationInput.value.trim(),
    text: ideaInput.value.trim()
  };

  if (!newIdea.name || !newIdea.location || !newIdea.text) {
    throw new Error("Bitte fuelle alle Felder aus.");
  }

  return newIdea;
}

function createLocalStore() {
  return {
    mode: "demo",
    async init() {
      renderIdeas(loadLocalIdeas());
      platformStatus.innerText = "Demo-Modus aktiv. Ideen werden nur in diesem Browser gespeichert.";
    },
    async addIdea(newIdea) {
      const ideas = loadLocalIdeas();
      ideas.push({
        id: String(Date.now()),
        ...newIdea,
        votes: 0,
        createdAt: Date.now()
      });
      saveLocalIdeas(ideas);
      renderIdeas(ideas);
    },
    async voteForIdea(id) {
      const ideas = loadLocalIdeas().map(function (idea) {
        if (idea.id === id) {
          return { ...idea, votes: idea.votes + 1 };
        }

        return idea;
      });

      saveLocalIdeas(ideas);
      renderIdeas(ideas);
    }
  };
}

function hasFirebaseConfig() {
  const config = firebaseSettings.firebaseConfig;

  return (
    firebaseSettings.enabled &&
    config.apiKey &&
    !config.apiKey.includes("PASTE_YOUR") &&
    config.authDomain &&
    config.projectId &&
    config.appId
  );
}

async function createFirebaseStore() {
  const [{ initializeApp }, firestoreModule] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);

  const {
    addDoc,
    collection,
    doc,
    getFirestore,
    increment,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc
  } = firestoreModule;

  const app = initializeApp(firebaseSettings.firebaseConfig);
  const db = getFirestore(app);
  const ideasCollection = collection(db, firebaseSettings.collectionName);

  return {
    mode: "firebase",
    async init() {
      platformStatus.innerText = "Live-Modus aktiv. Ideen werden online ueber Firebase geteilt.";

      const ideasQuery = query(
        ideasCollection,
        orderBy("votes", "desc"),
        orderBy("createdAt", "desc")
      );

      onSnapshot(ideasQuery, function (snapshot) {
        const ideas = snapshot.docs.map(function (entry) {
          const data = entry.data();

          return {
            id: entry.id,
            name: data.name || "Unbekannt",
            location: data.location || "Unbekannt",
            text: data.text || "",
            votes: data.votes || 0,
            createdAt: data.createdAt?.seconds || 0
          };
        });

        renderIdeas(ideas);
      });
    },
    async addIdea(newIdea) {
      await addDoc(ideasCollection, {
        ...newIdea,
        votes: 0,
        createdAt: serverTimestamp()
      });
    },
    async voteForIdea(id) {
      const ideaRef = doc(db, firebaseSettings.collectionName, id);
      await updateDoc(ideaRef, {
        votes: increment(1)
      });
    }
  };
}

async function initStore() {
  if (!hasFirebaseConfig()) {
    activeStore = createLocalStore();
    await activeStore.init();
    return;
  }

  try {
    activeStore = await createFirebaseStore();
    await activeStore.init();
  } catch (error) {
    console.error(error);
    activeStore = createLocalStore();
    await activeStore.init();
    platformStatus.innerText = "Firebase konnte nicht geladen werden. Demo-Modus aktiv.";
  }
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  try {
    const newIdea = validateIdeaInput();
    await activeStore.addIdea(newIdea);
    form.reset();
    setFeedback("Deine Idee ist jetzt Teil der Plattform.", false);
  } catch (error) {
    setFeedback(error.message || "Die Idee konnte nicht gespeichert werden.", true);
  }
});

ideaList.addEventListener("click", async function (event) {
  const target = event.target;

  if (!target.classList.contains("vote-button")) {
    return;
  }

  try {
    await activeStore.voteForIdea(target.dataset.id);
  } catch (error) {
    setFeedback(error.message || "Die Bewertung konnte nicht gespeichert werden.", true);
  }
});

initStore();
