import React, { useEffect, useState } from "react";
import { initial, roles, menus, uid, dateLabel, eventIcon } from "./data.js";
import { Icon } from "./Icons.jsx";
const KEY = "dream-event-demo-v1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || initial;
  } catch {
    return initial;
  }
}
const Badge = ({ value }) => (
  <span
    className={
      "badge " +
      (["validé", "confirmée"].includes(value)
        ? "success"
        : value === "en attente"
          ? "pending"
          : "muted")
    }
  >
    {value}
  </span>
);
function Logo() {
  return (
    <div className="logo">
      <span>
        <Icon name="sparkles" size={24} />
      </span>
      <strong>
        Dream<em>Event.</em>
      </strong>
    </div>
  );
}
function Empty() {
  return <p className="empty">Aucun résultat pour le moment.</p>;
}
function Table({ headers, rows }) {
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty />
  );
}
function EventThumb({ event }) {
  return (
    <div className={"thumb theme-" + ((event.category || "").length % 5)}>
      {eventIcon(event.category)}
    </div>
  );
}
function EventForm({ event, categories, onSave, onCancel }) {
  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.currentTarget));
        onSave({ ...d, capacity: Number(d.capacity), price: 0 });
      }}
    >
      <label>
        Titre
        <input
          name="title"
          defaultValue={event?.title}
          required
          maxLength="100"
        />
      </label>
      <label>
        Catégorie
        <select name="category" defaultValue={event?.category} required>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Date
        <input type="date" name="date" defaultValue={event?.date} required />
      </label>
      <label>
        Lieu
        <input name="place" defaultValue={event?.place} required />
      </label>
      <label>
        Capacité
        <input
          type="number"
          name="capacity"
          min="1"
          max="100000"
          defaultValue={event?.capacity || 50}
          required
        />
      </label>
      <label>
        Tarif
        <input value="Gratuit (version démo)" disabled />
      </label>
      <label className="wide">
        Description
        <textarea
          name="description"
          rows="4"
          defaultValue={event?.description}
          required
        />
      </label>
      <div className="actions wide">
        <button type="button" className="secondary" onClick={onCancel}>
          Annuler
        </button>
        <button className="primary">
          {event ? "Enregistrer" : "Soumettre à la validation"}
        </button>
      </div>
    </form>
  );
}
export default function App() {
  const [db, setDb] = useState(load),
    [userId, setUserId] = useState(
      () => sessionStorage.getItem("dream-user") ?? "a1",
    ),
    [page, setPage] = useState("dashboard"),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [mobile, setMobile] = useState(false),
    [category, setCategory] = useState("Toutes");
  const user = db.users.find((u) => u.id === userId),
    role = user?.role;
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(db));
  }, [db]);
  useEffect(() => {
    sessionStorage.setItem("dream-user", userId);
  }, [userId]);
  useEffect(() => {
    if (!toast) return;
    let t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  function go(p) {
    setPage(p);
    setQuery("");
    setCategory("Toutes");
    setMobile(false);
    setModal(null);
  }
  function login(id) {
    setUserId(id);
    go("dashboard");
  }
  function change(fn, message) {
    setDb((old) => {
      let next = fn(old);
      return { ...next, activity: [message, ...old.activity].slice(0, 8) };
    });
    setToast(message);
    setModal(null);
  }
  const active = (b) => b.status === "confirmée";
  const mine = db.events.filter((e) => e.owner === userId),
    visibleEvents = db.events.filter((e) => e.status === "validé"),
    eventBy = (id) => db.events.find((e) => e.id === id),
    userBy = (id) => db.users.find((u) => u.id === id);
  const bookings = db.bookings.filter(
    (b) =>
      role === "admin" ||
      (role === "organizer"
        ? mine.some((e) => e.id === b.eventId)
        : b.userId === userId),
  );
  const count = (id) =>
    db.bookings.filter((b) => b.eventId === id && active(b)).length;
  const matches = (...parts) =>
    parts.join(" ").toLowerCase().includes(query.toLowerCase());
  const eventList = (
    role === "admin" ? db.events : role === "organizer" ? mine : visibleEvents
  ).filter(
    (e) =>
      matches(e.title, e.category, e.place, e.status) &&
      (category === "Toutes" || category === e.category),
  );
  function updateEvent(id, patch, msg) {
    change(
      (d) => ({
        ...d,
        events: d.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        bookings:
          patch.status === "annulé"
            ? d.bookings.map((b) =>
                b.eventId === id && active(b) ? { ...b, status: "annulée" } : b,
              )
            : d.bookings,
      }),
      msg,
    );
  }
  function saveEvent(data, event) {
    if (event && data.capacity < count(event.id)) {
      setToast("Capacité inférieure aux réservations confirmées.");
      return;
    }
    if (event) {
      updateEvent(
        event.id,
        { ...data, status: "en attente" },
        "Événement modifié — en attente de validation",
      );
    } else {
      change(
        (d) => ({
          ...d,
          events: [
            ...d.events,
            { ...data, id: uid(), owner: userId, status: "en attente" },
          ],
        }),
        "Événement soumis à la validation",
      );
    }
    go("events");
  }
  function reserve(event) {
    if (!user || role !== "participant") {
      setModal({ type: "login" });
      return;
    }
    if (
      event.status !== "validé" ||
      count(event.id) >= event.capacity ||
      db.bookings.some(
        (b) => b.userId === userId && b.eventId === event.id && active(b),
      )
    ) {
      setToast("Réservation impossible ou déjà effectuée.");
      return;
    }
    change(
      (d) => ({
        ...d,
        bookings: [
          ...d.bookings,
          { id: uid(), eventId: event.id, userId, status: "confirmée" },
        ],
      }),
      "Réservation confirmée",
    );
  }
  function cancelBooking(b) {
    change(
      (d) => ({
        ...d,
        bookings: d.bookings.map((x) =>
          x.id === b.id ? { ...x, status: "annulée" } : x,
        ),
      }),
      "Réservation annulée",
    );
  }
  function download(b) {
    let e = eventBy(b.eventId);
    if (!e || !active(b)) return;
    let blob = new Blob(
      [
        `DREAM EVENT — BILLET DE DÉMONSTRATION\n${e.title}\n${dateLabel(e.date)} — ${e.place}\nParticipant : ${user.name}\nRéférence : ${b.id}\nCe billet n'est pas valable pour un événement réel.`,
      ],
      { type: "text/plain;charset=utf-8" },
    );
    let url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `billet-${b.id}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function register(ev) {
    ev.preventDefault();
    let d = Object.fromEntries(new FormData(ev.currentTarget));
    if (db.users.some((u) => u.email.toLowerCase() === d.email.toLowerCase())) {
      setToast("Cette adresse existe déjà.");
      return;
    }
    let id = uid();
    change(
      (old) => ({
        ...old,
        users: [
          ...old.users,
          { id, name: d.name, email: d.email, role: d.role },
        ],
      }),
      "Compte de démonstration créé",
    );
    login(id);
  }
  const cards =
    role === "admin"
      ? [
          ["calendar", db.events.length, "Événements"],
          ["users", db.users.length, "Utilisateurs"],
          [
            "ticket",
            db.bookings.filter(active).length,
            "Réservations confirmées",
          ],
          [
            "clock",
            db.events.filter((e) => e.status === "en attente").length,
            "En attente de validation",
          ],
        ]
      : role === "organizer"
        ? [
            ["calendar", mine.length, "Mes événements"],
            [
              "users",
              new Set(bookings.filter(active).map((b) => b.userId)).size,
              "Participants",
            ],
            ["ticket", bookings.filter(active).length, "Réservations"],
            [
              "clock",
              mine.filter((e) => e.status === "en attente").length,
              "En attente",
            ],
          ]
        : [
            ["calendar", visibleEvents.length, "Événements disponibles"],
            ["ticket", bookings.filter(active).length, "Mes billets"],
            ["check", bookings.length, "Mes réservations"],
            ["clock", bookings.filter((b) => !active(b)).length, "Annulées"],
          ];
  function dashboard() {
    return (
      <>
        <section className="hero">
          <div>
            <h1>Bienvenue sur Dream Event ✨</h1>
            <p>
              Transformez vos idées en moments inoubliables.
              <br />
              Gérez vos événements en toute simplicité !
            </p>
          </div>
          <button
            onClick={() =>
              go(
                role === "admin"
                  ? "validation"
                  : role === "organizer"
                    ? "create"
                    : "events",
              )
            }
          >
            {role === "admin"
              ? "Valider les événements"
              : role === "organizer"
                ? "+ Créer un événement"
                : "Explorer les événements"}{" "}
            <span>→</span>
          </button>
        </section>
        <h2>Vue d’ensemble</h2>
        <div className="stats">
          {cards.map(([i, v, t]) => (
            <article className="panel stat" key={t}>
              <span className="iconbox">
                <Icon name={i} />
              </span>
              <strong>{v}</strong>
              <small>{t}</small>
              <span className="stat-note">Données de démonstration</span>
            </article>
          ))}
        </div>
        <div className="dashboard-grid">
          <section className="panel">
            <div className="section-head">
              <h2>Événements récents</h2>
              <button className="text-btn" onClick={() => go("events")}>
                Voir tout →
              </button>
            </div>
            {eventList.slice(0, 5).map((e) => (
              <button
                className="event-row"
                key={e.id}
                onClick={() => setModal({ type: "detail", event: e })}
              >
                <EventThumb event={e} />
                <div>
                  <strong>{e.title}</strong>
                  <small>
                    {dateLabel(e.date)} · {e.place}
                  </small>
                </div>
                <Badge value={e.status} />
              </button>
            ))}
            {!eventList.length && <Empty />}
          </section>
          <section className="panel">
            <div className="section-head">
              <h2>Activités récentes</h2>
              <span className="small">
                {role === "admin" ? "Dernières actions" : "Votre espace"}
              </span>
            </div>
            {(role === "admin"
              ? db.activity
              : role === "organizer"
                ? mine.map((e) => `${e.title} — ${e.status}`)
                : bookings.map(
                    (b) =>
                      `${eventBy(b.eventId)?.title || "Événement"} — ${b.status}`,
                  )
            )
              .slice(0, 5)
              .map((a, i) => (
                <div className="activity" key={i}>
                  <span className="iconbox">
                    <Icon name={i % 2 ? "calendar" : "check"} size={17} />
                  </span>
                  <div>
                    <strong>{a}</strong>
                    <small>Dream Event</small>
                  </div>
                </div>
              ))}
          </section>
        </div>
      </>
    );
  }
  function catalog() {
    return (
      <>
        <div className="section-head">
          <h1>
            {role === "organizer"
              ? "Mes événements"
              : role === "admin"
                ? "Gestion des événements"
                : "Explorer les événements"}
          </h1>
          {role === "organizer" && (
            <button className="primary" onClick={() => go("create")}>
              + Créer un événement
            </button>
          )}
        </div>
        <div className="filters">
          <select
            aria-label="Catégorie"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["Toutes", ...db.categories].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <span className="small">{eventList.length} événement(s)</span>
        </div>
        <div className="catalog">
          {eventList.map((e) => (
            <article className="panel event-card" key={e.id}>
              <div className={"cover theme-" + (e.category.length % 5)}>
                <span>{eventIcon(e.category)}</span>
                <Badge value={e.status} />
              </div>
              <div className="event-content">
                <small>
                  {e.category} · {dateLabel(e.date)}
                </small>
                <h2>{e.title}</h2>
                <p>
                  {e.place} · {count(e.id)}/{e.capacity} places réservées
                </p>
                <p>{e.description}</p>
                <div className="actions">
                  <button
                    className="secondary"
                    onClick={() => setModal({ type: "detail", event: e })}
                  >
                    Détails
                  </button>
                  {role === "organizer" && e.status !== "annulé" && (
                    <>
                      <button
                        className="primary"
                        onClick={() => setModal({ type: "edit", event: e })}
                      >
                        Modifier
                      </button>
                      <button
                        className="danger"
                        onClick={() =>
                          setModal({ type: "cancelEvent", event: e })
                        }
                      >
                        Annuler
                      </button>
                    </>
                  )}
                  {role === "participant" && (
                    <button
                      className="primary"
                      disabled={
                        count(e.id) >= e.capacity ||
                        bookings.some((b) => b.eventId === e.id && active(b))
                      }
                      onClick={() => reserve(e)}
                    >
                      Réserver
                    </button>
                  )}
                  {!role && (
                    <button
                      className="primary"
                      onClick={() => setModal({ type: "login" })}
                    >
                      Réserver
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        {!eventList.length && <Empty />}
      </>
    );
  }
  function validation() {
    return (
      <section className="panel">
        <h1>Validation des événements</h1>
        <Table
          headers={["Événement", "Organisateur", "Date", "Actions"]}
          rows={db.events
            .filter((e) => e.status === "en attente" && matches(e.title))
            .map((e) => [
              e.title,
              userBy(e.owner)?.name,
              dateLabel(e.date),
              <div className="actions">
                <button
                  className="primary"
                  onClick={() =>
                    updateEvent(e.id, { status: "validé" }, "Événement validé")
                  }
                >
                  Valider
                </button>
                <button
                  className="danger"
                  onClick={() =>
                    updateEvent(e.id, { status: "refusé" }, "Événement refusé")
                  }
                >
                  Refuser
                </button>
              </div>,
            ])}
        />
      </section>
    );
  }
  function users() {
    return (
      <section className="panel">
        <h1>Gestion des utilisateurs</h1>
        <Table
          headers={["Nom", "Email", "Rôle", "Actions"]}
          rows={db.users
            .filter((u) => matches(u.name, u.email, roles[u.role]))
            .map((u) => [
              u.name,
              u.email,
              roles[u.role],
              <div className="actions">
                <button
                  className="secondary"
                  disabled={u.id === userId}
                  onClick={() => setModal({ type: "editUser", target: u })}
                >
                  Modifier
                </button>
                <button
                  className="danger"
                  disabled={
                    u.id === userId ||
                    db.events.some((e) => e.owner === u.id) ||
                    db.bookings.some((b) => b.userId === u.id)
                  }
                  onClick={() => setModal({ type: "deleteUser", target: u })}
                >
                  Supprimer
                </button>
              </div>,
            ])}
        />
        <p className="small">
          La suppression est désactivée pour votre compte et les comptes liés à
          des événements ou réservations.
        </p>
      </section>
    );
  }
  function categories() {
    return (
      <section className="panel">
        <h1>Gestion des catégories</h1>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            let name = new FormData(e.currentTarget).get("name").trim();
            if (
              !name ||
              db.categories.some((c) => c.toLowerCase() === name.toLowerCase())
            ) {
              setToast("Catégorie déjà présente ou invalide.");
              return;
            }
            change(
              (d) => ({ ...d, categories: [...d.categories, name] }),
              "Catégorie ajoutée",
            );
            e.currentTarget.reset();
          }}
        >
          <input name="name" placeholder="Nouvelle catégorie" required />
          <button className="primary">Ajouter</button>
        </form>
        <Table
          headers={["Catégorie", "Événements", "Actions"]}
          rows={db.categories
            .filter((c) => matches(c))
            .map((c) => [
              c,
              db.events.filter((e) => e.category === c).length,
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => setModal({ type: "renameCategory", name: c })}
                >
                  Modifier
                </button>
                <button
                  className="danger"
                  disabled={db.events.some((e) => e.category === c)}
                  onClick={() =>
                    change(
                      (d) => ({
                        ...d,
                        categories: d.categories.filter((x) => x !== c),
                      }),
                      "Catégorie supprimée",
                    )
                  }
                >
                  Supprimer
                </button>
              </div>,
            ])}
        />
      </section>
    );
  }
  function reservationPage() {
    return (
      <section className="panel">
        <h1>
          {page === "participants"
            ? "Participants"
            : page === "tickets"
              ? "Mes billets"
              : "Réservations"}
        </h1>
        <Table
          headers={["Événement", "Participant", "Statut", "Actions"]}
          rows={bookings
            .filter(
              (b) =>
                ((page !== "tickets" && page !== "participants") ||
                  active(b)) &&
                matches(
                  eventBy(b.eventId)?.title,
                  userBy(b.userId)?.name,
                  b.status,
                ),
            )
            .map((b) => [
              eventBy(b.eventId)?.title,
              userBy(b.userId)?.name,
              <Badge value={b.status} />,
              role === "participant" && active(b) ? (
                <div className="actions">
                  <button className="secondary" onClick={() => download(b)}>
                    <Icon name="download" size={15} /> Billet
                  </button>
                  {page !== "tickets" && (
                    <button
                      className="danger"
                      onClick={() =>
                        setModal({ type: "cancelBooking", booking: b })
                      }
                    >
                      Annuler
                    </button>
                  )}
                </div>
              ) : (
                "—"
              ),
            ])}
        />
      </section>
    );
  }
  function profile() {
    return (
      <section className="panel">
        <h1>Mon profil</h1>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            let f = Object.fromEntries(new FormData(e.currentTarget));
            if (
              db.users.some(
                (u) =>
                  u.id !== userId &&
                  u.email.toLowerCase() === f.email.toLowerCase(),
              )
            ) {
              setToast("Adresse déjà utilisée");
              return;
            }
            change(
              (d) => ({
                ...d,
                users: d.users.map((u) =>
                  u.id === userId ? { ...u, ...f } : u,
                ),
              }),
              "Profil mis à jour",
            );
          }}
        >
          <label>
            Nom complet
            <input name="name" defaultValue={user.name} required />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              defaultValue={user.email}
              required
            />
          </label>
          <label>
            Rôle
            <input value={roles[role]} disabled />
          </label>
          <div className="wide">
            <button className="primary">Enregistrer</button>
          </div>
        </form>
      </section>
    );
  }
  function stats() {
    return (
      <section className="panel">
        <h1>Statistiques</h1>
        <div className="stats">
          {cards.map(([i, v, t]) => (
            <article className="stat" key={t}>
              <span className="iconbox">
                <Icon name={i} />
              </span>
              <strong>{v}</strong>
              <small>{t}</small>
            </article>
          ))}
        </div>
        <h2>Événements par catégorie</h2>
        {db.categories.map((c) => {
          let n = db.events.filter((e) => e.category === c).length;
          return (
            <div className="bar-row" key={c}>
              <span>{c}</span>
              <div className="bar-track">
                <div
                  style={{
                    width: `${db.events.length ? (n / db.events.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <strong>{n}</strong>
            </div>
          );
        })}
      </section>
    );
  }
  function auth() {
    return (
      <div className="auth">
        <Logo />
        <h2>Connexion de démonstration</h2>
        <p>
          Choisissez un compte pour explorer les fonctionnalités de son rôle.
        </p>
        {db.users.map((u) => (
          <button className="account" key={u.id} onClick={() => login(u.id)}>
            <span className="iconbox">
              <Icon name="user" />
            </span>
            <span>
              <strong>{u.name}</strong>
              <small>
                {roles[u.role]} · {u.email}
              </small>
            </span>
            <span>→</span>
          </button>
        ))}
        <button
          className="text-btn"
          onClick={() => setModal({ type: "register" })}
        >
          Créer un compte de démonstration
        </button>
      </div>
    );
  }
  function modalContent() {
    let e = modal.event;
    switch (modal.type) {
      case "login":
        return auth();
      case "register":
        return (
          <>
            <h2>Créer un compte</h2>
            <form className="form-grid" onSubmit={register}>
              <label className="wide">
                Nom
                <input name="name" required />
              </label>
              <label className="wide">
                Email
                <input name="email" type="email" required />
              </label>
              <label className="wide">
                Rôle
                <select name="role">
                  <option value="participant">Participant</option>
                  <option value="organizer">Organisateur</option>
                </select>
              </label>
              <button className="primary wide">Créer le compte</button>
            </form>
          </>
        );
      case "detail":
        return (
          <>
            <h2>{e.title}</h2>
            <Badge value={e.status} />
            <p>{e.description}</p>
            <p>
              {dateLabel(e.date)} · {e.place}
            </p>
            <p>{e.capacity - count(e.id)} places disponibles · Gratuit</p>
            {role === "participant" && (
              <button className="primary" onClick={() => reserve(e)}>
                Réserver
              </button>
            )}
          </>
        );
      case "edit":
        return (
          <>
            <h2>Modifier l’événement</h2>
            <EventForm
              event={e}
              categories={db.categories}
              onSave={(d) => saveEvent(d, e)}
              onCancel={() => setModal(null)}
            />
          </>
        );
      case "cancelEvent":
        return (
          <>
            <h2>Annuler l’événement ?</h2>
            <p>Les réservations confirmées seront également annulées.</p>
            <button
              className="danger"
              onClick={() =>
                updateEvent(e.id, { status: "annulé" }, "Événement annulé")
              }
            >
              Confirmer l’annulation
            </button>
          </>
        );
      case "cancelBooking":
        return (
          <>
            <h2>Annuler la réservation ?</h2>
            <button
              className="danger"
              onClick={() => cancelBooking(modal.booking)}
            >
              Confirmer l’annulation
            </button>
          </>
        );
      case "deleteUser":
        return (
          <>
            <h2>Supprimer {modal.target.name} ?</h2>
            <button
              className="danger"
              onClick={() =>
                change(
                  (d) => ({
                    ...d,
                    users: d.users.filter((u) => u.id !== modal.target.id),
                  }),
                  "Utilisateur supprimé",
                )
              }
            >
              Confirmer
            </button>
          </>
        );
      case "editUser":
        return (
          <>
            <h2>Modifier l’utilisateur</h2>
            <form
              className="form-grid"
              onSubmit={(ev) => {
                ev.preventDefault();
                let f = Object.fromEntries(new FormData(ev.currentTarget));
                if (
                  db.users.some(
                    (u) =>
                      u.id !== modal.target.id &&
                      u.email.toLowerCase() === f.email.toLowerCase(),
                  )
                ) {
                  setToast("Adresse déjà utilisée");
                  return;
                }
                change(
                  (d) => ({
                    ...d,
                    users: d.users.map((u) =>
                      u.id === modal.target.id ? { ...u, ...f } : u,
                    ),
                  }),
                  "Utilisateur modifié",
                );
              }}
            >
              <label className="wide">
                Nom
                <input name="name" defaultValue={modal.target.name} required />
              </label>
              <label className="wide">
                Email
                <input
                  name="email"
                  type="email"
                  defaultValue={modal.target.email}
                  required
                />
              </label>
              <button className="primary wide">Enregistrer</button>
            </form>
          </>
        );
      case "renameCategory":
        return (
          <>
            <h2>Modifier la catégorie</h2>
            <form
              className="inline-form"
              onSubmit={(ev) => {
                ev.preventDefault();
                let n = new FormData(ev.currentTarget).get("name").trim();
                if (
                  !n ||
                  db.categories.some(
                    (c) =>
                      c !== modal.name && c.toLowerCase() === n.toLowerCase(),
                  )
                ) {
                  setToast("Nom invalide ou déjà utilisé");
                  return;
                }
                change(
                  (d) => ({
                    ...d,
                    categories: d.categories.map((c) =>
                      c === modal.name ? n : c,
                    ),
                    events: d.events.map((e) =>
                      e.category === modal.name ? { ...e, category: n } : e,
                    ),
                  }),
                  "Catégorie modifiée",
                );
              }}
            >
              <input name="name" defaultValue={modal.name} required />
              <button className="primary">Enregistrer</button>
            </form>
          </>
        );
      default:
        return null;
    }
  }
  const allowed = role
    ? [...menus[role].map((m) => m[0]), "profile"]
    : ["events"];
  const content = !role ? (
    catalog()
  ) : !allowed.includes(page) || page === "dashboard" ? (
    dashboard()
  ) : page === "events" ? (
    catalog()
  ) : page === "create" ? (
    <section className="panel">
      <h1>Créer un événement</h1>
      <EventForm
        categories={db.categories}
        onSave={saveEvent}
        onCancel={() => go("events")}
      />
    </section>
  ) : page === "validation" ? (
    validation()
  ) : page === "users" ? (
    users()
  ) : page === "categories" ? (
    categories()
  ) : ["reservations", "participants", "tickets"].includes(page) ? (
    reservationPage()
  ) : page === "stats" ? (
    stats()
  ) : (
    profile()
  );
  return (
    <div className="app">
      {role && (
        <>
          <aside className={"sidebar " + (mobile ? "open" : "")}>
            <Logo />
            <div className="menu-label">MENU PRINCIPAL</div>
            <nav>
              {menus[role].map(([id, label, icon]) => (
                <button
                  key={id}
                  className={"nav " + (page === id ? "selected" : "")}
                  onClick={() => go(id)}
                >
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
            </nav>
            <div className="menu-label">PARAMÈTRES</div>
            <nav>
              <button
                className={"nav " + (page === "profile" ? "selected" : "")}
                onClick={() => go("profile")}
              >
                <Icon name="user" />
                Mon profil
              </button>
              <button
                className="nav"
                onClick={() => {
                  setUserId("");
                  go("events");
                }}
              >
                <Icon name="logout" />
                Déconnexion
              </button>
            </nav>
            <div className="sidebar-foot">Dream Event · Prototype</div>
          </aside>
          {mobile && (
            <button
              className="scrim"
              aria-label="Fermer le menu"
              onClick={() => setMobile(false)}
            />
          )}
        </>
      )}
      <main className={role ? "main" : "public-main"}>
        <header className="topbar">
          {role ? (
            <button
              className="mobile-toggle"
              aria-label="Ouvrir le menu"
              onClick={() => setMobile(!mobile)}
            >
              <Icon name="menu" />
            </button>
          ) : (
            <Logo />
          )}
          <label className="search">
            <Icon name="search" />
            <input
              placeholder="Rechercher..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="top-right">
            {role ? (
              <>
                <button
                  className="icon-button"
                  aria-label="Notifications"
                  onClick={() =>
                    setToast("Prototype : aucune nouvelle notification")
                  }
                >
                  <Icon name="bell" />
                </button>
                <button
                  className="identity"
                  onClick={() => setModal({ type: "login" })}
                  title="Changer de compte démo"
                >
                  <span className="avatar">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                  <span>
                    <strong>{user.name}</strong>
                    <small>{roles[role]}</small>
                  </span>
                </button>
              </>
            ) : (
              <button
                className="primary"
                onClick={() => setModal({ type: "login" })}
              >
                Connexion
              </button>
            )}
          </div>
        </header>
        {content}
        <footer>
          Dream Event — Interface de démonstration, données locales uniquement.
        </footer>
      </main>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Fenêtre Dream Event"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Fermer"
              onClick={() => setModal(null)}
            >
              ×
            </button>
            {modalContent()}
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" />
          {toast}
        </div>
      )}
    </div>
  );
}
