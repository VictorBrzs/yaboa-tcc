const config = window.YABOA_SUPABASE || {};
const clientReady = Boolean(
  window.supabase &&
  config.url &&
  config.anonKey &&
  /^https:\/\/.+\.supabase\.co$/.test(config.url) &&
  !config.anonKey.includes("COLE_AQUI")
);
const supabaseClient = clientReady
  ? window.supabase.createClient(config.url, config.anonKey)
  : null;

const demoStorageKey = "yaboa-demo-state-v1";
const demoUser = {
  id: "local-demo-user",
  email: "demo@yaboa.local"
};

const state = {
  view: "discover",
  authMode: "login",
  user: null,
  demoMode: !clientReady,
  selectedId: null,
  visibility: "public",
  events: [],
  rsvps: [],
  posts: []
};

const views = document.querySelectorAll(".view");
const navButtons = document.querySelectorAll("[data-view-target]");
const globalSearch = document.getElementById("globalSearch");

const fallbackHero = "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1300&q=85";
const images = {
  neon: fallbackHero,
  warehouse: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1300&q=85",
  sunset: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1300&q=85",
  dinner: "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1300&q=85"
};

init();

async function init() {
  setMinDate();
  bindNavigation();
  bindAuth();
  bindForms();
  bindActions();

  if (!clientReady) {
    state.user = demoUser;
    updateAuthScreen();
    await loadState();
    renderAll();
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  state.user = data.session?.user || null;
  updateAuthScreen();

  supabaseClient.auth.onAuthStateChange(async (_event, session) => {
    state.user = session?.user || null;
    updateAuthScreen();
    if (state.user) {
      await loadState();
      renderAll();
    } else {
      clearState();
      renderAll();
    }
  });

  if (state.user) {
    await loadState();
    renderAll();
  } else {
    renderAll();
  }
}

function bindNavigation() {
  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.viewTarget;
      if (target) showView(target);
    });
  });

  document.getElementById("createQuick").addEventListener("click", () => showView("create"));
  globalSearch.addEventListener("input", () => {
    renderEvents();
    renderMap();
    if (state.view === "discover") showView("events");
  });
  document.getElementById("mapFilter").addEventListener("change", renderMap);
}

function bindAuth() {
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.authMode = button.dataset.authMode;
      updateAuthTabs();
    });
  });

  document.getElementById("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!clientReady) {
      showAuthMessage("Configure o Supabase antes de entrar.", "error");
      return;
    }

    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;
    const submit = document.getElementById("authSubmit");
    submit.disabled = true;

    try {
      const result = state.authMode === "signup"
        ? await supabaseClient.auth.signUp({ email, password })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;
      showAuthMessage(state.authMode === "signup" ? "Conta criada. Confira seu e-mail se a confirmação estiver ativa." : "Login realizado.", "success");
    } catch (error) {
      showAuthMessage(error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });
}

function bindForms() {
  document.querySelectorAll("[data-visibility]").forEach((button) => {
    button.addEventListener("click", () => {
      state.visibility = button.dataset.visibility;
      updateVisibility();
    });
  });

  document.getElementById("eventForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = readEventForm();
    if (!payload) return;

    try {
      const existing = state.events.find((item) => item.id === payload.id);

      if (state.demoMode) {
        const localEvent = {
          ...payload,
          id: payload.id || localId("event"),
          userId: state.user.id,
          createdAt: existing?.createdAt || new Date().toISOString(),
          x: existing?.x ?? payload.x,
          y: existing?.y ?? payload.y
        };

        state.events = existing
          ? state.events.map((item) => (item.id === localEvent.id ? localEvent : item))
          : [...state.events, localEvent];
        state.selectedId = localEvent.id;
        saveDemoState();
        showMessage(existing ? "Evento atualizado no modo demo." : "Evento criado no modo demo.", "success");
        resetEventForm(false);
        renderAll();
        setTimeout(() => showView("discover"), 350);
        return;
      }

      let result;

      if (existing) {
        result = await supabaseClient
          .from("events")
          .update(toEventRow(payload))
          .eq("id", payload.id)
          .select()
          .single();
        showMessage("Evento atualizado com sucesso.", "success");
      } else {
        result = await supabaseClient
          .from("events")
          .insert(toEventRow(payload))
          .select()
          .single();
        showMessage("Evento criado e publicado.", "success");
      }

      if (result.error) throw result.error;
      state.selectedId = result.data.id;
      resetEventForm(false);
      await loadState();
      renderAll();
      setTimeout(() => showView("discover"), 350);
    } catch (error) {
      showMessage(error.message, "error");
    }
  });

  document.getElementById("postForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("postText");
    const text = input.value.trim();
    if (!text || !state.user) return;

    if (state.demoMode) {
      state.posts = [{
        id: localId("post"),
        userId: state.user.id,
        text,
        date: new Date().toISOString(),
        author: "Você"
      }, ...state.posts];
      input.value = "";
      saveDemoState();
      renderCommunity();
      renderProfile();
      return;
    }

    const { error } = await supabaseClient
      .from("posts")
      .insert({ user_id: state.user.id, text });

    if (error) {
      alert(error.message);
      return;
    }

    input.value = "";
    await loadPosts();
    renderCommunity();
    renderProfile();
  });
}

function bindActions() {
  document.getElementById("heroCheckin").addEventListener("click", () => {
    const event = selectedEvent();
    if (!event) {
      showView("create");
      return;
    }
    toggleRsvp(event.id);
  });
  document.getElementById("routeSelected").addEventListener("click", () => openRoute(selectedEvent()?.place));
  document.getElementById("notifyButton").addEventListener("click", () => alert("Você não tem novas notificações."));
  document.getElementById("logoutButton").addEventListener("click", async () => {
    if (state.demoMode) {
      resetDemoState();
      return;
    }
    await supabaseClient?.auth.signOut();
  });
  document.getElementById("shareButton").addEventListener("click", async () => {
    const event = selectedEvent();
    const text = event ? `Bora no ${event.name}?` : "Bora descobrir um rolê no Yaboa?";
    if (navigator.share) {
      await navigator.share({ title: "Yaboa", text, url: location.href });
    } else {
      await navigator.clipboard?.writeText(`${text} ${location.href}`);
      alert("Link copiado.");
    }
  });
}

function showView(view) {
  state.view = view;
  views.forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  navButtons.forEach((button) => button.classList.toggle("active", button.dataset.viewTarget === view));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderAll() {
  renderDiscover();
  renderMap();
  renderEvents();
  renderCommunity();
  renderProfile();
  renderSide();
  updateVisibility();
  showView(state.view);
}

function renderDiscover() {
  const event = selectedEvent() || sortedEvents()[0];
  if (!event) {
    document.getElementById("heroImage").src = fallbackHero;
    document.getElementById("heroTitle").textContent = "Yaboa";
    document.getElementById("heroMeta").textContent = "Banco Supabase vazio";
    document.getElementById("heroDescription").textContent = "Crie o primeiro evento para começar o movimento.";
    document.getElementById("heroDate").textContent = "Sem data";
    document.getElementById("heroTime").textContent = "Sem horário";
    document.getElementById("heroPlace").textContent = "Nenhum local";
    document.getElementById("heroAddress").textContent = "";
    document.getElementById("heroCheckin").innerHTML = '<span class="material-symbols-outlined">add</span>Criar evento';
    renderPins(document.getElementById("detailMap"), []);
    return;
  }

  state.selectedId = event.id;
  document.getElementById("heroImage").src = event.image || images[event.imageKey] || fallbackHero;
  document.getElementById("heroTitle").textContent = event.name;
  document.getElementById("heroMeta").textContent = `${formatDate(event.date)} · ${event.visibility === "public" ? "Público" : "Só Amigos"}`;
  document.getElementById("heroDescription").textContent = event.description;
  document.getElementById("heroDate").textContent = formatDateLong(event.date);
  document.getElementById("heroTime").textContent = `${event.time} - ${addHours(event.time, 3)}`;
  document.getElementById("heroPlace").textContent = event.place;
  document.getElementById("heroAddress").textContent = event.address;
  document.getElementById("heroCheckin").innerHTML = state.rsvps.includes(event.id)
    ? '<span class="material-symbols-outlined">done</span>Check-in feito'
    : '<span class="material-symbols-outlined">confirmation_number</span>Check-in agora';
  renderPins(document.getElementById("detailMap"), [event]);
}

function renderMap() {
  const canvas = document.getElementById("mapCanvas");
  const filter = document.getElementById("mapFilter").value;
  const events = filteredEvents().filter((event) => {
    if (filter === "today") return event.date === today();
    if (filter === "mine") return event.userId === state.user?.id;
    return true;
  });
  renderPins(canvas, events);
}

function renderPins(container, events) {
  container.innerHTML = "";
  if (!events.length) {
    container.innerHTML = '<div class="empty" style="margin:18px">Nenhum evento encontrado por aqui.</div>';
    return;
  }

  events.forEach((event, index) => {
    const pin = document.createElement("button");
    pin.className = "pin";
    pin.style.left = `${event.x || 18 + (index * 23) % 68}%`;
    pin.style.top = `${event.y || 22 + (index * 31) % 58}%`;
    pin.innerHTML = `<span class="material-symbols-outlined">location_on</span>${escapeHtml(event.name)}`;
    pin.addEventListener("click", () => selectEvent(event.id));
    container.appendChild(pin);
  });
}

function renderEvents() {
  const list = document.getElementById("eventList");
  const events = filteredEvents();
  list.innerHTML = "";
  if (!events.length) {
    list.innerHTML = `<div class="empty">${state.demoMode ? "Nenhum evento encontrado no modo demo." : "Nenhum evento encontrado. O banco Supabase está zerado."}</div>`;
    return;
  }
  events.forEach((event) => list.appendChild(eventCard(event)));
}

function renderCommunity() {
  document.getElementById("communityGallery").innerHTML = '<div class="empty">Galeria vazia.</div>';
  const list = document.getElementById("postList");
  list.innerHTML = state.posts.length
    ? state.posts.map((post) => `<div class="post"><strong>${escapeHtml(post.author)}</strong><p>${escapeHtml(post.text)}</p><small>${formatDateTime(post.date)}</small></div>`).join("")
    : '<div class="empty">Nenhum post ainda.</div>';
}

function renderProfile() {
  const displayName = userDisplayName();
  document.getElementById("profileInitial").textContent = userInitial();
  document.getElementById("profileName").textContent = displayName;
  document.getElementById("profileBio").textContent = state.demoMode
    ? "Perfil local para experimentar o Yaboa sem depender do Supabase."
    : "Explorador urbano apaixonado por descobrir os melhores rolês da cidade.";

  const mine = state.events.filter((event) => event.userId === state.user?.id);
  document.getElementById("statCreated").textContent = mine.length;
  document.getElementById("statRsvp").textContent = state.rsvps.length;
  document.getElementById("statPosts").textContent = state.posts.filter((post) => post.userId === state.user?.id).length;
  const myEvents = document.getElementById("myEvents");
  myEvents.innerHTML = mine.length ? "" : '<div class="empty">Você ainda não criou eventos.</div>';
  mine.forEach((event) => myEvents.appendChild(eventCard(event)));
}

function renderSide() {
  document.getElementById("friendsCount").textContent = "0 amigos";
  document.getElementById("friendList").innerHTML = '<div class="empty">Nenhum amigo confirmado ainda.</div>';
  document.getElementById("sideGallery").innerHTML = '<div class="empty">Sem fotos por enquanto.</div>';
}

function eventCard(event) {
  const card = document.createElement("article");
  const checked = state.rsvps.includes(event.id);
  const mine = event.userId === state.user?.id;
  card.className = "event-card";
  card.innerHTML = `
    <img src="${event.image || images[event.imageKey] || fallbackHero}" alt="${escapeHtml(event.name)}" />
    <div>
      <span class="badge">${formatDate(event.date)} · ${event.time}</span>
      <h3>${escapeHtml(event.name)}</h3>
      <p>${escapeHtml(event.place)}</p>
      <div class="card-actions">
        <button class="mini-button open"><span class="material-symbols-outlined">visibility</span>Abrir</button>
        <button class="mini-button rsvp ${checked ? "active" : ""}"><span class="material-symbols-outlined">${checked ? "done" : "add"}</span>${checked ? "Confirmado" : "Confirmar"}</button>
        <button class="mini-button route"><span class="material-symbols-outlined">near_me</span>Rota</button>
        ${mine ? '<button class="mini-button edit"><span class="material-symbols-outlined">edit</span>Editar</button><button class="mini-button delete"><span class="material-symbols-outlined">delete</span>Excluir</button>' : ""}
      </div>
    </div>
  `;
  card.querySelector(".open").addEventListener("click", () => selectEvent(event.id));
  card.querySelector(".rsvp").addEventListener("click", () => toggleRsvp(event.id));
  card.querySelector(".route").addEventListener("click", () => openRoute(event.place));
  card.querySelector(".edit")?.addEventListener("click", () => editEvent(event.id));
  card.querySelector(".delete")?.addEventListener("click", () => deleteEvent(event.id));
  return card;
}

function selectEvent(id) {
  state.selectedId = id;
  renderDiscover();
  showView("discover");
}

async function toggleRsvp(id) {
  if (!id || !state.user) {
    showView("create");
    return;
  }

  if (state.demoMode) {
    state.rsvps = state.rsvps.includes(id)
      ? state.rsvps.filter((eventId) => eventId !== id)
      : [...state.rsvps, id];
    saveDemoState();
    renderAll();
    return;
  }

  const checked = state.rsvps.includes(id);
  const result = checked
    ? await supabaseClient.from("rsvps").delete().eq("event_id", id).eq("user_id", state.user.id)
    : await supabaseClient.from("rsvps").insert({ event_id: id, user_id: state.user.id });

  if (result.error) {
    alert(result.error.message);
    return;
  }

  await loadRsvps();
  renderAll();
}

function editEvent(id) {
  const event = state.events.find((item) => item.id === id);
  if (!event) return;
  document.getElementById("formTitle").textContent = "Editar evento";
  document.getElementById("eventId").value = event.id;
  document.getElementById("eventName").value = event.name;
  document.getElementById("eventDate").value = event.date;
  document.getElementById("eventTime").value = event.time;
  document.getElementById("eventPlace").value = event.place;
  document.getElementById("eventDescription").value = event.description;
  document.getElementById("eventImage").value = event.imageKey;
  state.visibility = event.visibility;
  updateVisibility();
  showView("create");
}

async function deleteEvent(id) {
  if (!confirm("Excluir este evento?")) return;

  if (state.demoMode) {
    state.events = state.events.filter((event) => event.id !== id);
    state.rsvps = state.rsvps.filter((eventId) => eventId !== id);
    saveDemoState();
    state.selectedId = sortedEvents()[0]?.id || null;
    renderAll();
    return;
  }

  const { error } = await supabaseClient.from("events").delete().eq("id", id);
  if (error) {
    alert(error.message);
    return;
  }
  await loadState();
  state.selectedId = sortedEvents()[0]?.id || null;
  renderAll();
}

function readEventForm() {
  const id = document.getElementById("eventId").value || undefined;
  const imageKey = document.getElementById("eventImage").value;
  const name = document.getElementById("eventName").value.trim();
  const date = document.getElementById("eventDate").value;
  const time = document.getElementById("eventTime").value;
  const place = document.getElementById("eventPlace").value.trim();
  const description = document.getElementById("eventDescription").value.trim();
  if (!name || !date || !time || !place) {
    showMessage("Preencha nome, data, horário e localização.", "error");
    return null;
  }
  return {
    id,
    name,
    date,
    time,
    place,
    address: `${place}, São Paulo`,
    description: description || "Evento publicado no Yaboa. Confirme presença e acompanhe a movimentação.",
    visibility: state.visibility,
    imageKey,
    image: images[imageKey],
    x: 20 + Math.round(Math.random() * 62),
    y: 22 + Math.round(Math.random() * 56)
  };
}

function toEventRow(event) {
  const row = {
    user_id: state.user.id,
    name: event.name,
    date: event.date,
    time: event.time,
    place: event.place,
    address: event.address,
    description: event.description,
    visibility: event.visibility,
    image_key: event.imageKey,
    image: event.image,
    x: event.x,
    y: event.y
  };
  if (event.id) row.id = event.id;
  return row;
}

function fromEventRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    date: row.date,
    time: row.time,
    place: row.place,
    address: row.address,
    description: row.description,
    visibility: row.visibility,
    imageKey: row.image_key,
    image: row.image,
    x: row.x,
    y: row.y,
    createdAt: row.created_at
  };
}

function resetEventForm(clearMessage = true) {
  document.getElementById("eventForm").reset();
  document.getElementById("eventId").value = "";
  document.getElementById("formTitle").textContent = "Qual o plano de hoje?";
  state.visibility = "public";
  updateVisibility();
  setMinDate();
  if (clearMessage) document.getElementById("formMessage").className = "message";
}

function updateVisibility() {
  document.querySelectorAll("[data-visibility]").forEach((button) => {
    button.classList.toggle("active", button.dataset.visibility === state.visibility);
  });
}

function updateAuthTabs() {
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authMode === state.authMode);
  });
  document.getElementById("authSubmit").innerHTML = state.authMode === "signup"
    ? '<span class="material-symbols-outlined">person_add</span>Criar conta'
    : '<span class="material-symbols-outlined">login</span>Entrar';
}

function updateAuthScreen() {
  document.getElementById("authScreen").classList.toggle("hidden", Boolean(state.user));
  document.getElementById("sessionEmail").textContent = state.user
    ? `${state.user.email}${state.demoMode ? " - modo local" : ""}`
    : "";
  document.querySelectorAll(".avatar").forEach((avatar) => {
    avatar.textContent = userInitial();
  });
  const logoutButton = document.getElementById("logoutButton");
  if (logoutButton && state.demoMode) {
    logoutButton.setAttribute("aria-label", "Reiniciar demo");
    logoutButton.innerHTML = '<span class="material-symbols-outlined">restart_alt</span>';
  }
}

function showMessage(text, type) {
  const message = document.getElementById("formMessage");
  message.textContent = text;
  message.className = `message show ${type}`;
}

function showAuthMessage(text, type) {
  const message = document.getElementById("authMessage");
  message.textContent = text;
  message.className = `message show ${type}`;
}

function filteredEvents() {
  const term = globalSearch.value.trim().toLowerCase();
  return sortedEvents().filter((event) => {
    if (!term) return true;
    return `${event.name} ${event.place} ${event.description}`.toLowerCase().includes(term);
  });
}

function selectedEvent() {
  return state.events.find((event) => event.id === state.selectedId);
}

function sortedEvents() {
  return [...state.events].sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
}

function openRoute(place) {
  if (!place) return;
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`, "_blank", "noopener");
}

async function loadState() {
  if (state.demoMode) {
    loadDemoState();
    if (!selectedEvent()) state.selectedId = sortedEvents()[0]?.id || null;
    return;
  }

  await Promise.all([loadEvents(), loadRsvps(), loadPosts()]);
  state.selectedId = state.selectedId || sortedEvents()[0]?.id || null;
}

async function loadEvents() {
  const { data, error } = await supabaseClient
    .from("events")
    .select("*")
    .order("date", { ascending: true })
    .order("time", { ascending: true });
  if (error) throw error;
  state.events = (data || []).map(fromEventRow);
}

async function loadRsvps() {
  const { data, error } = await supabaseClient
    .from("rsvps")
    .select("event_id")
    .eq("user_id", state.user.id);
  if (error) throw error;
  state.rsvps = (data || []).map((row) => row.event_id);
}

async function loadPosts() {
  const { data, error } = await supabaseClient
    .from("posts")
    .select("id, user_id, text, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  state.posts = (data || []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    text: row.text,
    date: row.created_at,
    author: row.user_id === state.user?.id ? "Você" : "Comunidade"
  }));
}

function clearState() {
  state.events = [];
  state.rsvps = [];
  state.posts = [];
  state.selectedId = null;
}

function loadDemoState() {
  const data = readDemoData();
  state.events = data.events.map((event, index) => ({
    ...event,
    image: event.image || images[event.imageKey] || fallbackHero,
    x: event.x ?? 18 + (index * 23) % 68,
    y: event.y ?? 22 + (index * 31) % 58
  }));
  state.rsvps = data.rsvps.filter((id) => state.events.some((event) => event.id === id));
  state.posts = data.posts;
}

function saveDemoState() {
  try {
    localStorage.setItem(demoStorageKey, JSON.stringify({
      events: state.events,
      rsvps: state.rsvps,
      posts: state.posts
    }));
  } catch (_error) {
    // Browsers can block storage in private contexts; the in-memory state still works.
  }
}

function readDemoData() {
  const seed = createDemoData();
  try {
    const stored = JSON.parse(localStorage.getItem(demoStorageKey) || "null");
    if (!stored || !Array.isArray(stored.events)) return seed;
    return {
      events: stored.events.length ? stored.events : seed.events,
      rsvps: Array.isArray(stored.rsvps) ? stored.rsvps : seed.rsvps,
      posts: Array.isArray(stored.posts) ? stored.posts : seed.posts
    };
  } catch (_error) {
    return seed;
  }
}

function resetDemoState() {
  try {
    localStorage.removeItem(demoStorageKey);
  } catch (_error) {
    // Ignore storage reset errors and rebuild the in-memory demo below.
  }
  loadDemoState();
  state.selectedId = sortedEvents()[0]?.id || null;
  renderAll();
}

function createDemoData() {
  const now = Date.now();
  return {
    events: [
      {
        id: "demo-neon",
        userId: demoUser.id,
        name: "Neon Jungle Experience",
        date: offsetDate(0),
        time: "21:00",
        place: "Rua Augusta",
        address: "Rua Augusta, São Paulo",
        description: "Pista cheia, luz baixa e um line-up independente para começar a noite no centro.",
        visibility: "public",
        imageKey: "neon",
        image: images.neon,
        x: 30,
        y: 36,
        createdAt: new Date(now - 86400000).toISOString()
      },
      {
        id: "demo-sunset",
        userId: "community-host",
        name: "Reserva do Verão",
        date: offsetDate(1),
        time: "16:30",
        place: "Parque Ibirapuera",
        address: "Parque Ibirapuera, São Paulo",
        description: "Encontro ao ar livre com música, comida compartilhada e pôr do sol no gramado.",
        visibility: "public",
        imageKey: "sunset",
        image: images.sunset,
        x: 62,
        y: 48,
        createdAt: new Date(now - 5400000).toISOString()
      },
      {
        id: "demo-dinner",
        userId: demoUser.id,
        name: "Jantar no Jardim",
        date: offsetDate(3),
        time: "20:00",
        place: "Vila Madalena",
        address: "Vila Madalena, São Paulo",
        description: "Mesa coletiva, bons drinks e convite aberto para quem quer conhecer gente nova.",
        visibility: "friends",
        imageKey: "dinner",
        image: images.dinner,
        x: 48,
        y: 67,
        createdAt: new Date(now - 7200000).toISOString()
      }
    ],
    rsvps: ["demo-sunset"],
    posts: [
      {
        id: "demo-post-1",
        userId: "community-host",
        text: "A lista da Reserva do Verão abriu mais alguns lugares.",
        date: new Date(now - 3600000).toISOString(),
        author: "Comunidade"
      },
      {
        id: "demo-post-2",
        userId: demoUser.id,
        text: "Partiu testar a agenda da semana no Yaboa.",
        date: new Date(now - 7200000).toISOString(),
        author: "Você"
      }
    ]
  };
}

function offsetDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatInputDate(date);
}

function localId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function userDisplayName() {
  const email = state.user?.email || "";
  if (!email) return "Visitante Yaboa";
  const name = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return name ? name.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Visitante Yaboa";
}

function userInitial() {
  return userDisplayName().charAt(0).toUpperCase() || "Y";
}

function setMinDate() {
  const input = document.getElementById("eventDate");
  input.min = today();
  if (!input.value) input.value = today();
}

function today() {
  return formatInputDate(new Date());
}

function formatInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(`${value}T00:00`));
}

function formatDateLong(value) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).format(new Date(`${value}T00:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function addHours(time, amount) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${String((hours + amount) % 24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
