import {
  ATTENDANCE_VALUES,
  CAR_VALUES,
  DIETARY_VALUES,
  EXPORT_FILENAME,
  NAVETTA_VALUES
} from "./constants.js";

export function adminPageHtml() {
  const optionValues = JSON.stringify({
    attendance: ATTENDANCE_VALUES,
    dietary: DIETARY_VALUES,
    car: CAR_VALUES,
    navetta: NAVETTA_VALUES
  });
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="referrer" content="no-referrer" />
  <title>Conferme RSVP — area riservata</title>
  <style>
    :root {
      --bg: #faf7f2;
      --ink: #3c2f2a;
      --muted: #6b5a52;
      --line: rgba(90, 62, 48, 0.18);
      --card: #fffdf9;
      --accent: #8a4b3a;
      --accent-hover: #6f3b2e;
      --danger: #9b2c2c;
      --danger-bg: #fdecec;
      --ok: #2f6b4f;
      --focus: #1d4f91;
      --shadow: 0 10px 30px rgba(60, 47, 42, 0.08);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
      min-height: 100vh;
    }
    .wrap { width: min(1120px, 94%); margin: 0 auto; padding: 2rem 0 3.5rem; }
    header h1 { font-size: clamp(1.6rem, 3vw, 2.1rem); margin: 0 0 0.35rem; font-weight: 600; }
    .lead { color: var(--muted); margin: 0 0 1.5rem; max-width: 42rem; }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 16px;
      box-shadow: var(--shadow);
      padding: 1.25rem 1.3rem;
    }
    label { display: block; font-weight: 600; margin-bottom: 0.35rem; }
    input[type="password"] {
      width: min(100%, 28rem);
      padding: 0.7rem 0.8rem;
      border: 1px solid var(--line);
      border-radius: 10px;
      font: inherit;
      background: #fff;
    }
    input:focus, button:focus-visible {
      outline: 3px solid color-mix(in srgb, var(--focus) 45%, white);
      outline-offset: 2px;
    }
    .row-actions, .toolbar, .login-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.7rem;
      align-items: center;
      margin-top: 0.9rem;
    }
    button, .btn {
      font: inherit;
      border: 0;
      border-radius: 999px;
      padding: 0.55rem 1.05rem;
      cursor: pointer;
      background: var(--accent);
      color: #fff;
    }
    button:hover, .btn:hover { background: var(--accent-hover); }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-outline, button.btn-outline {
      background: transparent;
      color: var(--ink);
      border: 1px solid var(--line);
    }
    .btn-outline:hover { background: rgba(138, 75, 58, 0.08); }
    .btn-danger, button.btn-danger {
      background: var(--danger-bg);
      color: var(--danger);
      border: 1px solid color-mix(in srgb, var(--danger) 25%, white);
    }
    .btn-danger:hover { background: #f8d6d6; }
    .status { min-height: 1.4em; margin: 0.8rem 0 0; color: var(--muted); }
    .status.error { color: var(--danger); }
    .status.ok { color: var(--ok); }
    .hidden { display: none !important; }
    .table-wrap { overflow-x: auto; margin-top: 1rem; -webkit-overflow-scrolling: touch; }
    table { width: 100%; border-collapse: collapse; min-width: 64rem; }
    th, td {
      text-align: left;
      vertical-align: top;
      padding: 0.65rem 0.55rem;
      border-bottom: 1px solid var(--line);
      font-size: 0.95rem;
    }
    th { font-size: 0.82rem; letter-spacing: 0.02em; text-transform: uppercase; color: var(--muted); }
    td.notes { max-width: 16rem; }
    .count { color: var(--muted); margin: 0; }
    dialog {
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 1.3rem 1.4rem;
      max-width: 28rem;
      width: calc(100% - 2rem);
      background: var(--card);
      color: var(--ink);
    }
    dialog::backdrop { background: rgba(40, 28, 24, 0.45); }
    dialog h2 { margin: 0 0 0.5rem; font-size: 1.2rem; }
    dialog p { margin: 0 0 1rem; color: var(--muted); }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem 1rem;
    }
    .field { min-width: 0; }
    .field-wide { grid-column: 1 / -1; }
    .field label { font-size: 0.9rem; }
    .field input, .field select, .field textarea {
      width: 100%;
      padding: 0.55rem 0.6rem;
      border: 1px solid var(--line);
      border-radius: 10px;
      font: inherit;
      background: #fff;
      color: var(--ink);
    }
    .field textarea { resize: vertical; }
    .hint { font-size: 0.85rem; color: var(--muted); margin: 0.7rem 0 0; }
    #editDialog { max-width: 40rem; }
    td.actions { white-space: nowrap; }
    td.actions button + button { margin-left: 0.4rem; }
    @media (max-width: 620px) {
      .form-grid { grid-template-columns: 1fr; }
    }
    .sr-only {
      position: absolute;
      width: 1px; height: 1px;
      padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0);
      white-space: nowrap; border: 0;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Conferme RSVP</h1>
      <p class="lead">Area riservata per consultare, modificare, scaricare ed eliminare le conferme del matrimonio. Il codice di accesso resta solo su questo dispositivo, per la durata della sessione.</p>
    </header>

    <section class="card" id="loginCard">
      <form id="loginForm" novalidate>
        <label for="accessCode">Codice di accesso</label>
        <input id="accessCode" name="accessCode" type="password" autocomplete="off" spellcheck="false" required />
        <div class="login-actions">
          <button type="submit">Accedi</button>
        </div>
      </form>
      <p class="status" id="loginStatus" role="status" aria-live="polite"></p>
    </section>

    <section class="card hidden" id="panel" hidden>
      <div class="toolbar">
        <p class="count" id="countLabel">Nessuna conferma caricata.</p>
        <button type="button" id="btnDownload" class="btn-outline">Scarica Excel</button>
        <button type="button" id="btnReload" class="btn-outline">Aggiorna elenco</button>
        <button type="button" id="btnLogout" class="btn-outline">Esci</button>
      </div>
      <p class="status" id="panelStatus" role="status" aria-live="polite"></p>
      <div class="table-wrap">
        <table>
          <caption class="sr-only">Elenco delle conferme RSVP</caption>
          <thead>
            <tr>
              <th scope="col">Data e ora</th>
              <th scope="col">Nome</th>
              <th scope="col">Presenza</th>
              <th scope="col">Adulti</th>
              <th scope="col">Bambini</th>
              <th scope="col">Età bambini</th>
              <th scope="col">Menu</th>
              <th scope="col">Allergie</th>
              <th scope="col">Auto</th>
              <th scope="col">Navetta</th>
              <th scope="col">Note</th>
              <th scope="col">Azioni</th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
      </div>
    </section>
  </div>

  <dialog id="confirmDialog" aria-labelledby="confirmTitle" aria-describedby="confirmText">
    <h2 id="confirmTitle">Eliminare questa conferma?</h2>
    <p id="confirmText">L'operazione non si può annullare. La conferma sarà tolta dall'elenco e dal file Excel.</p>
    <div class="row-actions">
      <button type="button" class="btn-danger" id="confirmDelete">Elimina</button>
      <button type="button" class="btn-outline" id="confirmCancel">Annulla</button>
    </div>
  </dialog>

  <dialog id="editDialog" aria-labelledby="editTitle">
    <h2 id="editTitle">Modifica la conferma</h2>
    <form id="editForm">
      <input type="hidden" id="editId" />
      <div class="form-grid">
        <div class="field">
          <label for="editGuestName">Nome</label>
          <input id="editGuestName" name="guestName" type="text" maxlength="200" required />
        </div>
        <div class="field">
          <label for="editEmail">Email</label>
          <input id="editEmail" name="email" type="email" maxlength="254" />
        </div>
        <div class="field">
          <label for="editAttendance">Presenza</label>
          <select id="editAttendance" name="attendance"></select>
        </div>
        <div class="field">
          <label for="editAdults">Adulti</label>
          <input id="editAdults" name="adults" type="number" min="1" max="6" inputmode="numeric" />
        </div>
        <div class="field">
          <label for="editChildren">Bambini</label>
          <input id="editChildren" name="children" type="number" min="0" max="4" inputmode="numeric" />
        </div>
        <div class="field">
          <label for="editChildrenAges">Età bambini</label>
          <input id="editChildrenAges" name="childrenAges" type="text" maxlength="300" placeholder="Es. 4 anni, 8 anni" />
        </div>
        <div class="field">
          <label for="editDietary">Menu</label>
          <select id="editDietary" name="dietary"></select>
        </div>
        <div class="field">
          <label for="editAllergies">Allergie o intolleranze</label>
          <input id="editAllergies" name="allergies" type="text" maxlength="300" />
        </div>
        <div class="field">
          <label for="editCar">Auto</label>
          <select id="editCar" name="car"></select>
        </div>
        <div class="field">
          <label for="editNavetta">Navetta</label>
          <select id="editNavetta" name="navetta"></select>
        </div>
        <div class="field field-wide">
          <label for="editNotes">Note</label>
          <textarea id="editNotes" name="notes" rows="3" maxlength="2000"></textarea>
        </div>
      </div>
      <p class="hint">Con «No, purtroppo non potrò» i campi del ricevimento vengono svuotati al salvataggio.</p>
      <p class="status" id="editStatus" role="status" aria-live="polite"></p>
      <div class="row-actions">
        <button type="submit" id="editSave">Salva modifiche</button>
        <button type="button" class="btn-outline" id="editCancel">Annulla</button>
      </div>
    </form>
  </dialog>

  <script>
    (function () {
      const STORAGE_KEY = "rsvp_admin_token";
      const loginCard = document.getElementById("loginCard");
      const loginForm = document.getElementById("loginForm");
      const accessCode = document.getElementById("accessCode");
      const loginStatus = document.getElementById("loginStatus");
      const panel = document.getElementById("panel");
      const panelStatus = document.getElementById("panelStatus");
      const rows = document.getElementById("rows");
      const countLabel = document.getElementById("countLabel");
      const dialog = document.getElementById("confirmDialog");
      const confirmText = document.getElementById("confirmText");
      const OPTIONS = ${optionValues};
      const editDialog = document.getElementById("editDialog");
      const editForm = document.getElementById("editForm");
      const editId = document.getElementById("editId");
      const editGuestName = document.getElementById("editGuestName");
      const editEmail = document.getElementById("editEmail");
      const editAttendance = document.getElementById("editAttendance");
      const editAdults = document.getElementById("editAdults");
      const editChildren = document.getElementById("editChildren");
      const editChildrenAges = document.getElementById("editChildrenAges");
      const editDietary = document.getElementById("editDietary");
      const editAllergies = document.getElementById("editAllergies");
      const editCar = document.getElementById("editCar");
      const editNavetta = document.getElementById("editNavetta");
      const editNotes = document.getElementById("editNotes");
      const editStatus = document.getElementById("editStatus");
      const editSave = document.getElementById("editSave");
      let pendingDeleteId = "";
      let pendingDeleteName = "";

      function token() {
        try { return sessionStorage.getItem(STORAGE_KEY) || ""; }
        catch { return ""; }
      }

      function saveToken(value) {
        try { sessionStorage.setItem(STORAGE_KEY, value); }
        catch { /* sessione non disponibile */ }
      }

      function clearToken() {
        try { sessionStorage.removeItem(STORAGE_KEY); }
        catch { /* ignore */ }
      }

      function setStatus(el, message, kind) {
        el.textContent = message || "";
        el.classList.remove("error", "ok");
        if (kind) el.classList.add(kind);
      }

      function formatDate(value) {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return String(value);
        return date.toLocaleString("it-IT", { timeZone: "Europe/Rome" });
      }

      function textCell(value) {
        const td = document.createElement("td");
        td.textContent = value || "—";
        return td;
      }

      function fillSelect(select, values, allowEmpty) {
        select.replaceChildren();
        if (allowEmpty) {
          const empty = document.createElement("option");
          empty.value = "";
          empty.textContent = "—";
          select.append(empty);
        }
        for (const value of values) {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = value;
          select.append(option);
        }
      }

      async function api(url, options) {
        const code = token();
        const res = await fetch(url, Object.assign({ cache: "no-store" }, options, {
          headers: Object.assign({
            Accept: "application/json",
            Authorization: "Bearer " + code
          }, (options && options.headers) || {})
        }));
        return res;
      }

      function showPanel(on) {
        loginCard.classList.toggle("hidden", on);
        loginCard.hidden = on;
        panel.classList.toggle("hidden", !on);
        panel.hidden = !on;
      }

      function render(records) {
        rows.replaceChildren();
        const list = Array.isArray(records) ? records : [];
        const n = list.length;
        countLabel.textContent = n === 0
          ? "Nessuna conferma al momento."
          : (n === 1 ? "1 conferma." : n + " conferme.");
        if (!n) return;
        for (const record of list) {
          const tr = document.createElement("tr");
          tr.append(
            textCell(formatDate(record.receivedAt)),
            textCell(record.guestName),
            textCell(record.attendance),
            textCell(record.adults),
            textCell(record.children),
            textCell(record.childrenAges),
            textCell(record.dietary),
            textCell(record.allergies),
            textCell(record.car),
            textCell(record.navetta)
          );
          const notes = textCell(record.notes);
          notes.className = "notes";
          tr.append(notes);
          const actions = document.createElement("td");
          actions.className = "actions";
          const edit = document.createElement("button");
          edit.type = "button";
          edit.className = "btn-outline";
          edit.textContent = "Modifica";
          edit.disabled = !record.id;
          edit.setAttribute("aria-label", "Modifica la conferma di " + (record.guestName || "questo ospite"));
          edit.addEventListener("click", function () {
            openEdit(record);
          });
          const del = document.createElement("button");
          del.type = "button";
          del.className = "btn-danger";
          del.textContent = "Elimina";
          del.setAttribute("aria-label", "Elimina la conferma di " + (record.guestName || "questo ospite"));
          del.addEventListener("click", function () {
            pendingDeleteId = record.id || "";
            pendingDeleteName = record.guestName || "questa conferma";
            confirmText.textContent = "Stai per eliminare la conferma di «" + pendingDeleteName + "». L'operazione non si può annullare.";
            if (typeof dialog.showModal === "function") dialog.showModal();
            else if (window.confirm("Eliminare la conferma di " + pendingDeleteName + "?")) {
              removePending();
            }
          });
          actions.append(edit, del);
          tr.append(actions);
          rows.append(tr);
        }
      }

      function openEdit(record) {
        editId.value = record.id || "";
        editGuestName.value = record.guestName || "";
        editEmail.value = record.email || "";
        editAttendance.value = record.attendance || "";
        editAdults.value = record.adults || "";
        editChildren.value = record.children || "";
        editChildrenAges.value = record.childrenAges || "";
        editDietary.value = record.dietary || "";
        editAllergies.value = record.allergies === "Nessuna" ? "" : (record.allergies || "");
        editCar.value = record.car || "";
        editNavetta.value = record.navetta || "";
        editNotes.value = record.notes || "";
        setStatus(editStatus, "", null);
        if (typeof editDialog.showModal === "function") editDialog.showModal();
        editGuestName.focus();
      }

      async function loadList() {
        setStatus(panelStatus, "Caricamento in corso...", null);
        const res = await api("/api/rsvp-admin");
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        if (res.status === 401) {
          clearToken();
          showPanel(false);
          setStatus(loginStatus, "Codice non valido o scaduto. Inseritelo di nuovo.", "error");
          accessCode.focus();
          return false;
        }
        if (!res.ok) {
          setStatus(panelStatus, data.error || "Non è stato possibile caricare le conferme.", "error");
          return false;
        }
        render(data.records || []);
        setStatus(panelStatus, "", null);
        return true;
      }

      async function removePending() {
        if (!pendingDeleteId) return;
        setStatus(panelStatus, "Eliminazione in corso...", null);
        const res = await api("/api/rsvp-admin?id=" + encodeURIComponent(pendingDeleteId), { method: "DELETE" });
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        pendingDeleteId = "";
        if (!res.ok) {
          setStatus(panelStatus, data.error || "Eliminazione non riuscita.", "error");
          return;
        }
        render(data.records || []);
        setStatus(panelStatus, "Conferma eliminata.", "ok");
      }

      async function saveEdit(event) {
        event.preventDefault();
        const id = editId.value;
        if (!id) return;
        const payload = {
          guestName: editGuestName.value.trim(),
          email: editEmail.value.trim(),
          attendance: editAttendance.value,
          adults: editAdults.value === "" ? "" : Number(editAdults.value),
          children: editChildren.value === "" ? "" : Number(editChildren.value),
          childrenAges: editChildrenAges.value.trim(),
          dietary: editDietary.value,
          allergies: editAllergies.value.trim(),
          car: editCar.value,
          navetta: editNavetta.value,
          notes: editNotes.value.trim()
        };
        setStatus(editStatus, "Salvataggio in corso...", null);
        editSave.disabled = true;
        let res;
        try {
          res = await api("/api/rsvp-admin?id=" + encodeURIComponent(id), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        } catch {
          editSave.disabled = false;
          setStatus(editStatus, "Modifica non riuscita. Riprovate.", "error");
          return;
        }
        editSave.disabled = false;
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        if (res.status === 401) {
          clearToken();
          editDialog.close();
          showPanel(false);
          setStatus(loginStatus, "Codice non valido o scaduto. Inseritelo di nuovo.", "error");
          accessCode.focus();
          return;
        }
        if (!res.ok) {
          setStatus(editStatus, data.error || "Modifica non riuscita.", "error");
          return;
        }
        render(data.records || []);
        editDialog.close();
        setStatus(panelStatus, "Conferma aggiornata.", "ok");
      }

      loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const value = (accessCode.value || "").trim();
        if (!value) {
          setStatus(loginStatus, "Inserite il codice di accesso.", "error");
          accessCode.focus();
          return;
        }
        saveToken(value);
        accessCode.value = "";
        setStatus(loginStatus, "Verifica in corso...", null);
        const ok = await loadList();
        if (ok) {
          showPanel(true);
          setStatus(loginStatus, "", null);
        }
      });

      document.getElementById("btnReload").addEventListener("click", function () {
        loadList();
      });

      document.getElementById("btnLogout").addEventListener("click", function () {
        clearToken();
        render([]);
        showPanel(false);
        setStatus(loginStatus, "Sessione chiusa.", "ok");
        accessCode.focus();
      });

      document.getElementById("btnDownload").addEventListener("click", async function () {
        setStatus(panelStatus, "Preparazione del file Excel...", null);
        try {
          const res = await fetch("/api/rsvp-export", {
            cache: "no-store",
            headers: { Authorization: "Bearer " + token() }
          });
          if (res.status === 401) {
            clearToken();
            showPanel(false);
            setStatus(loginStatus, "Codice non valido. Inseritelo di nuovo.", "error");
            return;
          }
          if (res.status === 404) {
            setStatus(panelStatus, "Nessun file Excel disponibile al momento.", "error");
            return;
          }
          if (!res.ok) {
            setStatus(panelStatus, "Non è stato possibile scaricare il file.", "error");
            return;
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "${EXPORT_FILENAME}";
          document.body.append(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          setStatus(panelStatus, "Download avviato.", "ok");
        } catch {
          setStatus(panelStatus, "Non è stato possibile scaricare il file.", "error");
        }
      });

      document.getElementById("confirmCancel").addEventListener("click", function () {
        pendingDeleteId = "";
        if (dialog.open) dialog.close();
      });
      document.getElementById("confirmDelete").addEventListener("click", function () {
        if (dialog.open) dialog.close();
        removePending();
      });

      fillSelect(editAttendance, OPTIONS.attendance, false);
      fillSelect(editDietary, OPTIONS.dietary, true);
      fillSelect(editCar, OPTIONS.car, true);
      fillSelect(editNavetta, OPTIONS.navetta, true);
      editForm.addEventListener("submit", saveEdit);
      document.getElementById("editCancel").addEventListener("click", function () {
        if (editDialog.open) editDialog.close();
      });

      if (token()) {
        showPanel(true);
        loadList();
      }
    })();
  </script>
</body>
</html>`;
}
