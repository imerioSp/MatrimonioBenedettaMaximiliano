/**
 * Modulo RSVP: validazione, riepilogo, invio opzionale alla funzione Vercel
 * (CONFIG.rsvpEndpoint) o a Formspree, e pulsanti WhatsApp/Email.
 * Se rsvpEndpoint è vuoto, il comportamento resta quello attuale.
 */
function initRsvpForm() {
  const form = document.getElementById("rsvpForm");
  if (!form) return;

  const attendanceRadios = form.querySelectorAll('input[name="attendance"]');
  const attendanceDetails = document.getElementById("attendanceDetails");
  const childrenCount = document.getElementById("childrenCount");
  const childrenAgesWrap = document.getElementById("childrenAgesWrap");
  const childrenAgesGrid = document.getElementById("childrenAgesGrid");
  const statusEl = document.getElementById("formStatus");
  const resultBox = document.getElementById("rsvpResult");
  const summaryPreview = document.getElementById("summaryPreview");
  const btnWA = document.getElementById("btnSendWhatsApp");
  const btnEmail = document.getElementById("btnSendEmail");
  const btnCopy = document.getElementById("btnCopySummary");
  const submitBtn = form.querySelector('button[type="submit"]');
  const guestNameEl = document.getElementById("guestName");
  const nameError = document.getElementById("nomeErrore");
  const resultTitle = resultBox ? resultBox.querySelector("h3") : null;
  let confirmed = false;

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function showNameError(message) {
    if (guestNameEl) guestNameEl.setAttribute("aria-invalid", "true");
    if (nameError) {
      nameError.textContent = message;
      nameError.classList.remove("hidden");
    }
  }

  function clearNameError() {
    if (guestNameEl) guestNameEl.removeAttribute("aria-invalid");
    if (nameError) {
      nameError.textContent = "";
      nameError.classList.add("hidden");
    }
  }

  if (guestNameEl) {
    guestNameEl.addEventListener("input", () => {
      if (guestNameEl.value.trim()) clearNameError();
    });
  }

  attendanceRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      const checked = form.querySelector('input[name="attendance"]:checked');
      const attending = checked ? checked.value.startsWith("Sì") : false;
      if (attendanceDetails) {
        attendanceDetails.classList.toggle("hidden", !attending);
      }
    });
  });

  const adultsCountEl = document.getElementById("adultsCount");
  const mixedMenuHint = document.getElementById("mixedMenuHint");

  function updateMixedMenuHint() {
    if (!mixedMenuHint) return;
    const adults = parseInt(adultsCountEl?.value, 10) || 0;
    if (adults > 1) {
      mixedMenuHint.textContent = `Avete indicato ${adults} adulti: se hanno menu diversi, scegliete «Specifica nelle note» e scrivete chi mangia cosa.`;
      mixedMenuHint.classList.remove("hidden");
    } else {
      mixedMenuHint.textContent = "";
      mixedMenuHint.classList.add("hidden");
    }
  }

  if (adultsCountEl) {
    adultsCountEl.addEventListener("change", updateMixedMenuHint);
    updateMixedMenuHint();
  }

  if (childrenCount && childrenAgesGrid && childrenAgesWrap) {
    childrenCount.addEventListener("change", () => {
      const count = parseInt(childrenCount.value, 10) || 0;
      childrenAgesGrid.innerHTML = "";
      childrenAgesWrap.classList.toggle("hidden", count === 0);

      for (let i = 1; i <= count; i++) {
        const input = document.createElement("input");
        input.type = "text";
        input.name = "childAge_" + i;
        input.id = "childAge_" + i;
        input.placeholder = `Età bambino ${i} (es. 4 anni)`;
        input.setAttribute("aria-label", `Età del bambino ${i}`);
        childrenAgesGrid.appendChild(input);
      }
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (confirmed) return;
    setStatus("");

    const guestName = guestNameEl ? guestNameEl.value.trim() : "";
    if (!guestName) {
      showNameError("Per favore inserite nome e cognome.");
      if (guestNameEl) guestNameEl.focus();
      return;
    }
    clearNameError();

    const checkedAttendance = form.querySelector('input[name="attendance"]:checked');
    if (!checkedAttendance) {
      setStatus("Selezionate se parteciperete o meno.");
      const firstRadio = form.querySelector('input[name="attendance"]');
      if (firstRadio) firstRadio.focus();
      return;
    }

    const attendance = checkedAttendance.value;
    const attending = attendance.startsWith("Sì");
    const adultsEl = document.getElementById("adultsCount");
    const adults = adultsEl ? adultsEl.value : "";
    if (attending && !adults) {
      setStatus("Indicate quante persone parteciperanno (adulti).");
      if (adultsEl) adultsEl.focus();
      return;
    }
    const children = parseInt(childrenCount?.value, 10) || 0;
    const ageInputs = childrenAgesGrid
      ? Array.from(childrenAgesGrid.querySelectorAll("input"))
      : [];
    const ages = ageInputs
      .map((el, idx) => (el.value.trim() ? `Bambino ${idx + 1}: ${el.value.trim()}` : null))
      .filter(Boolean);
    const dietary = document.getElementById("dietary")?.value || "";
    const allergies = document.getElementById("allergies")?.value.trim() || "Nessuna";
    const car = document.getElementById("car")?.value || "";
    const navetta = document.getElementById("navetta")?.value || "";
    const notes = document.getElementById("notes")?.value.trim() || "";
    const honeypot = form.querySelector('input[name="website"]')?.value || "";

    const lines = [
      "RSVP Matrimonio Benedetta & Maximiliano (31 maggio 2027)",
      "--------------------------------------------------",
      `Ospite/i: ${guestName}`,
      `Presenza: ${attendance}`
    ];

    if (attending) {
      lines.push(`Adulti: ${adults}`);
      lines.push(`Bambini: ${children}${ages.length ? " (" + ages.join(", ") + ")" : ""}`);
      lines.push(`Menu: ${dietary}`);
      lines.push(`Allergie/Intolleranze: ${allergies}`);
      if (car) lines.push(`Auto: ${car}`);
      if (navetta) lines.push(`Navetta: ${navetta}`);
    }

    if (notes) {
      lines.push(`Note/Messaggio: ${notes}`);
    }

    const messageText = lines.join("\n");

    if (summaryPreview) summaryPreview.textContent = messageText;

    const waNumber =
      typeof CONFIG !== "undefined" ? String(CONFIG.whatsappNumber || "").trim() : "";
    const emailAddress =
      typeof CONFIG !== "undefined" ? String(CONFIG.emailAddress || "").trim() : "";

    if (btnWA) {
      if (waNumber) {
        btnWA.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(messageText)}`;
        btnWA.classList.remove("hidden");
      } else {
        btnWA.classList.add("hidden");
      }
    }
    if (btnEmail) {
      if (emailAddress) {
        btnEmail.href = `mailto:${emailAddress}?subject=${encodeURIComponent("RSVP Matrimonio - " + guestName)}&body=${encodeURIComponent(messageText)}`;
        btnEmail.classList.remove("hidden");
      } else {
        btnEmail.classList.add("hidden");
      }
    }

    const rsvpEndpoint =
      typeof CONFIG !== "undefined" && CONFIG.rsvpEndpoint
        ? String(CONFIG.rsvpEndpoint).trim()
        : "";

    let outcome = "local";

    if (rsvpEndpoint) {
      const payload = {
        guestName,
        attendance,
        notes,
        website: honeypot
      };
      if (attending) {
        payload.adults = Number(adults);
        payload.children = children;
        payload.dietary = dietary;
        payload.allergies = allergies;
        payload.car = car;
        payload.navetta = navetta;
        ageInputs.forEach((el, idx) => {
          payload["childAge_" + (idx + 1)] = el.value.trim();
        });
      }

      if (submitBtn) submitBtn.disabled = true;
      setStatus("Invio in corso...");
      try {
        const res = await fetch(rsvpEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload)
        });
        let data = {};
        try {
          data = await res.json();
        } catch {
          data = {};
        }
        if (res.ok && data.ok !== false) {
          outcome = "sent";
          setStatus(data.message || "Grazie, la vostra conferma è stata registrata.");
        } else {
          outcome = "failed";
          setStatus(
            data.error || "Non è stato possibile inviare la conferma. Riprovate tra poco."
          );
        }
      } catch {
        outcome = "failed";
        setStatus(
          "Non è stato possibile inviare la conferma. Controllate la connessione e riprovate."
        );
      } finally {
        if (outcome !== "sent" && submitBtn) submitBtn.disabled = false;
      }
    } else if (typeof CONFIG !== "undefined" && CONFIG.formspreeEndpoint) {
      setStatus("Invio automatico in corso...");
      try {
        const res = await fetch(CONFIG.formspreeEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            guestName,
            attendance,
            adults: attending ? adults : 0,
            children: attending ? children : 0,
            childrenAges: ages.join(", "),
            dietary: attending ? dietary : "-",
            allergies: attending ? allergies : "-",
            car: attending ? car : "-",
            navetta: attending ? navetta : "-",
            notes
          })
        });
        outcome = res.ok ? "sent" : "failed";
        setStatus(
          res.ok
            ? "Conferma registrata automaticamente! Puoi comunque inviarla anche su WhatsApp."
            : "Usa uno dei pulsanti qui sotto per inviare la conferma."
        );
      } catch {
        outcome = "failed";
        setStatus("Usa uno dei pulsanti qui sotto per inviare la conferma.");
      }
    }

    if (resultBox) {
      const badge = resultBox.querySelector(".result-badge");
      const intro = resultBox.querySelector(".result-intro");

      if (outcome === "failed") {
        if (resultTitle) resultTitle.textContent = "Invio non riuscito";
        if (badge) badge.textContent = "Da inviare a mano";
        if (intro) {
          intro.textContent =
            "Il riepilogo è qui sotto: copiatelo e inviatelo agli sposi, oppure riprovate tra poco.";
        }
      } else if (outcome === "sent") {
        if (resultTitle) resultTitle.textContent = "Grazie di cuore!";
        if (badge) badge.textContent = "✓ Conferma registrata";
        if (intro) {
          intro.textContent =
            "La vostra conferma è stata inviata agli sposi. Potete comunque copiare il riepilogo con il pulsante qui sotto.";
        }
        if (submitBtn) {
          submitBtn.textContent = "Conferma inviata";
          submitBtn.disabled = true;
        }
        confirmed = true;
        // Il riepilogo è personale: lo tolgo dal browser solo dopo un invio riuscito.
        try {
          localStorage.removeItem("rsvp_benedetta_maximiliano_last");
        } catch (err) {
          // Ignora se storage non disponibile
        }
      } else {
        if (resultTitle) resultTitle.textContent = "Riepilogo pronto";
        if (badge) badge.textContent = "Riepilogo pronto da inviare";
        if (intro) {
          intro.textContent =
            "Copiate il riepilogo qui sotto e inviatelo agli sposi con WhatsApp o email.";
        }
      }

      resultBox.classList.remove("hidden");
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      resultBox.setAttribute("tabindex", "-1");
      resultBox.focus({ preventScroll: true });
    }
  });

  if (btnCopy && summaryPreview) {
    btnCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryPreview.textContent);
        btnCopy.textContent = "Copiato!";
        setTimeout(() => {
          btnCopy.textContent = "Copia testo";
        }, 2000);
      } catch {
        btnCopy.textContent = "Seleziona e copia";
      }
    });
  }
}
