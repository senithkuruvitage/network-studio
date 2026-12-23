let lines = [],
  commands = [],
  cursor = 0;
const suggestions = ["help","test tcp","test udp","test http","test https","test ipv6","show capture","show interfaces","show statistics","show protocols","show connections","show bandwidth","show history","show system","filter protocol OSPF","filter protocol RDP","filter protocol EIGRP","filter port 3389","packets","frame","ping 127.0.0.1","clear"];
const helpText = `test tcp / udp / http / https / ipv6    Run one local test, e.g. test tcp
show                    List available views
show connections        Top TCP endpoint pairs by frame count
show bandwidth          Current and average rates
filter protocol OSPF    Inspect one protocol
filter port 3389        Match either port
help                    Command reference
status                  Session, frames and wire bytes
stats                   Traffic rates and TCP counters
protocols               Active rules
packets [filter]        First 20 matching frames
frame 12                Inspect one frame
filter proto=tcp flag=syn
                        Apply a filter in Packets
interfaces              List authorized capture choices
ping 127.0.0.1          Three local echo requests
diagnostics             System and tools
clear                   Clear terminal output`;
function terminal() {
  return `<article class="terminal"><div class="row"><h3>Network Studio CLI</h3><div class="actions">${btn("copyLog","Copy")}${btn("saveLog","Export TXT")}</div><small>TAB COMPLETE · ↑ ↓ HISTORY</small></div><pre id="output" role="log">${lines.length?lines.map(l=>l.startsWith("network-studio ›")?"<b>"+esc(l)+"</b>":esc(l)).join("\n"):esc(source+" · "+rows.length+" frames\n\n"+helpText)}</pre><form id="command"><b>network-studio ›</b><input id="cmd" aria-label="Command" autocomplete="off" spellcheck="false" placeholder="Type help and press Enter"><button class="primary">Run</button></form></article><div class="actions">${["help", "status", "stats", "packets proto=ospf", "ping 127.0.0.1", "diagnostics", "clear"].map((v, i) => btn("quick:" + i, v)).join("")}${btn("Practical tests","Practical tests →","primary")}</div><p>Built-in network commands only. For a local test, start a loopback capture and run ping here. No external terminal is needed.</p>`;
}
function scrollCLI() {
  if ($("#cmd")) {
    $("#cmd").focus();
    $("#output").scrollTop = $("#output").scrollHeight;
  }
}
document.addEventListener("keydown", (e) => {
  if (e.target.id==="cmd" && e.key==="Tab" && !e.shiftKey && e.target.value){
    const options=suggestions.filter(x=>x.toLowerCase().startsWith(e.target.value.toLowerCase()));
    if(options.length && options[0]!==e.target.value){
      e.preventDefault();
      if(options.length===1) e.target.value=options[0];
      else notifyUser(options.join(" · "));
    }
  }
  if (e.target.id === "cmd" && ["ArrowUp", "ArrowDown"].includes(e.key)) {
    e.preventDefault();
    cursor = Math.max(
      0,
      Math.min(commands.length, cursor + (e.key === "ArrowUp" ? -1 : 1)),
    );
    e.target.value = commands[cursor] || "";
  }
});
async function execute(input) {
  let cmd = input.trim().slice(0, 256);
  if (!cmd) return;
  commands.push(cmd);
  commands = commands.slice(-50);
  cursor = commands.length;
  lines.push("network-studio › " + cmd + "    [" + new Date().toLocaleTimeString() + "]");
  let [word, ...args] = cmd.toLowerCase().split(/\s+/),
    arg = args.join(" "),
    answer = "";
  try {
    if(word==="show") word=({capture:"status",statistics:"stats",system:"diagnostics",protocols:"protocols",interfaces:"interfaces",connections:"connections",history:"history",bandwidth:"bandwidth"})[arg] || "show";
    switch (word) {
      case "test": answer=await practical.perform(arg); break;
      case "show":
        answer=suggestions.filter(x=>x.startsWith("show ")).join("\n");break;
      case "history":
        if(!data.admin) throw Error("Capture history requires administrator access.");
        answer=(data.history||[]).map(h=>h.Date+" · "+h.Frames+" frames · "+h.Bytes+" B").join("\n")||"No saved summaries.";break;
      case "connections":{
        const pairs=new Map();
        for(const r of rows.filter(r=>r.transport==="TCP")){
          const k=[r.src+" ["+r.sport+"]",r.dst+" ["+r.dport+"]"].sort().join(" ↔ ");
          pairs.set(k,(pairs.get(k)||0)+1);
        }
        answer=[...pairs].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([k,n])=>k+" · "+n+" frames").join("\n")||"No TCP pairs.";break;
      }
      case "bandwidth":
        answer=statistics().filter(([,l])=>/kbit|frames\//.test(l)).map(([n,l])=>n+" "+l).join("\n");break;
      case "help":
        answer = helpText;
        break;
      case "clear":
        lines = [];
        return;
      case "status":
        answer =
          source +
          " · " +
          rows.length +
          " frames · " +
          sum(rows) +
          " B · " +
          stream.State +
          " " +
          (stream.Message || "");
        break;
      case "stats":
        answer = statistics()
          .map(([n, t]) => t + "  " + n)
          .join("\n");
        break;
      case "protocols":
        answer = rules()
          .map((r) => r.Name.padEnd(15) + r.Kind + " " + r.Number)
          .join("\n");
        break;
      case "interfaces":
        answer = (await api("interfaces")).data.join("\n");
        break;
      case "diagnostics":
        answer = Object.entries((await api("diagnose")).data)
          .map((a) => a.join("  "))
          .join("\n");
        break;
      case "ping":
        if (!["127.0.0.1", "localhost", "-c 3 127.0.0.1"].includes(arg))
          throw Error("Use ping 127.0.0.1 for a local test.");
        $("#output").textContent = lines.join("\n") + "\nSending 3 requests…";
        answer = (await api("loopback")).data;
        break;
      case "filter":
        chosen = "All";
        selected = 0;
        query = arg.replace(/^protocol +/,"proto=").replace(/^port +/,"port=");
        page = "Packets";
        answer = filtered().length + " matches";
        break;
      case "frame":
      case "packets": {
        const f = rows.filter((r) =>
          word === "frame" ? r.id === Number(arg) : matches(r, arg),
        );
        answer =
          f.length +
          " matches\n" +
          f
            .slice(0, 20)
            .map(
              (r) =>
                `#${r.id}  ${r.label}  ${r.src} [${r.sport ?? "-"}] → ${r.dst} [${r.dport ?? "-"}]  ${r.len} B ${flags(r).join(" ")}`,
            )
            .join("\n");
        break;
      }
      default:
        answer = "Unknown command. Type help.";
    }
  } catch (e) {
    answer = e.message;
  }
  lines.push(answer);
  lines = lines.slice(-80);
}
