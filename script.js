const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.getElementById("site-nav");
if (menuToggle && siteNav) {
  const setMenu = (open) => {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    siteNav.dataset.open = String(open);
  };
  menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuToggle.focus();
    }
  });
  window.matchMedia("(min-width: 64rem)").addEventListener("change", () => setMenu(false));
}

const header = document.querySelector("[data-header]");
if (header) {
  const updateHeader = () => header.toggleAttribute("data-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

const revealed = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  revealed.forEach((element) => observer.observe(element));
} else {
  revealed.forEach((element) => element.classList.add("is-visible"));
}

const form = document.querySelector("[data-form]");
if (form) {
  const status = form.querySelector('[role="status"]');
  const messages = { name: "Enter your name.", email: "Enter an email like name@example.com." };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    form.querySelectorAll("input[required], textarea[required]").forEach((field) => {
      field.value = field.value.trim();
      const error = document.getElementById(`${field.id}-error`);
      const valid = field.checkValidity();
      field.setAttribute("aria-invalid", String(!valid));
      if (error) {
        error.hidden = valid;
        error.textContent = valid ? "" : messages[field.name] ?? "Fill in this field.";
        if (!valid) field.setAttribute("aria-describedby", error.id);
      }
      if (!valid && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const first = form.elements.namedItem("name")?.value.split(" ")[0];
    if (status) status.textContent = first ? `Thanks, ${first}. Greg reads every message and will reply within a few working days.` : "Thanks. Greg will reply within a few working days.";
    form.reset();
  });
}
const speakingForm = document.querySelector("[data-speaking-form]");
if (speakingForm) {
  const status = speakingForm.querySelector(".speaking-status");
  const submit = speakingForm.querySelector(".speaking-submit");
  speakingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    let firstInvalid = null;
    speakingForm.querySelectorAll("input[required]").forEach((field) => {
      field.value = field.value.trim();
      const valid = field.checkValidity();
      field.setAttribute("aria-invalid", String(!valid));
      if (!valid && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      status.textContent = firstInvalid.type === "email" ? "Please enter a valid email address." : "Please enter your name and email.";
      firstInvalid.focus();
      return;
    }
    submit.disabled = true;
    status.textContent = "Sending...";
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(speakingForm),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || String(result.success) !== "true") throw new Error(result.message || "Request failed");
      const first = speakingForm.elements.namedItem("name").value.split(" ")[0];
      status.textContent = `Thanks, ${first}. Greg will get back to you about your date shortly.`;
      speakingForm.reset();
    } catch (error) {
      status.innerHTML = 'Something went wrong. Please email Greg at <a href="mailto:gregcott@gmail.com">gregcott@gmail.com</a>.';
    } finally {
      submit.disabled = false;
    }
  });
}

const scorecard = document.querySelector("[data-scorecard]");
const scResults = document.querySelector("[data-sc-results]");
let scTaken = false;
const scState = () => {
  if (!scorecard) return null;
  const steps = [...scorecard.querySelectorAll("[data-sc-step]")].map((step, i) => {
    const items = [...step.querySelectorAll("[data-sc-item]")];
    return {
      key: step.dataset.scStep,
      name: step.dataset.scName,
      num: i + 1,
      count: items.filter((box) => box.checked).length,
      gaps: items.filter((box) => !box.checked).map((box) => box.parentElement.textContent.trim()),
    };
  });
  const total = steps.reduce((sum, step) => sum + step.count, 0);
  const min = Math.min(...steps.map((step) => step.count));
  const lowest = steps.filter((step) => step.count === min);
  const lowestNames = lowest.map((step) => step.name);
  const lowestText = lowestNames.length > 1 ? `${lowestNames.slice(0, -1).join(", ")} and ${lowestNames.at(-1)}` : lowestNames[0];
  let meaning;
  if (total <= 12 || min <= 1) meaning = "12 or below, or a step at 0 or 1: that step is likely capping your growth right now. Fix it before you push for more.";
  else if (total >= 20) meaning = "20 to 24: a strong base. Run the cycle every 90 days to stay there.";
  else meaning = "13 to 19: typical for a growing company. Work on your lowest step this quarter.";
  return { steps, total, min, lowest, lowestText, meaning };
};

const scUpdate = () => {
  const state = scState();
  if (!state || !scResults) return;
  state.steps.forEach((step) => {
    const block = scorecard.querySelector(`[data-sc-step="${step.key}"]`);
    block.querySelector("[data-sc-count]").textContent = step.count;
    const row = scResults.querySelector(`[data-sc-row="${step.key}"]`);
    row.querySelector("[data-sc-row-count]").textContent = step.count;
    row.style.setProperty("--sc-fill", `${(step.count / 4) * 100}%`);
    row.toggleAttribute("data-lowest", scTaken && step.count === state.min);
  });
  scResults.querySelector("[data-sc-total]").textContent = state.total;
  const lowestEl = scResults.querySelector("[data-sc-lowest]");
  if (scTaken) {
    scResults.querySelector("[data-sc-meaning]").textContent = state.meaning;
    lowestEl.hidden = false;
    lowestEl.textContent = `Start here: ${state.lowestText} (${state.min} of 4). You don't need to fix all six steps. Pick one move for this quarter.`;
  }
};

if (scorecard) {
  scorecard.addEventListener("change", () => { scTaken = true; scUpdate(); });
  scUpdate();
}

const checklistForm = document.querySelector("[data-checklist-form]");
if (checklistForm) {
  const status = checklistForm.querySelector(".checklist-status");
  const submit = checklistForm.querySelector("button[type=submit]");
  const pdf = "assets/steel-cycle-scorecard.pdf";
  const field = (key) => checklistForm.querySelector(`[data-sc-field="${key}"]`);
  const subject = checklistForm.querySelector("[data-sc-subject]");
  const fillScores = () => {
    const state = scState();
    const taken = Boolean(state && scTaken);
    checklistForm.querySelectorAll("[data-sc-field]").forEach((input) => { if (input.dataset.scField !== "taken") input.disabled = !taken; });
    if (!taken) {
      field("taken").value = "Not taken online";
      subject.value = "New Steel Cycle Scorecard signup";
      return null;
    }
    field("taken").value = "Yes";
    field("total").value = `${state.total} / 24`;
    field("lowest").value = `${state.lowestText} (${state.min} / 4)`;
    field("meaning").value = state.meaning;
    state.steps.forEach((step) => { field(step.key).value = `${step.count} / 4`; });
    field("gaps").value = state.steps
      .filter((step) => step.gaps.length)
      .map((step) => `${step.name}: ${step.gaps.join(" | ")}`)
      .join("\n") || "None. Every statement checked.";
    subject.value = `New Steel Cycle Scorecard signup: ${state.total}/24, lowest step ${state.lowestText}`;
    return state;
  };
  checklistForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    let firstInvalid = null;
    checklistForm.querySelectorAll("input[required]").forEach((input) => {
      input.value = input.value.trim();
      const valid = input.checkValidity();
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) {
      status.textContent = firstInvalid.type === "email" ? "Please enter a valid email address." : "Please enter your first name and email.";
      firstInvalid.focus();
      return;
    }
    const state = fillScores();
    submit.disabled = true;
    status.textContent = "Sending...";
    try {
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { Accept: "application/json" }, body: new FormData(checklistForm) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || String(result.success) !== "true") throw new Error(result.message || "Request failed");
      const first = checklistForm.elements.namedItem("name").value.split(" ")[0].replace(/[<>&"]/g, "");
      const scoreLine = state ? ` You scored ${state.total} of 24, and your lowest step is ${state.lowestText}.` : "";
      status.innerHTML = `Thanks, ${first}.${scoreLine} Your printable scorecard is ready: <a class="checklist-download" href="${pdf}" target="_blank" rel="noopener" download>Download the Steel Cycle Scorecard (PDF)</a>`;
      checklistForm.reset();
      window.open(pdf, "_blank", "noopener");
    } catch (error) {
      status.innerHTML = `Something went wrong sending your details, but you can still <a href="${pdf}" target="_blank" rel="noopener" download>download the scorecard here</a>.`;
    } finally {
      submit.disabled = false;
    }
  });
}

const mobileCta = document.querySelector(".mobile-cta");
if (mobileCta) {
  const hideZones = ["#contact", "#checklist", "#speaking-form"].map((sel) => document.querySelector(sel)).filter(Boolean);
  const update = () => {
    const nearTop = window.scrollY < 400;
    const inZone = hideZones.some((el) => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; });
    mobileCta.toggleAttribute("data-hidden", nearTop || inZone);
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}
