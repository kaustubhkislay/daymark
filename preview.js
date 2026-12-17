"use strict";

// The demo lives only in this tab. It has no connection to the Mac app.
const el = id => document.getElementById(id);
const demo = document.querySelector(".demo");
const panel = document.querySelector(".window");
const entry = el("entry");
const filter = el("filter");
const options = el("options");
const formatDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const start = new Date();
let days, notes, offset, isNotes;
const drafts = new Map();

function draftKey() {
  return isNotes ? "notes" : offset;
}
entry.oninput = () => drafts.set(draftKey(), entry.value);

function reset() {
  drafts.clear();
  days = new Map([
    [-1, [{ text: "Book the campsite", done: true }, { text: "Pick up groceries", done: true }]],
    [0, [{ text: "Send the project brief" }, { text: "Pick up coffee beans" },
         { text: "Plan a weekend hike" }, { text: "Morning walk", done: true }]],
    [1, [{ text: "Call Sam about the hike" }]]
  ]);
  notes = [{ text: "Weekend hike ideas" }, { text: "Take the trail by the lake" },
           { text: "Pack a picnic and a camera" }];
  isNotes = false;
  showDate(0);
}

function items() {
  return isNotes ? notes : days.get(offset);
}

function showDate(day) {
  offset = day;
  if (!days.has(day)) days.set(day, []);
  const date = new Date(start);
  date.setDate(start.getDate() + day);
  const dateLabel = el("today").querySelector("time");
  const name = ({ "-1": "Yesterday", 0: "Today", 1: "Tomorrow" })[day];
  el("today").querySelector("strong").textContent = name || formatDate.format(date);
  dateLabel.textContent = day === 0 ? formatDate.format(date) : "";
  dateLabel.hidden = !dateLabel.textContent;
  filter.hidden = true;
  filter.value = "";
  entry.value = drafts.get(draftKey()) || "";
  el("list").scrollTop = 0;
  render();
}

function row(item) {
  const toggle = !isNotes;
  const element = document.createElement(toggle ? "button" : "div");
  element.className = "row";
  if (toggle) {
    element.type = "button";
    element.setAttribute("role", "checkbox");
    element.setAttribute("aria-checked", String(!!item.done));
    element.onclick = () => {
      const list = items();
      list.splice(list.indexOf(item), 1);
      item.done = !item.done;
      list.push(item);
      render(item);
    };
  }
  const mark = document.createElement("span");
  mark.className = "mark";
  mark.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.textContent = item.text;
  element.append(mark, label);
  return element;
}

function render(focusItem) {
  const list = items();
  const query = filter.value.trim().toLowerCase();
  el("open").replaceChildren();
  el("done").replaceChildren();
  panel.classList.toggle("is-notes", isNotes);
  el("notes").setAttribute("aria-pressed", String(isNotes));
  el("todos").setAttribute("aria-pressed", String(!isNotes));
  const prompt = isNotes ? "Add a note" : "Add a task";
  entry.placeholder = prompt + "...";
  entry.setAttribute("aria-label", prompt);
  el("add").hidden = !filter.hidden;
  let visible = 0;
  let focus;
  for (const item of list) {
    if (!item.text.toLowerCase().includes(query)) continue;
    visible++;
    const node = row(item);
    el(item.done ? "done" : "open").append(node);
    if (item === focusItem) focus = node;
  }
  el("empty").hidden = filter.hidden || visible > 0;
  const completed = list.filter(item => item.done).length;
  const progress = el("progress");
  progress.querySelector("i").hidden = isNotes;
  progress.style.setProperty("--completed", 100 * completed / (list.length || 1) + "%");
  progress.querySelector("span").textContent = isNotes ? "All days" : completed + " of " + list.length + " done";
  if (focus) focus.focus({ preventScroll: true });
}

function switchList(notesMode) {
  isNotes = notesMode;
  showDate(offset);
  entry.focus({ preventScroll: true });
}
el("add").onsubmit = event => {
  event.preventDefault();
  const text = entry.value.trim();
  if (!text) return;
  items().push({ text });
  drafts.delete(draftKey());
  entry.value = "";
  render();
  const area = el("list");
  area.scrollTop += Math.max(0, entry.getBoundingClientRect().bottom - area.getBoundingClientRect().bottom + 15);
};
el("previous").onclick = () => showDate(offset - 1);
el("next").onclick = () => showDate(offset + 1);
el("today").onclick = () => showDate(0);
el("todos").onclick = () => switchList(false);
el("notes").onclick = () => switchList(true);
el("switch").onclick = () => switchList(!isNotes);
el("search").onclick = () => {
  filter.hidden = !filter.hidden;
  filter.value = "";
  render();
  if (!filter.hidden) filter.focus();
};
filter.oninput = () => render();

function setMenu(open) {
  options.hidden = !open;
  el("more").setAttribute("aria-expanded", String(open));
}
el("more").onclick = () => setMenu(options.hidden);
el("reset").onclick = () => {
  entry.value = "";
  reset();
  el("more").focus();
};
document.addEventListener("click", event => {
  if (!el("more").contains(event.target)) setMenu(false);
});
function togglePanel() {
  setMenu(false);
  panel.hidden = !panel.hidden;
  el("reopen").hidden = !panel.hidden;
  (panel.hidden ? el("reopen") : (filter.hidden ? entry : filter)).focus({ preventScroll: true });
}
el("hide").onclick = el("reopen").onclick = togglePanel;
el("help").onclick = () => el("shortcuts").showModal();
el("installation").onclick = event => {
  if (!el("install").showModal) return;
  event.preventDefault();
  el("install").showModal();
};
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
});
document.addEventListener("keydown", event => {
  if (document.querySelector("dialog[open]") || event.isComposing) return;
  if (event.code === "Space" && event.ctrlKey && event.altKey) {
    event.preventDefault();
    if (!event.repeat) togglePanel();
  } else if (event.key === "Escape" && !panel.hidden) {
    if (!options.hidden) { setMenu(false); el("more").focus(); }
    else if (!filter.hidden) { el("search").click(); el("search").focus(); }
    else togglePanel();
  } else if (event.key === "Tab" && event.target === entry && !event.shiftKey && !event.altKey && !event.ctrlKey) {
    event.preventDefault();
    // Keep Tab useful in the demo without trapping keyboard navigation.
    switchList(!isNotes);
    el(isNotes ? "notes" : "todos").focus({ preventScroll: true });
  }
});
reset();
