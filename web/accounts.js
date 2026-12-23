// Login history is limited to the existing device audit log.
function loginEvents(name) {
  const uid = data.userIDs?.[name];
  return (data.events || []).filter(
    (e) =>
      uid &&
      e.UID === uid &&
      ["login", "login failed", "logout"].includes(e.Action),
  );
}
function accountRow(n) {
  const last = loginEvents(n).find((e) => e.Action === "login");
  return `<div class="member">
 <div class="row"><strong>${esc(n)}</strong><small>${data.disabled[n] ? "Disabled" : "Active"} · User</small></div>
 <p>Last sign-in · ${last ? esc(localDate(last.At)) : "No retained sign-in"}</p>
 <div class="actions">${btn("logins:" + n, "Login history")}${btn("rename:" + n, "Edit", "link")}${btn("password:" + n, "Reset password", "link")}${btn("grant:" + n, data.grants[n] ? "Revoke capture" : "Allow capture", "link")}${btn("toggle:" + n, data.disabled[n] ? "Enable" : "Disable", "link")}${btn("removeUser:" + n, "Remove user", "removeAccount")}</div></div>`;
}
function accountDialog(name, remove) {
  const uid = data.userIDs?.[name];
  if (!uid || !data.admin) return;
  const dialog = document.createElement("dialog");
  dialog.className = "accountDialog";
  dialog.setAttribute("aria-labelledby", "accountTitle");
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  const history = loginEvents(name);
  const labels = {
    login: "Signed in",
    "login failed": "Failed sign-in",
    logout: "Signed out",
  };
  dialog.innerHTML = remove
    ? `<h2 id="accountTitle">Remove ${esc(name)}?</h2>
 <p>This permanently removes the local account, ends its sessions and stops its active capture. Activity records remain in the device log. To suspend access temporarily, use Disable.</p>
 <form><label>Type <strong>${esc(name)}</strong> to confirm<input required autofocus autocomplete="off" spellcheck="false" maxlength="32"></label>
 <div class="actions"><button type="button">Cancel</button><button class="danger" disabled>Remove user</button></div></form>`
    : `<div class="row"><h2 id="accountTitle">Login history · ${esc(name)}</h2><button type="button" autofocus>Close</button></div>
 <p>Local time · From the latest 250 activity events on this device.</p>
 ${
   history.length
     ? table8(
         ["Date and time", "Username", "Event"],
         history.map((e) => [localDate(e.At), e.Actor, labels[e.Action]]),
       )
     : "<p>No login events retained for this account.</p>"
 }`;
  dialog.querySelector("button").onclick = () => dialog.close();
  if (remove) {
    const input = dialog.querySelector("input");
    input.oninput = () =>
      (dialog.querySelector(".danger").disabled = input.value !== name);
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      if (input.value !== name || busy) return;
      dialog.close();
      run(async () => {
        await api("deleteUser", { ID: name, UID: uid, Name: input.value });
        for (const key of [...settingsKeys(), "org:", "logo:", "privatePDF:"]) {
          if (!["motion", "mini"].includes(key))
            localStorage.removeItem(key + name);
        }
        for (const k of Object.keys(localStorage))
          if (k.startsWith("pl9:" + uid + ":")) localStorage.removeItem(k);
        if (editor === name) editor = "";
        notifyUser("User removed · " + name);
      });
    };
  }
  document.body.append(dialog);
  dialog.showModal();
}
