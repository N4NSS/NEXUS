
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// =====================================
// FIREBASE CONFIGURATION
// =====================================

 const firebaseConfig = {
  apiKey: "AIzaSyAnjnLl-cDXk3RzoocXVmAdQfrxX4VYAeI",
  authDomain: "nexus-50018.firebaseapp.com",
  projectId: "nexus-50018",
  storageBucket: "nexus-50018.firebasestorage.app",
  messagingSenderId: "188658543003",
  appId: "1:188658543003:web:c02a15f8e38a132838193e",
  measurementId: "G-BDFE4EFHFH"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence)
  .catch(error => console.error(error));

// =====================================
// HELPERS
// =====================================

const $ = id => document.getElementById(id);

let allStories = [];
let currentUser = null;

function showMessage(id, text) {
  const element = $(id);
  if (element) element.textContent = text;
}

function errorText(error) {
  const errors = {
    "auth/email-already-in-use": "Email sudah digunakan.",
    "auth/invalid-email": "Format email tidak valid.",
    "auth/weak-password": "Password minimal 6 karakter.",
    "auth/invalid-credential": "Email atau password salah.",
    "auth/network-request-failed": "Periksa koneksi internet.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi nanti.",
    "permission-denied": "Akses ditolak. Periksa Security Rules Firestore."
  };

  return errors[error.code] || error.message;
}

// =====================================
// LOGIN / REGISTER TABS
// =====================================

function switchTab(tab) {
  $("loginForm").classList.toggle("hidden", tab !== "login");
  $("registerForm").classList.toggle("hidden", tab !== "register");

  $("loginTab").classList.toggle("active", tab === "login");
  $("registerTab").classList.toggle("active", tab === "register");
}

$("loginTab").addEventListener("click", () => switchTab("login"));
$("registerTab").addEventListener("click", () => switchTab("register"));

// =====================================
// REGISTER
// =====================================

$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const username = $("regUser").value.trim();
  const email = $("regEmail").value.trim();
  const password = $("regPass").value;
  const confirm = $("regConfirm").value;
  const button = $("registerForm").querySelector("button[type=submit]");

  if (username.length < 3) {
    showMessage("regMsg", "Username minimal 3 karakter.");
    return;
  }

  if (password !== confirm) {
    showMessage("regMsg", "Password tidak sama.");
    return;
  }

  button.disabled = true;

  try {
    showMessage("regMsg", "Membuat akun...");

    const result = await createUserWithEmailAndPassword(
      auth, email, password
    );

    await updateProfile(result.user, {
      displayName: username
    });

    await result.user.reload();

    showMessage("regMsg", "Akun berhasil dibuat!");

  } catch (error) {
    showMessage("regMsg", errorText(error));
    console.error(error);

  } finally {
    button.disabled = false;
  }
});

// =====================================
// LOGIN
// =====================================

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("loginForm").querySelector("button[type=submit]");
  button.disabled = true;

  try {
    showMessage("loginMsg", "Memproses login...");

    await signInWithEmailAndPassword(
      auth,
      $("loginEmail").value.trim(),
      $("loginPass").value
    );

    showMessage("loginMsg", "");

  } catch (error) {
    showMessage("loginMsg", errorText(error));
    console.error(error);

  } finally {
    button.disabled = false;
  }
});

// =====================================
// LOGOUT
// =====================================

$("logout").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    alert(errorText(error));
  }
});

// =====================================
// NAVIGATION
// =====================================

function openPage(name) {
  const pages = ["home", "explore", "create", "about"];

  pages.forEach(page => {
    const element = $(page + "Page");
    if (element) {
      element.classList.toggle("hidden", page !== name);
    }
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === name
    );
  });

  if (name === "explore") renderExplore();
}

document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.go);
  });
});

// =====================================
// STORY CARD
// =====================================

function makeStoryCard(story) {
  const card = document.createElement("article");
  card.className = "story-card";

  const title = document.createElement("h3");
  title.textContent = story.title || "Tanpa judul";

  const meta = document.createElement("div");
  meta.className = "story-meta";

  const author = story.anonymous
    ? "Anonim"
    : (story.authorName || "Anggota NEXUS");

  const visibility = story.visibility === "members"
    ? "Anggota"
    : "Publik";

  meta.textContent =
    author + " • " +
    (story.category || "Lainnya") + " • " +
    visibility;

  const excerpt = document.createElement("p");
  excerpt.className = "story-excerpt";

  const content = story.content || "";
  excerpt.textContent = content.length > 160
    ? content.slice(0, 160) + "..."
    : content;

  card.append(title, meta, excerpt);

  const readButton = document.createElement("button");
  readButton.className = "read-button";
  readButton.type = "button";
  readButton.textContent = "READ STORY";

  const fullText = document.createElement("p");
  fullText.className = "story-full hidden";
  fullText.textContent = content;

  readButton.addEventListener("click", () => {
    const opening = fullText.classList.contains("hidden");

    fullText.classList.toggle("hidden", !opening);
    readButton.textContent = opening ? "CLOSE STORY" : "READ STORY";
  });

  card.append(readButton, fullText);

  return card;
}

// =====================================
// DISPLAY STORY LIST
// =====================================

function displayStories(containerId, stories, emptyText) {
  const container = $(containerId);
  if (!container) return;

  container.replaceChildren();

  if (stories.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }

  stories.forEach(story => {
    container.appendChild(makeStoryCard(story));
  });
}

// =====================================
// LOAD STORIES
// =====================================

async function loadStories() {
  const feed = $("exploreFeed");
  if (feed) feed.textContent = "Memuat cerita...";

  try {
    let storiesQuery;

    if (currentUser) {
      // Anggota login dapat membaca cerita publik dan anggota.
      storiesQuery = query(
        collection(db, "posts"),
        orderBy("createdAt", "desc")
      );
    } else {
      // Pengunjung hanya mengambil cerita publik.
      storiesQuery = query(
        collection(db, "posts"),
        where("visibility", "==", "public"),
        orderBy("createdAt", "desc")
      );
    }

    const snapshot = await getDocs(storiesQuery);

    allStories = snapshot.docs.map(document => ({
      id: document.id,
      ...document.data()
    }));

    renderExplore();
    renderPublicStories();
    renderHomeStories();

  } catch (error) {
    console.error(error);

    const errorMessage = errorText(error);

    ["exploreFeed", "publicFeed", "homeFeed"].forEach(id => {
      if ($(id)) {
        $(id).textContent = "Gagal memuat cerita: " + errorMessage;
      }
    });
  }
}

// =====================================
// EXPLORE FILTER
// =====================================

function renderExplore() {
  if (!$("exploreFeed")) return;

  const search = $("searchInput").value.trim().toLowerCase();
  const category = $("categoryFilter").value;
  const visibility = $("visibilityFilter").value;

  const filtered = allStories.filter(story => {
    const title = (story.title || "").toLowerCase();
    const content = (story.content || "").toLowerCase();

    const matchesSearch =
      title.includes(search) || content.includes(search);

    const matchesCategory =
      category === "all" || story.category === category;

    const matchesVisibility =
      visibility === "all" || story.visibility === visibility;

    return matchesSearch && matchesCategory && matchesVisibility;
  });

  $("exploreCount").textContent =
    filtered.length + " cerita ditemukan";

  displayStories(
    "exploreFeed",
    filtered,
    "Tidak ada cerita yang cocok dengan pencarian."
  );
}

$("searchInput").addEventListener("input", renderExplore);
$("categoryFilter").addEventListener("change", renderExplore);
$("visibilityFilter").addEventListener("change", renderExplore);

// =====================================
// PUBLIC STORIES
// =====================================

function renderPublicStories() {
  if (!$("publicFeed")) return;

  const search = $("publicSearch").value.trim().toLowerCase();

  const publicStories = allStories.filter(story => {
    const title = (story.title || "").toLowerCase();
    const content = (story.content || "").toLowerCase();

    return story.visibility === "public" &&
      (title.includes(search) || content.includes(search));
  });

  displayStories(
    "publicFeed",
    publicStories,
    "Belum ada cerita publik."
  );
}

$("publicSearch").addEventListener("input", renderPublicStories);

// =====================================
// HOME STORIES
// =====================================

function renderHomeStories() {
  if (!$("homeFeed")) return;

  displayStories(
    "homeFeed",
    allStories.slice(0, 4),
    "Belum ada cerita. Jadilah yang pertama!"
  );
}

// =====================================
// PUBLISH STORY
// =====================================

$("storyForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    showMessage("storyMessage", "Silakan login terlebih dahulu.");
    return;
  }

  const title = $("storyTitle").value.trim();
  const content = $("storyContent").value.trim();
  const category = $("storyCategory").value;
  const visibility = $("storyVisibility").value;
  const anonymous = $("storyAnonymous").checked;

  if (title.length < 3 || content.length < 10) {
    showMessage("storyMessage", "Judul minimal 3 karakter dan cerita minimal 10 karakter.");
    return;
  }

  const button = $("publishButton");
  button.disabled = true;

  try {
    showMessage("storyMessage", "Menerbitkan cerita...");

    await addDoc(collection(db, "posts"), {
      title,
      content,
      category,
      visibility,
      anonymous,
      authorUid: currentUser.uid,
      authorName: anonymous
        ? "Anonim"
        : (currentUser.displayName || "Anggota NEXUS"),
      createdAt: serverTimestamp()
    });

    $("storyForm").reset();
    showMessage("storyMessage", "Cerita berhasil diterbitkan!");

    await loadStories();
    openPage("explore");

  } catch (error) {
    showMessage("storyMessage", "Gagal: " + errorText(error));
    console.error(error);

  } finally {
    button.disabled = false;
  }
});

// =====================================
// AUTHENTICATION STATE
// =====================================

onAuthStateChanged(auth, async user => {
  currentUser = user;

  $("authSection").classList.toggle("hidden", !!user);
  $("dashboard").classList.toggle("hidden", !user);
  $("publicSection").classList.toggle("hidden", !!user);

  if (user) {
    $("welcome").textContent = user.displayName || "User";
    $("userEmail").textContent = user.email || "";

    openPage("home");
  }

  await loadStories();
});
