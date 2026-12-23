let notes = [],
  diag = {},
  loginOnly = false;
function notifyUser(msg) {
  notes.unshift([new Date().toLocaleTimeString(), msg]);
  notes = notes.slice(0, 30);
  if (privacy) return;
  let el = document.querySelector("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(el.timer);
  el.timer = setTimeout(() => (el.hidden = true), 3500);
}
function eventPage() {
  return (
    '<article><div class="row"><h2>Local activity</h2>' +
    btn("logFilter", loginOnly ? "All events" : "Login history") +
    "</div><p>Last 250 recorded events on this computer</p><table><thead><tr><th>Time</th><th>Account</th><th>Event</th><th>Target</th></tr></thead><tbody>" +
    (data.events || [])
      .filter((x) => !loginOnly || x.Action.startsWith("login"))
      .map(
        (e) =>
          "<tr>" +
          [e.At, e.Actor, e.Action, e.Subject || "—"]
            .map((x) => "<td>" + esc(x) + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></article>"
  );
}
function preferences() {
  return `<div class="pair"><article><h3>Profile · ${esc(data.name)}</h3><form id="profile"><label>Display name<input name="Name" value="${esc(data.display || "")}" maxlength="64"></label><button class="primary">Save profile</button></form></article>
 <article><h3>Appearance</h3><p>Adjust the theme, table density and map motion.</p><div class="actions density">${btn("theme", document.body.classList.contains("dark") ? "Light mode" : "Dark mode")}${btn("compact", document.body.classList.contains("compact") ? "Comfortable rows" : "Compact rows")}${btn("motion", "Motion · " + (localStorage.motion === "off" ? "off" : "on"))}${btn("collapse", "Toggle sidebar")}</div></article>
 <article><h3>Change password</h3><form id="change"><label>Current password<input type="password" name="Current" required autocomplete="current-password"></label><label>New password<input type="password" name="Password" required minlength="12" autocomplete="new-password"></label><label>Confirm password<input type="password" name="Confirm" required autocomplete="new-password"></label><button>Update password</button></form></article>
 ${layoutPrefs()}<article><h3>Report branding</h3><label>Organization<input id="org" maxlength="60" value="${esc(localStorage["org:" + data.name] || "")}"></label><label>Logo · PNG or JPEG up to 200 KB<input id="badge" type="file" accept="image/png,image/jpeg"></label>${btn("clearBrand", "Reset branding")}<p>Changes are saved on this device.</p></article><article><p>Auto sign-out after 30 minutes without input closes any active capture. Save your work first.</p><h3>Keyboard shortcuts</h3><p>Alt + 1 &nbsp; Dashboard<br>Alt + 2 &nbsp; Packets<br>Alt + 3 &nbsp; Traffic map<br>Alt + 4 &nbsp; CLI<br>Alt + 5 &nbsp; Report</p></article></div>`;
}
function clearPrivate() {
  research.clear(); document.body.classList.remove("lessonScreen");
  training.clear();
  practical.clear();
  reportType9 = "Custom";
  reviewer9 = "";
  analysisTab = "Health";
  newTrace();
  reference = null;
  privacy = false;
  keptID = openedID = "";
  lines = [];
  commands = [];
  cursor = 0;
  notes = [];
  diag = {};
  mapFilter = "All";
  family = "";
  zoom = 100;
  editor = "";
  devices = [];
  rows = [];
  raw = null;
  lastSample = null;
  stream = { State: "Idle" };
  $("#toast").hidden = true;
}
function askCapture() {
  let d = $("#consent");
  d.querySelector("strong").textContent = $("#device").value;
  d.returnValue = "no";
  d.showModal();
  return new Promise((ok) => (d.onclose = () => ok(d.returnValue === "yes")));
}
