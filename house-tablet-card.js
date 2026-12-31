/* House Tablet Card: a full-screen wall panel for Home Assistant.
 * Everything shown is set in the dashboard YAML; you should not need to edit this file.
 * The PIN is never stored or checked here. It is sent to Home Assistant, which checks it. */
(() => {
  // Starts Google's assistant (Gemini on current Android versions), already listening.
  const GOOGLE = "intent:#Intent;action=android.intent.action.VOICE_COMMAND;package=com.google.android.googlequicksearchbox;end";
  const VERSION = "2026.12.14";

  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  /* Update the page in place, so a state change never swallows a tap in progress. */
  function morph(from, to) {
    const a = [...from.childNodes];
    const b = [...to.childNodes];
    b.forEach((n, i) => {
      const o = a[i];
      if (!o) return from.appendChild(n);
      if (
        o.nodeType !== n.nodeType ||
        o.nodeName !== n.nodeName ||
        (o.dataset && o.dataset.key !== n.dataset.key)
      )
        return from.replaceChild(n, o);
      if (o.nodeType === 3) {
        if (o.data !== n.data) o.data = n.data;
        return;
      }
      if (o.nodeType !== 1) return;
      for (const at of [...o.attributes])
        if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
      for (const at of [...n.attributes])
        if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
      if (!o.hasAttribute("data-leaf")) morph(o, n);
    });
    a.slice(b.length).forEach((n) => n.remove());
  }

  const ALARM = {
    disarmed: ["Disarmed", "mdi:shield-off-outline", "off"],
    armed_home: ["Armed: Home", "mdi:shield-home", "on"],
    armed_away: ["Armed: Away", "mdi:shield-lock", "on"],
    armed_night: ["Armed: Night", "mdi:shield-moon", "on"],
    arming: ["Arming", "mdi:shield-sync-outline", "wait"],
    pending: ["Enter PIN", "mdi:shield-alert-outline", "wait"],
    disarming: ["Disarming", "mdi:shield-sync-outline", "wait"],
    triggered: ["Alarm!", "mdi:shield-alert", "alert"],
  };
  const MODES = {
    home: ["Home", "mdi:home-lock", "alarm_arm_home"],
    away: ["Away", "mdi:exit-run", "alarm_arm_away"],
    night: ["Night", "mdi:weather-night", "alarm_arm_night"],
  };
  const WEATHER = {
    "clear-night": ["Clear", "mdi:weather-night"],
    cloudy: ["Cloudy", "mdi:weather-cloudy"],
    fog: ["Fog", "mdi:weather-fog"],
    hail: ["Hail", "mdi:weather-hail"],
    lightning: ["Storms", "mdi:weather-lightning"],
    "lightning-rainy": ["Storms", "mdi:weather-lightning-rainy"],
    partlycloudy: ["Partly cloudy", "mdi:weather-partly-cloudy"],
    pouring: ["Heavy rain", "mdi:weather-pouring"],
    rainy: ["Rain", "mdi:weather-rainy"],
    snowy: ["Snow", "mdi:weather-snowy"],
    "snowy-rainy": ["Sleet", "mdi:weather-snowy-rainy"],
    sunny: ["Sunny", "mdi:weather-sunny"],
    windy: ["Windy", "mdi:weather-windy"],
    "windy-variant": ["Windy", "mdi:weather-windy-variant"],
    exceptional: ["Severe weather", "mdi:alert"],
  };
  const TABS = [
    ["home", "Home", "mdi:home"],
    ["security", "Security", "mdi:shield-home-outline"],
    ["rooms", "Rooms", "mdi:floor-plan"],
    ["lights", "Lights", "mdi:lightbulb-group"],
    ["climate", "Climate", "mdi:thermostat"],
    ["cameras", "Cameras", "mdi:cctv"],
  ];
  const DEAD = ["unavailable", "unknown"];
  /* Sensor wording: [when on, when off, level when on, icon].
   * Levels: 0 = information only, 1 = notice, 2 = needs attention, 3 = emergency. */
  const KINDS = {
    smoke: ["Smoke!", "Clear", 3, "mdi:smoke-detector-variant"],
    carbon_monoxide: ["CO alarm!", "Clear", 3, "mdi:molecule-co"],
    gas: ["Gas!", "Clear", 3, "mdi:gas-cylinder"],
    moisture: ["Water leak!", "Dry", 3, "mdi:water-alert"],
    glass: ["Glass break!", "Clear", 3, "mdi:window-closed-variant"],
    tamper: ["Tampered!", "No tamper", 3, "mdi:shield-alert-outline"],
    safety: ["Unsafe!", "Safe", 3, "mdi:alert"],
    problem: ["Problem", "OK", 2, "mdi:alert-circle-outline"],
    door: ["Open", "Closed", 1, "mdi:door"],
    window: ["Open", "Closed", 1, "mdi:window-closed"],
    opening: ["Open", "Closed", 1, "mdi:door"],
    garage_door: ["Open", "Closed", 1, "mdi:garage"],
    motion: ["Motion", "Quiet", 0, "mdi:motion-sensor"],
    occupancy: ["Occupied", "Empty", 0, "mdi:account-outline"],
    presence: ["Occupied", "Empty", 0, "mdi:account-outline"],
    alert: ["Alert!", "Clear", 3, "mdi:alert-circle-outline"],
  };
  const EVENT_KINDS = { smoke: "smoke", co: "carbon_monoxide", glass_break: "glass", tamper: "tamper" };
  const GAP = 12;
  const HVAC = {
    heat: ["Heat", "mdi:fire"],
    cool: ["Cool", "mdi:snowflake"],
    heat_cool: ["Auto", "mdi:sun-snowflake-variant"],
    auto: ["Auto", "mdi:thermostat-auto"],
    dry: ["Dry", "mdi:water-percent"],
    fan_only: ["Fan", "mdi:fan"],
    off: ["Off", "mdi:power"],
  };
  const deg = (v) => `${Math.round(v * 10) / 10}\u00b0`;
  // Flames along the bottom of a tile that is heating: left %, height %, seconds.
  const FLAMES = [[-3, 62, 1.3], [9, 92, 1.7], [22, 58, 1.1], [34, 78, 1.5], [47, 54, 1.2], [59, 88, 1.8], [72, 60, 1.25], [84, 96, 1.6], [96, 58, 1.15]];
  const FLAME = '<path d="M10 0C12 6 19 10 19 19A9 9 0 0 1 1 19C1 14 4 12 5 8C7 9 8 11 8 13C10 9 11 5 10 0Z"/><path class="in" d="M10 13C11 16 14 18 14 22A4 5 0 0 1 6 22C6 19 9 17 10 13Z"/>';
  const FAN = [0, 90, 180, 270].map((r) => `<path transform="rotate(${r} 50 50)" d="M50 45C41 36 38 16 50 5C63 3 71 15 65 27C61 35 54 38 53 46Z"/>`).join("") + '<circle cx="50" cy="50" r="7"/>';
  const DROP = '<svg viewBox="0 0 10 15"><path d="M5 0C6 4 10 7 10 10.5A5 4.5 0 0 1 0 10.5C0 7 4 4 5 0Z"/></svg>';
  // Drops falling from the top edge of a tile: left %, seconds, size.
  const DRIPS = [[4, 2.6, 0.9], [13, 3.3, 1.2], [23, 2.3, 0.8], [34, 3, 1.1], [45, 2.5, 0.85], [56, 3.5, 1.25], [67, 2.7, 0.95], [78, 3.1, 1.15], [89, 2.4, 0.8], [96, 3.4, 1]];
  // Drops drying up along the bottom edge, each with a curl of vapor: left %, seconds, size.
  const DRYING = [[5, 4.2, 1], [17, 3.6, 0.8], [29, 4.6, 1.15], [41, 3.8, 0.9], [53, 4.4, 1.05], [65, 3.5, 0.8], [77, 4.7, 1.1], [90, 4, 0.95]];
  const FX = {
    humid: `<i class="fx fxw" data-key="fx-wet" data-leaf aria-hidden="true">${DRIPS.map(([x, s, z], i) => `<s style="left:${x}%;--s:${s}s;--o:-${(i * 0.83).toFixed(2)}s;--z:${z};--y:${(i * 37) % 70}%">${DROP}</s><u style="left:${x}%;--s:${s}s;--o:-${(i * 0.83).toFixed(2)}s"></u>`).join("")}</i>`,
    arid: `<i class="fx fxd" data-key="fx-dry" data-leaf aria-hidden="true">${DRYING.map(([x, s, z], i) => `<s style="left:${x}%;--s:${s}s;--o:-${(i * 1.13).toFixed(2)}s;--z:${z}">${DROP}<svg class="v" viewBox="0 0 12 32"><path d="M6 32C-1 26 13 21 6 15S1 6 6 0"/></svg></s>`).join("")}</i>`,
    hot: `<i class="fx" data-key="fx-hot" data-leaf aria-hidden="true">${FLAMES.map(([x, h, s], i) => `<svg viewBox="0 0 20 28" style="left:${x}%;height:${h}%;animation-duration:${s}s;animation-delay:-${i * 0.37}s">${FLAME}</svg>`).join("")}</i>`,
    cold: `<i class="fx" data-key="fx-cold" data-leaf aria-hidden="true"><svg class="fan" viewBox="0 0 100 100">${FAN}</svg>${[14, 32, 50, 68, 86].map((y, i) => `<u style="top:${y}%;animation-duration:${1.9 + (i % 3) * 0.5}s;animation-delay:-${i * 0.8}s"></u>`).join("")}</i>`,
  };
  const LIST_KEY = "house_tablet_card_list";
  /* Item names compared loosely: "Eggs." and "egg" are the same. */
  const words = (s) => String(s || "").toLowerCase().replace(/['\u2019]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(?<!s)s$/, "") : w));
  const same = (a, b) => words(a).join(" ") === words(b).join(" ");
  const findItems = (items, q) => {
    const w = words(q);
    if (!w.length) return [];
    const exact = items.filter((x) => same(x.summary, q));
    return exact.length ? exact.slice(0, 1) : items.filter((x) => w.every((y) => words(x.summary).includes(y)));
  };
  /* "Add milk and eggs to the Costco list" -> what to do, with which items, on which list. */
  const parseSaid = (said, lists) => {
    let s = said.trim().replace(/[.!?]+$/, "").replace(/^(?:(?:please|okay|ok|hey|can you|could you)[ ,]+)+/i, "").replace(/[ ,]+please$/i, "");
    let op = "add";
    let id = null;
    let onList = false;
    const m = /^(add|delete|remove|erase|put|take|(?:check|cross|tick) off)\s+(.+)$/i.exec(s);
    if (/^(add|delete|remove|erase|put|take|(check|cross|tick)( off)?)$/i.test(s)) return { op, id, items: [] };
    const verb = m?.[1].toLowerCase();
    const rest = m ? m[2] : s;
    // Look for "to the Costco list" at the end, trying the longest ending first.
    const listFor = (name) => {
      const w = words(name.replace(/^(?:the|my|our)\s+/i, ""));
      const said1 = w[w.length - 1] === "list";
      const n = said1 ? w.slice(0, -1) : w;
      if (!n.length) return said1 ? { id: null } : null;
      if (!said1 && !verb) return null;
      const near = (a, b) => a === b || (a.length > 4 && b.length > 4 && a.slice(0, 5) === b.slice(0, 5));
      const hit = lists.filter((l) => n.every((x) => words(l.name).some((y) => near(x, y))));
      return hit.length ? { id: hit[0].id } : null;
    };
    // "Change milk to oat milk". Without a "to", such as "change the air filter", it is a new item.
    const ed = /^(?:change|rename|edit|replace)\s+(.+?)\s+(?:to|with)\s+(.+)$/i.exec(s);
    if (ed) {
      const [from, to] = ed.slice(1).map((x) => {
        for (const p of x.matchAll(/\s+(?:on|in|from)\s+/gi)) {
          const hit = listFor(x.slice(p.index + p[0].length));
          if (!hit) continue;
          id = id || hit.id;
          return x.slice(0, p.index);
        }
        return x;
      });
      return { op: "edit", id, items: [from.replace(/^(?:the|my)\s+/i, "")], to: to[0].toUpperCase() + to.slice(1) };
    }
    let body = rest;
    for (const p of rest.matchAll(/\s+(?:to|on|onto|in|from|off(?: of)?)\s+/gi)) {
      const hit = listFor(rest.slice(p.index + p[0].length));
      if (!hit) continue;
      body = rest.slice(0, p.index);
      id = hit.id;
      onList = true;
      break;
    }
    // "Put" and "take" can also start a chore, such as "take out the trash".
    if ((verb === "put" || verb === "take") && !onList) body = s;
    else if (verb && /off$/.test(verb)) op = "done";
    else if (verb && !["add", "put"].includes(verb)) op = "delete";
    // Commas separate items. "And" does so only with a comma, so "mac and cheese" stays whole.
    const parts = (body.includes(",") ? body.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i) : [body])
      .map((x) => x.trim().replace(/^(?:some|a|an)\s+/i, "").replace(op === "add" ? /^$/ : /^(?:the|my)\s+/i, "")).filter(Boolean)
      .map((x) => x[0].toUpperCase() + x.slice(1));
    return { op, id, items: parts };
  };
  // Runs in the browser's audio thread: turns microphone sound into 16-bit samples.
  const RECORDER = `registerProcessor("htc-rec",class extends AudioWorkletProcessor{constructor(){super();this.b=new Int16Array(2048);this.n=0}
    process(i){const c=i[0][0];if(c)for(const x of c){this.b[this.n++]=Math.max(-32768,Math.min(32767,x*32768));if(this.n===2048){this.port.postMessage(this.b.slice().buffer);this.n=0}}return true}})`;
  const CAL_KEY = "house_tablet_card_calendars";
  // For calendars that have no color of their own.
  const PALETTE = ["#4285f4", "#ef6c00", "#0b8043", "#8e24aa", "#d81b60", "#00897b", "#f6bf26", "#7986cb", "#d50000", "#7cb342", "#039be5", "#a1887f", "#c0ca33", "#9e69af"];
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const inkOn = (c) => {
    const m = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(c.length === 4 ? c.replace(/[\da-f]/gi, "$&$&") : c);
    if (!m) return "#fff";
    const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
    return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#12181d" : "#fff";
  };

  /* ---------- weather background ----------
   * Only transforms and opacity are animated, so a wall tablet can run it all day. */
  const SKY = {
    "clear-night": { stars: 1 },
    sunny: { sun: 1, stars: 1 },
    partlycloudy: { sun: 1, stars: 1, clouds: 3 },
    cloudy: { clouds: 6, grey: 1 },
    fog: { fog: 1, grey: 1 },
    hail: { clouds: 5, grey: 1, hail: 1 },
    lightning: { clouds: 6, storm: 1, flash: 1 },
    "lightning-rainy": { clouds: 6, storm: 1, flash: 1, rain: 2 },
    pouring: { clouds: 6, storm: 1, rain: 2 },
    rainy: { clouds: 5, grey: 1, rain: 1 },
    snowy: { clouds: 4, grey: 1, snow: 1 },
    "snowy-rainy": { clouds: 5, grey: 1, snow: 1, rain: 1 },
    windy: { sun: 1, stars: 1, clouds: 3, wind: 1 },
    "windy-variant": { clouds: 6, grey: 1, wind: 1 },
    exceptional: { clouds: 6, storm: 1 },
  };
  /* A repeating square of drops, flakes or stars. The fixed seed keeps it the same on every load. */
  const speckle = (n, size, seed, draw) => {
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const body = Array.from({ length: n }, () => draw(rnd, size)).join("");
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${body}</svg>`)}")`;
  };
  const dot = (min, max) => (r, s) => {
    const q = min + r() * (max - min);
    return `<circle cx="${(q + r() * (s - 2 * q)).toFixed(1)}" cy="${(q + r() * (s - 2 * q)).toFixed(1)}" r="${q.toFixed(1)}" fill="#fff" opacity="${(0.45 + r() * 0.55).toFixed(2)}"/>`;
  };
  const drop = (len) => (r, s) => {
    const x = (2 + r() * (s - 4)).toFixed(1);
    const y = r() * (s - len);
    return `<path d="M${x} ${y.toFixed(1)}v${len}" stroke="#cfe6ff" stroke-width="1.6" stroke-linecap="round" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
  };
  const SKY_CSS = `
  .sky{position:absolute;inset:0 0 0 max(250px,22%);overflow:hidden;pointer-events:none;contain:strict;transition:opacity .8s}
  .sky[hidden]{display:none}
  .sky.day{background:linear-gradient(#1d5c98,#2f78b3 55%,#4a8fbf)} .sky.night{background:linear-gradient(#060b1c,#101d3c 60%,#1b2c50)}
  .sky.day.grey{background:linear-gradient(#3b4a58,#52626f)} .sky.night.grey{background:linear-gradient(#0d1219,#1d2631)}
  .sky.day.storm{background:linear-gradient(#1c242e,#36424f)} .sky.night.storm{background:linear-gradient(#080b10,#161d27)}
  .sky i{position:absolute;display:block}
  .sky .sun{width:620px;height:620px;left:46%;top:-330px;margin-left:-310px;border-radius:50%;
    background:radial-gradient(circle,#ffe9a8 0 13%,rgba(255,214,110,.6) 14%,rgba(255,205,95,.22) 34%,transparent 68%);animation:glow 9s ease-in-out infinite alternate}
  .sky .moon{width:74px;height:74px;left:50%;top:14px;border-radius:50%;background:radial-gradient(circle at 38% 40%,#f4f1de 0 45%,#d9d6c3);box-shadow:0 0 60px 18px rgba(220,226,255,.22)}
  .sky .stars{inset:0;background-image:${speckle(46, 420, 71, dot(0.5, 1.6))};animation:twinkle 5s ease-in-out infinite alternate}
  .sky .stars.b{background-image:${speckle(22, 510, 1913, dot(0.8, 2))};animation-duration:7.5s;animation-delay:-3s}
  .sky .cloud{width:560px;height:210px;left:-580px;animation:drift 120s linear infinite;
    background:radial-gradient(closest-side,rgba(255,255,255,.5),transparent) 0 60px/300px 150px no-repeat,
      radial-gradient(closest-side,rgba(255,255,255,.55),transparent) 130px 0/320px 200px no-repeat,
      radial-gradient(closest-side,rgba(255,255,255,.45),transparent) 270px 50px/290px 150px no-repeat}
  .sky.grey .cloud{opacity:.55} .sky.storm .cloud{opacity:.28} .sky.night .cloud{opacity:.2}
  .sky.wind .cloud{animation-duration:38s}
  .sky .rain{inset:-25% -15%;background-image:${speckle(26, 320, 4099, drop(22))};animation:fall320 .8s linear infinite;opacity:.55}
  .sky .rain.b{background-image:${speckle(20, 320, 887, drop(34))};animation-duration:.55s;opacity:.7}
  .sky .hail{inset:-25% -15%;background-image:${speckle(20, 320, 2203, dot(1.6, 3))};animation:fall320 .6s linear infinite;opacity:.85}
  .sky .sway{inset:0 -40px;animation:sway 7s ease-in-out infinite alternate} .sky .sway.b{animation-duration:11s;animation-delay:-4s}
  .sky .snow{inset:-420px 0 0;background-image:${speckle(30, 420, 331, dot(1.2, 2.6))};animation:snow 13s linear infinite;opacity:.8}
  .sky .sway.b .snow{background-image:${speckle(16, 420, 5437, dot(2.4, 4.6))};animation-duration:8s}
  .sky .fog{left:-60%;width:220%;height:46%;animation:fog 46s ease-in-out infinite alternate;
    background:radial-gradient(closest-side,rgba(226,234,240,.42),transparent) 0 0/50% 100%}
  .sky .gust{left:-45%;width:40%;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent);animation:gust 5s ease-in infinite}
  .sky .flash{inset:0;background:radial-gradient(circle at 60% 0,#eef4ff,rgba(190,210,255,.45) 60%,transparent);opacity:0;animation:flash 11s linear infinite}
  @keyframes glow{to{transform:scale(1.09)}} @keyframes twinkle{from{opacity:.35}to{opacity:1}}
  @keyframes drift{to{transform:translate3d(2600px,0,0)}}
  @keyframes fall320{from{transform:rotate(8deg) translate3d(0,-320px,0)}to{transform:rotate(8deg) translate3d(0,0,0)}}
  @keyframes snow{to{transform:translate3d(0,420px,0)}} @keyframes sway{from{transform:translate3d(-28px,0,0)}to{transform:translate3d(28px,0,0)}}
  @keyframes fog{to{transform:translate3d(22%,0,0)}} @keyframes gust{45%,to{transform:translate3d(380%,0,0)}}
  @keyframes flash{0%,91%,100%{opacity:0}92%{opacity:.55}94%{opacity:.08}95%{opacity:.35}98%{opacity:0}}
  .skyon{background:none!important}
  .skyon .top{text-shadow:0 1px 5px rgba(0,0,0,.65)} .skyon .top .sub{color:#eef3f7}
  .skyon .main .tile:not(.lit):not(.sure),.skyon .chip,.skyon .nav button:not(.sel){background:rgba(20,26,32,.87)}
  .skynight .main .tile:not(.lit):not(.sure),.skynight .chip,.skynight .nav button:not(.sel){background:rgba(43,53,65,.88)}
  .skyon .thermo button.pm{background:rgba(255,255,255,.14)}
  @media (orientation:portrait){.sky{inset:max(420px,44%) 0 0 0}}
  @media (prefers-reduced-motion:reduce){.sky i{animation:none!important} .sky .gust,.sky .flash{display:none} .sky .cloud{left:12%}.sky .cloud:nth-of-type(even){left:55%}}
  `;

  const CSS = `
  :host{display:block;position:relative;overflow:hidden;background:var(--bg);--bg:#101418;--tile:#1d242b;--tile2:#29323b;--ink:#f4f6f7;--dim:#b3bdc6;
    --lit:#ffd98a;--lit-ink:#2b1f05;--bad:#ff8a73;--r:18px}
  *{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
  .root{position:relative;display:grid;grid-template-columns:minmax(250px,22%) minmax(0,1fr);height:100%;background:var(--bg);color:var(--ink);
    font-family:Roboto,system-ui,sans-serif;font-size:18px;line-height:1.25;overflow:hidden;
    user-select:none;-webkit-user-select:none;touch-action:manipulation}
  button{font:inherit;color:inherit;border:0;background:none;text-align:left;cursor:pointer;touch-action:manipulation}
  button:active{filter:brightness(1.25)} button:disabled{opacity:.45}
  button:focus-visible{outline:3px solid #fff;outline-offset:2px}
  ha-icon{--mdc-icon-size:30px;display:inline-flex;flex:none}

  .alarm{display:flex;flex-direction:column;padding:18px 16px;gap:12px;min-height:0;min-width:0;transition:background .4s}
  .alarm.off{background:#14503f}.alarm.on{background:#1f4a8a}.alarm.wait{background:#8a4b00}
  .alarm.alert{background:#b3170f;animation:pulse 1s infinite alternate}.alarm.none{background:#3a424a}
  @keyframes pulse{to{background:#e0281c}}
  @media (prefers-reduced-motion:reduce){.alarm.alert{animation:none}.alarm{transition:none}}
  .state{display:flex;align-items:center;gap:10px}
  .state ha-icon{--mdc-icon-size:42px}
  .state b{font-size:27px;line-height:1.1;font-weight:700}
  .note{font-size:17px;min-height:46px;display:flex;align-items:center}
  .note.warn{background:rgba(0,0,0,.35);border-radius:12px;padding:8px 14px;font-weight:600}
  .arm{display:grid;gap:14px;flex:1;min-height:0;grid-auto-rows:1fr}
  .arm button{display:flex;align-items:center;gap:14px;padding:0 18px;border-radius:var(--r);
    background:rgba(255,255,255,.16);font-size:25px;font-weight:700}
  .arm button ha-icon{--mdc-icon-size:38px}
  .arm button.sure{background:#ffd98a;color:#2b1f05;font-size:20px}
  .arm button.cancel{flex-direction:column;justify-content:center;gap:12px;background:#fff;color:#12181d;font-size:32px;text-align:center}
  .arm button.cancel ha-icon{--mdc-icon-size:72px}
  .dots{height:52px;border-radius:12px;background:rgba(0,0,0,.35);display:flex;align-items:center;
    justify-content:center;gap:14px;font-size:20px}
  .dots i{width:16px;height:16px;border-radius:50%;background:#fff}
  .pad{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(5,1fr);gap:10px;flex:1;min-height:0}
  .pad button{border-radius:14px;background:rgba(255,255,255,.17);font-size:34px;font-weight:600;
    display:flex;align-items:center;justify-content:center}
  .pad button.small{font-size:20px}
  .pad button.go{grid-column:1/-1;background:#fff;color:#12181d;font-size:26px;font-weight:700}

  .pill{display:flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 12px;border-radius:26px;font-size:18px;flex:none;text-shadow:none;white-space:nowrap} .pill:not(:has(b)){padding:0 11px}
  .pill.off,.abar{background:#14503f}.pill.on{background:#1f4a8a}.pill.wait{background:#8a4b00}.pill.none,.abar.none{background:#3a424a}.pill.alert{background:#b3170f;animation:pulse 1s infinite alternate}
  @media (prefers-reduced-motion:reduce){.pill.alert{animation:none}}
  .abar{display:grid;grid-template-columns:minmax(0,1.3fr);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;flex:none;border-radius:var(--r);padding:10px}
  .abar .st{display:flex;align-items:center;gap:12px;padding-left:6px;min-width:0} .abar .st ha-icon{--mdc-icon-size:40px} .abar .st>div{min-width:0} .abar .st b{display:block;font-size:22px;line-height:1.15} .abar .st span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:16px;line-height:1.15} .abar .st .warn{color:var(--lit);font-weight:600}
  .abar button{display:flex;align-items:center;justify-content:center;gap:10px;border-radius:14px;background:rgba(255,255,255,.17);font-size:20px;font-weight:700;padding:0 8px;min-width:0} .abar button.sure{background:#ffd98a;color:#2b1f05;font-size:16px;line-height:1.15}
  .main{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0}
  .top{display:flex;align-items:center;gap:28px;padding:14px 24px 10px}
  .clock{font-size:56px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
  .clock{touch-action:none;user-select:none;-webkit-user-select:none}
  .clock small{font-size:22px;font-weight:500;margin-left:6px}
  .sub{color:var(--dim)} .top .r{margin-left:auto;display:flex;align-items:center;gap:12px;text-align:right}
  .top button.r{border-radius:14px;padding:4px 8px;margin-right:-8px}
  .top .r b{font-size:34px;line-height:1.1} .top .r ha-icon{--mdc-icon-size:44px}
  .body{flex:1;min-height:0;overflow:hidden;padding:4px 24px 8px;display:flex;flex-direction:column;gap:12px}
  .body>*{flex:none}
  .grid{display:grid;gap:12px;align-content:start}
  h2{font-size:17px;line-height:22px;height:22px;font-weight:600;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tile{background:var(--tile);border-radius:var(--r);padding:12px 16px;min-height:0;min-width:0;overflow:hidden;
    display:flex;flex-direction:column;justify-content:space-between;gap:8px;text-align:left}
  .tile>ha-icon{--mdc-icon-size:38px}
  .tile b{display:block;font-size:19px;font-weight:600;overflow-wrap:anywhere}
  .tile .sub{font-size:17px}
  .row .tile:not(.thermo){flex-direction:row;align-items:center;justify-content:flex-start;gap:12px;padding:6px 14px;border-radius:14px}
  .row .tile>ha-icon{--mdc-icon-size:28px} .row .tile>div{min-width:0;flex:1}
  .row .tile b{font-size:17px;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .row .tile .sub{font-size:15px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .row.tight .tile{gap:9px;padding:4px 10px} .row.tight .tile b{display:block;font-size:15px;white-space:nowrap;text-overflow:ellipsis}
  .slim .room b{font-size:18px!important} .row .room b{font-size:18px!important}
  .row .tile.thermo,.slim .tile.thermo{padding:6px 8px;gap:4px} .row .thermo .t strong,.slim .thermo .t strong{font-size:26px}
  .row .thermo button.pm,.slim .thermo button.pm{height:100%;max-height:58px;width:44px} .row .thermo .sub ha-icon,.slim .thermo .sub ha-icon{display:none}
  .slim .tile.thermo{gap:2px} .slim .thermo button.pm{width:40px} .slim .thermo .sub{font-size:14px;letter-spacing:-.2px}
  .grid.mid .tile>div>.sub{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .grid.mid .tile>div{max-width:100%}
  .tile .line{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}
  .tile .batt{display:inline-flex;align-items:center;gap:2px;font-size:15px;color:var(--dim);white-space:nowrap;margin-left:auto}
  .batt ha-icon{--mdc-icon-size:20px} .tile .batt.low{color:var(--bad);font-weight:700}
  .tile.act{box-shadow:inset 0 0 0 2px #6fb1ff} .tile.warn{box-shadow:inset 0 0 0 3px var(--lit)} .tile.warn .sub{color:var(--lit);font-weight:700}
  .tile.crit{background:#b3170f} .tile.crit .sub,.tile.crit .batt{color:#fff;font-weight:700}
  .alerts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px;height:60px}
  .alerts>div{display:flex;align-items:center;gap:12px;border-radius:14px;padding:0 16px;background:#14503f;font-weight:600;min-width:0;line-height:1.15}
  .alerts>div>span{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .alerts>.l1,.alerts>.l2{background:var(--lit);color:var(--lit-ink)} .alerts>.l3{background:#b3170f}
  .room b{font-size:22px!important} .room .on{color:var(--lit)!important;font-weight:600}
  .rwrap{position:relative;isolation:isolate;border-radius:var(--r);overflow:hidden}
  .rcard{position:absolute;inset:0;overflow:hidden;--primary-text-color:var(--ink);--secondary-text-color:var(--dim);--card-background-color:var(--tile);--ha-card-background:var(--tile);--divider-color:#3a4650;--ha-card-border-width:0;--ha-card-border-radius:var(--r);--ha-card-box-shadow:none;color:var(--ink)}
  .rcard>*{display:block;height:100%}
  .rall{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:1;height:48px;padding:0 20px;border-radius:24px;background:var(--tile2);display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;white-space:nowrap}
  .rhead{display:flex;align-items:center;gap:18px;height:60px}
  .rhead button{height:60px;border-radius:14px;background:var(--tile2);padding:0 20px;display:flex;align-items:center;gap:8px;font-weight:600;white-space:nowrap}
  .rhead button.sure{background:#fff;color:#12181d}
  .rhead strong{font-size:30px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rhead .end{margin-left:auto}
  .pager{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;height:52px;text-align:center;margin-top:auto}
  .pager button{height:52px;border-radius:14px;background:var(--tile2);text-align:center;font-weight:600}
  .nav button{position:relative} .badge{position:absolute;top:5px;right:6px;background:#d0271b;color:#fff;border-radius:12px;min-width:24px;height:24px;font-size:16px;line-height:24px;text-align:center;padding:0 6px}
  .tile.lit{background:var(--lit);color:var(--lit-ink)} .tile.lit .sub{color:#5a4410}
  .tile.bad{box-shadow:inset 0 0 0 3px var(--bad)} .tile.bad .sub{color:var(--bad);font-weight:700}
  .tile.sure{background:#fff;color:#12181d;box-shadow:none} .tile.sure .sub{color:#12181d;font-weight:700}
  .chip{background:var(--tile);border-radius:14px;padding:10px 14px;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:stretch}
  .chip b{display:flex;align-items:center;gap:8px;font-size:18px;margin-top:2px} .chip ha-icon{--mdc-icon-size:26px} .chip.bad b{color:var(--bad)}
  .chip .sub{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tile.thermo{flex-direction:row;align-items:center;gap:4px;padding:12px 10px}
  .thermo .t{flex:1;min-width:0} .thermo .t strong{font-size:40px;line-height:1.05;display:block}
  .thermo button.pm{width:58px;height:64px;border-radius:14px;background:var(--tile2);font-size:34px;text-align:center;flex:none}
  .thermo.hot,.hvac.hot{background:linear-gradient(#a83c06,#cf5410)!important;color:#fff} .thermo.cold,.hvac.cold{background:linear-gradient(#0d4f9e,#1769c4)!important;color:#fff}
  .hot,.cold{position:relative} .hot>*,.cold>*{position:relative} .hot .sub,.cold .sub{color:#fff!important} .hot .t,.cold .t{text-shadow:0 1px 4px rgba(0,0,0,.55)}
  .hot button.pm,.cold button.pm{background:rgba(0,0,0,.28)!important}
  .fx{position:absolute!important;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}
  .fx svg{position:absolute;bottom:-5%;transform:translateX(-50%);transform-origin:50% 100%;fill:#ff8c1a;opacity:.62;animation:flick 1.4s ease-in-out infinite alternate} .fx svg .in{fill:#ffd257}
  .fx .fan{height:130%;top:-15%;bottom:auto;left:50%;margin-left:0;transform-origin:50% 50%;fill:#9fd0ff;opacity:.4;animation:spin 1.6s linear infinite}
  .fx u{position:absolute;left:0;width:34%;height:3px;border-radius:2px;background:linear-gradient(90deg,transparent,#d9eeff);animation:wind 2s linear infinite}
  .hvac .fx svg{max-height:210px;height:34%} .hvac .fx svg:nth-of-type(even){height:44%} .hvac .fx .fan{height:auto;width:120px;top:10px;left:auto;right:10px;opacity:.9;transform:none}
  @keyframes flick{0%{transform:translateX(-50%) scale(1,.82) skewX(-3deg)}45%{transform:translateX(-50%) scale(.93,1.04) skewX(3deg)}100%{transform:translateX(-50%) scale(1.05,.92) skewX(-1deg)}}
  @keyframes spin{from{transform:translateX(-50%) rotate(0)}to{transform:translateX(-50%) rotate(360deg)}} @keyframes spin2{to{transform:rotate(360deg)}} .hvac .fx .fan{animation-name:spin2}
  @keyframes wind{from{transform:translateX(-110%);opacity:0}30%{opacity:.8}to{transform:translateX(320%);opacity:0}}
  .humid{background:linear-gradient(#0a4f66,#0c7090)!important;color:#fff} .arid{background:linear-gradient(#5c4310,#856222)!important;color:#fff}
  .humid,.arid{position:relative} .humid>*,.arid>*{position:relative} .humid .sub,.arid .sub{color:#fff!important} .humid .t,.arid .t{text-shadow:0 1px 4px rgba(0,0,0,.6)}
  .humid button:not(.t):not(.on),.arid button:not(.t):not(.on){background:rgba(0,0,0,.28)}
  .fxw::before{content:"";position:absolute;inset:0 0 auto;height:8px;background:linear-gradient(rgba(190,238,255,.6),transparent)}
  .fx s{position:absolute;top:0;height:100%;width:0;text-decoration:none}
  .fx s svg{bottom:auto;left:0;width:calc(11px*var(--z));height:calc(17px*var(--z));margin-left:calc(-5.5px*var(--z));opacity:.8}
  .fxw s{animation:drip var(--s) var(--o) infinite} .fxw s svg{top:0;fill:#bdeeff;transform:none;transform-origin:50% 0;animation:swell var(--s) var(--o) infinite}
  .fxw u{top:auto;bottom:2px;width:26px;height:6px;margin-left:-13px;border-radius:50%;background:none;border:2px solid #bdeeff;opacity:0;animation:splash var(--s) var(--o) infinite}
  .fxd s svg{top:auto;bottom:3px;fill:#a9dcf0;transform:none;transform-origin:50% 100%;animation:shrivel var(--s) var(--o) infinite}
  .fxd s svg.v{bottom:0;width:14px;height:36px;margin-left:-7px;fill:none;stroke:#ffeec2;stroke-width:2.4;stroke-linecap:round;opacity:0;animation:vapor var(--s) var(--o) infinite}
  @keyframes drip{0%,38%{transform:translateY(0);animation-timing-function:cubic-bezier(.55,0,.9,.55)}84%,to{transform:translateY(calc(100% - 12px))}}
  @keyframes swell{0%{transform:scale(.1)}38%{transform:scale(1)}83%{opacity:.8}86%,to{transform:scale(1);opacity:0}}
  @keyframes splash{0%,82%{transform:scale(.2);opacity:0}86%{opacity:.8}to{transform:scale(1);opacity:0}}
  @keyframes shrivel{0%{transform:scale(0)}14%{transform:scale(1);opacity:.85}30%{transform:scale(1)}85%,to{transform:scale(0);opacity:.3}}
  @keyframes vapor{0%,22%{transform:translateY(20%) scaleX(.8);opacity:0}45%{opacity:.75}to{transform:translateY(-110%) scaleX(1.25);opacity:0}}
  @media (prefers-reduced-motion:reduce){.fx svg,.fx s,.fx u{animation:none!important} .fx u{display:none} .fxw s{transform:translateY(var(--y))} .fxd s svg.v{opacity:.5}}
  .cwrap{display:grid;grid-template-columns:var(--hw) minmax(0,1fr);gap:12px} .cwrap.tall{grid-template-columns:minmax(0,1fr);grid-template-rows:var(--hh) minmax(0,1fr)}
  .cside{display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0} .cside>*{flex:none}
  .cside .slim:not(.row) .tile{padding:8px 14px;gap:2px} .cside .slim:not(.row) .tile>ha-icon{--mdc-icon-size:32px} .cside .slim .tile b{font-size:17px;line-height:1.15}
  .hvac{--h:#ff8a3d;--c:#4aa8ff;background:var(--tile);border-radius:var(--r);padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;min-width:0;min-height:0;overflow:hidden}
  .hvac.hot,.hvac.cold{--h:#fff;--c:#fff}
  .hvac .hd{width:100%;height:44px;display:block;background:none;line-height:1.15;font-size:inherit} .hvac .hd b{font-size:20px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hvac .hd .sub{font-size:17px}
  .hvac .dial{position:relative;width:var(--d);height:var(--d);flex:none} .hvac .dial svg{width:100%;height:100%;display:block;overflow:visible} .hvac circle{fill:none;stroke-width:13;stroke-linecap:round}
  .hvac .bg{stroke:rgba(255,255,255,.17)} .hvac .ah{stroke:var(--h)} .hvac .ac{stroke:var(--c)} .hvac .dot{fill:#fff;stroke:rgba(0,0,0,.45);stroke-width:2}
  .hvac .mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:calc(var(--d)*.062);line-height:1.2;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.35)}
  .hvac .mid strong{font-size:calc(var(--d)*.27);line-height:1.05;font-weight:700} .hvac .mid .two{display:flex;gap:calc(var(--d)*.03);pointer-events:auto}
  .hvac .mid .two button{background:none;border-radius:12px;padding:4px 8px;text-align:center;font-size:calc(var(--d)*.055);opacity:.6;border:2px solid transparent} .hvac .mid .two button.sel{opacity:1;border-color:currentColor} .hvac .mid .two strong{font-size:calc(var(--d)*.17);line-height:1.25;display:block}
  .hvac .mid .two.half strong{font-size:calc(var(--d)*.125)}
  .hvac .pms{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:calc(var(--d)*.08)} .hvac button.pm{width:calc(var(--d)*.23);height:calc(var(--d)*.23);border-radius:50%;background:var(--tile2);font-size:calc(var(--d)*.12);line-height:1;text-align:center;flex:none}
  .hvac .modes{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px;width:100%} .hvac .modes button{height:64px;border-radius:14px;background:var(--tile2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:16px;font-weight:600;padding:0;white-space:nowrap}
  .hot .modes button,.cold .modes button{background:rgba(0,0,0,.34)} .hvac .modes button.sel{background:#fff;color:#12181d} .hvac .modes button.sel.heat{color:#a83c06} .hvac .modes button.sel.cool{color:#0d4f9e} .hvac .modes button.sure{background:var(--lit);color:var(--lit-ink)}
  .tcs{display:grid;gap:8px} .tc{background:var(--tile);border-radius:12px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:16px;min-width:0} .tc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .tc b{font-size:18px;flex:none}
  .hums.narrow .tile.hum{gap:6px} .hums.narrow .hum button:not(.t){width:42px}
  .hums{display:grid;grid-auto-rows:minmax(0,1fr);gap:12px;min-width:0}
  .tile.hum{flex-direction:row;align-items:center;justify-content:flex-start;gap:8px;padding:6px 10px}
  .hum button{height:100%;max-height:60px;width:50px;border-radius:12px;background:var(--tile2);font-size:28px;flex:none;display:flex;align-items:center;justify-content:center}
  .hum .pw.on{background:var(--lit);color:var(--lit-ink)} .hum .pw ha-icon{--mdc-icon-size:28px}
  .hum .t{flex:1;min-width:0;width:auto;display:block;background:none;font-size:inherit;border-radius:8px;height:auto}
  .hum .t b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hum .t .sub{font-size:15px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .hum strong{font-size:24px;min-width:54px;text-align:center}
  .thermo .sub{white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:5px} .thermo .sub ha-icon{--mdc-icon-size:22px}
  .cam{position:relative;border-radius:var(--r);overflow:hidden;background:#000;padding:0;min-width:0;min-height:0}
  .cam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .cam span{position:absolute;left:0;right:0;bottom:0;padding:26px 16px 12px;font-size:20px;font-weight:600;
    background:linear-gradient(transparent,rgba(0,0,0,.8))}
  .root.wxon{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  .wx{display:flex;flex-direction:column;gap:14px;padding:16px 24px 20px;min-width:0;min-height:0}
  .wx .wh{display:flex;align-items:center;gap:22px;flex:none} .wx .wh .cur{display:flex;align-items:center;gap:14px;min-width:0} .wx .wh .cur ha-icon{--mdc-icon-size:64px}
  .wx .wh .cur strong{font-size:60px;line-height:1} .wx .wh .cur b{font-size:26px;display:block;line-height:1.15} .wx .clock{margin-left:auto}
  .wx .bk{height:72px;padding:0 26px 0 18px;border-radius:var(--r);background:var(--ink);color:#12181d;font-size:22px;font-weight:700;display:flex;align-items:center;gap:8px;flex:none}
  .wx .bk ha-icon{--mdc-icon-size:34px}
  .wx .pan{background:var(--tile);border-radius:var(--r);padding:14px 8px;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));flex:none;min-height:0}
  .skyon .wx .pan{background:rgba(20,26,32,.8)} .skyon .wx .wh{text-shadow:0 1px 5px rgba(0,0,0,.65)} .skyon .wx .bk{text-shadow:none} .skyon .wx .wh .sub{color:#eef3f7}
  .wx .pan>div{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;min-height:0;text-align:center;white-space:nowrap}
  .wx .pan b{font-size:21px;font-weight:600} .wx .pan .sub{font-size:16px} .wx .wet{font-size:16px;color:#8cc8ff;min-height:20px}
  .wx .pan ha-icon{--mdc-icon-size:34px} .wx .days{flex:1} .wx .days b{font-size:23px}
  .wx .rng{flex:1;min-height:24px;width:10px;border-radius:5px;background:rgba(255,255,255,.13);position:relative}
  .wx .rng i{position:absolute;left:0;right:0;border-radius:5px;background:linear-gradient(#ffb95e,#7fbcff);min-height:10px}
  .wx .msg{flex:1;display:flex;align-items:center;justify-content:center;font-size:22px}
  .top .calb{width:56px;height:56px;border-radius:14px;background:var(--tile);display:flex;align-items:center;justify-content:center;margin-left:-10px;flex:none}
  .skyon .top .calb{background:rgba(20,26,32,.6)}
  .chip small{font-size:14px;font-weight:500} button.chip{text-align:left} button.chip b{gap:6px} .chip b span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .grid.row .chip{padding:6px 10px} .grid.row .chip .sub{font-size:14px;line-height:18px} .grid.row .chip b{font-size:17px;line-height:24px;margin-top:2px} .grid.row .chip ha-icon{--mdc-icon-size:22px;flex:none}
  .chip.run{background:var(--lit)!important;color:var(--lit-ink)} .chip.run .sub{color:#5a4410}
  .glance{display:grid;gap:12px} .gl{background:var(--tile);border-radius:var(--r);padding:8px 14px;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;text-align:left}
  .glance.small .gl{padding:0 14px;justify-content:center} .glance.small .gh{margin:0;height:44px}
  .skyon .gl{background:rgba(20,26,32,.87)}
  .gh{display:flex;align-items:center;gap:8px;height:24px;margin-bottom:2px;flex:none;width:100%} .gh b{font-size:17px} .gh ha-icon{--mdc-icon-size:22px} .gh .sub{font-size:15px} .gh .go{margin-left:auto;color:var(--dim)}
  .ghb{background:none;border-radius:8px;flex:none;width:100%;text-align:left}
  .up{display:flex;align-items:center;gap:9px;height:22px;font-size:15px;white-space:nowrap;width:100%;flex:none} .up .d{width:80px;flex:none;color:var(--dim)} .up i{width:11px;height:11px;border-radius:50%;background:var(--c);flex:none} .up .a{width:68px;flex:none} .up .n{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600}
  .lg{display:grid;gap:6px;grid-auto-rows:minmax(0,1fr);flex:1;min-height:0;margin-top:2px}
  .li1{display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:0;overflow:hidden;border-radius:10px;background:rgba(255,255,255,.07);padding:0 10px;text-align:left}
  .li1.tall{justify-content:flex-start;padding:8px 10px} .li1.tall .lt{margin-bottom:2px} .li1.tall .sub{line-height:20px;font-size:15px} .li1 .it{color:var(--ink)} .glance.tall .up{height:26px;font-size:16px} .glance.tall .up .d{width:88px} .glance.tall .up .a{width:74px}
  .li1 .lt{display:flex;gap:6px;width:100%} .li1 b,.li1 .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:19px} .li1 b{font-size:15px;flex:1;min-width:0} .li1 .sub{font-size:14px;width:100%} .li1 em{font-style:normal;font-weight:700;font-size:16px;line-height:19px;flex:none}
  .hum .lim{opacity:.4}
  .cal{display:grid;grid-template-columns:clamp(210px,22%,290px) minmax(0,1fr);min-width:0;min-height:0;background:var(--bg);position:relative}
  .cal.solo{grid-template-columns:minmax(0,1fr)}
  .cal .drw{position:absolute;inset:0;z-index:2;display:flex} .cal .drw .side{position:relative;width:clamp(260px,30%,340px);box-shadow:0 0 30px rgba(0,0,0,.6)}
  .cal .drw .shut{position:absolute;inset:0;background:rgba(0,0,0,.45);border-radius:0}
  .cal .side{background:#171d23;padding:14px 12px;display:flex;flex-direction:column;gap:4px;min-height:0;min-width:0}
  .cal .bk{margin-bottom:6px;height:60px;border-radius:var(--r);background:var(--ink);color:#12181d;font-size:20px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;flex:none}
  .cal .side .cl{height:38px;border-radius:10px;display:flex;align-items:center;gap:10px;padding:0 8px;font-size:16px;flex:none;min-width:0}
  .cal .side .cl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .cal .side .cl.no span{color:var(--dim)}
  .cal .side .cl i{width:24px;height:24px;border-radius:7px;border:2px solid var(--c);flex:none;display:flex;align-items:center;justify-content:center}
  .cal .side .cl:not(.no) i{background:var(--c)} .cal .side .cl i ha-icon{--mdc-icon-size:18px}
  .cal .side .sp{flex:1} .cal .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;flex:none;margin-top:4px}
  .cal .two button,.cal .pg button{height:44px;border-radius:12px;background:var(--tile2);font-size:16px;font-weight:600;text-align:center}
  .cal .pg{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;text-align:center;font-size:15px;flex:none} .cal .pg button{display:flex;align-items:center;justify-content:center}
  .cal .cm{display:flex;flex-direction:column;padding:14px 16px;gap:10px;min-width:0;min-height:0}
  .cal .ch{display:flex;align-items:center;gap:10px;height:60px;flex:none} .cal .ch b{font-size:26px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cal .ch.slim{flex-wrap:wrap;height:112px;gap:8px;align-content:space-between} .cal .ch.slim b{flex:1 0 calc(100% - 200px)} .cal .ch.slim .seg{margin-left:auto}
  .cal .ch button{gap:6px;height:52px;border-radius:14px;background:var(--tile);font-size:17px;font-weight:600;padding:0 14px;display:flex;align-items:center;justify-content:center;flex:none}
  .cal .ch .back{background:var(--ink);color:#12181d;font-weight:700;padding:0 18px 0 10px}
  .cal .seg{display:flex;background:var(--tile);border-radius:14px;flex:none} .cal .seg button{background:none;color:var(--dim)} .cal .seg button.sel{background:var(--ink);color:#12181d}
  .cal .err{font-size:15px;color:var(--bad);flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cal .dow{display:grid;grid-template-columns:44px repeat(7,minmax(0,1fr));gap:4px;height:20px;flex:none;font-size:15px;color:var(--dim);text-align:center}
  .cal .mon{display:grid;grid-template-columns:44px repeat(7,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:4px;flex:1;min-height:0}
  .cal .mon>button{background:var(--tile);border-radius:10px;padding:3px 4px;display:flex;flex-direction:column;gap:2px;min-width:0;min-height:0;overflow:hidden;justify-content:flex-start}
  .cal .mon>button{touch-action:manipulation} .cal .mon>.today{background:#4a4024;box-shadow:inset 0 0 0 3px var(--lit)} .cal .mon>.pick{box-shadow:inset 0 0 0 3px #fff}
  .cal .mon>.wb{background:var(--tile2);align-items:center;justify-content:center;font-size:15px;font-weight:600;gap:4px;padding:0} .cal .wb span{writing-mode:vertical-rl;transform:rotate(180deg)} .cal .wb ha-icon{--mdc-icon-size:22px}
  .cal .mon>.out{background:#151a1f} .cal .mon>.out>*{opacity:.55}
  .cal .dn{font-size:15px;font-weight:600;height:24px;min-width:24px;padding:0 5px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex:none;align-self:flex-start} .cal .dn.now{background:var(--lit);color:var(--lit-ink)}
  .cal .ev{display:block;height:21px;line-height:21px;font-size:14px;border-radius:5px;padding:0 5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:none;min-width:0;width:100%}
  .cal .ev.fill{background:var(--c);color:var(--i)} .cal .ev:not(.fill)::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c);margin-right:5px}
  .cal .ev em{font-style:normal;opacity:.75} .cal .more{font-size:13px;line-height:18px;color:var(--dim);padding-left:5px;flex:none}
  .cal .wk{display:grid;grid-template-columns:48px repeat(var(--n),minmax(0,1fr));gap:4px;flex:none}
  .cal .wk .wd{height:46px;border-radius:10px;background:var(--tile);text-align:center;font-size:16px;font-weight:600} .cal .wk .wd.now{background:var(--lit);color:var(--lit-ink)}
  .cal .ad{display:flex;flex-direction:column;gap:2px;min-width:0} .cal .ad button.ev{height:28px;line-height:28px} .cal .one .ad{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
  .cal .tg{display:grid;grid-template-columns:48px repeat(var(--n),minmax(0,1fr));gap:4px;flex:1;min-height:0;position:relative}
  .cal .tg .hr{position:relative} .cal .tg .hr span{position:absolute;right:4px;transform:translateY(-50%);font-size:13px;color:var(--dim);white-space:nowrap}
  .cal .tg .col{position:relative;background:repeating-linear-gradient(var(--line) 0 1px,transparent 1px calc(100%/var(--h)));--line:#2c363f;background-color:var(--tile);border-radius:8px;overflow:hidden;min-width:0}
  .cal .tg .col.today{background-color:#4a4024;--line:#6a5c36;box-shadow:inset 0 0 0 3px var(--lit)} .cal .ad.today{background:#4a4024;border-radius:8px;padding:3px}
  .cal .tb{position:absolute;border-radius:6px;padding:2px 6px;font-size:14px;line-height:17px;min-height:22px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;background:var(--c);color:var(--i);border:1px solid var(--tile)} .cal .one .tb{font-size:17px;line-height:21px;min-height:26px}
  .cal .tb em{font-style:normal;font-weight:400} .cal .tb b{font-weight:600;flex:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cal .nl{position:absolute;left:0;right:0;height:2px;background:#ff5f4a;z-index:1;pointer-events:none}
  .cal .dim{position:absolute;inset:0;background:rgba(0,0,0,.6);z-index:2;display:flex;align-items:center;justify-content:center;padding:24px}
  .cal .det{background:var(--tile2);border-radius:var(--r);padding:24px;width:min(560px,100%);display:flex;flex-direction:column;gap:12px;font-size:18px;overflow-wrap:anywhere} .cal .det h3{font-size:26px;line-height:1.2}
  .cal .det p{display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden} .cal .det .in{display:flex;gap:10px;align-items:center} .cal .det .in i{width:16px;height:16px;border-radius:5px;background:var(--c);flex:none}
  .top>.dt{min-width:0;flex:none}
  .ppl{display:flex;gap:4px;min-width:0} .pp{width:58px;flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border-radius:10px;padding:0;text-align:center}
  .pp .av{position:relative;width:42px;height:42px;display:block} .pp .fc{width:42px;height:42px;border-radius:50%;background:var(--c);color:var(--i);font-size:21px;font-weight:700;display:flex;align-items:center;justify-content:center;overflow:hidden;text-shadow:none}
  .pp .fc img{width:100%;height:100%;object-fit:cover} .pp .fc ha-icon{--mdc-icon-size:26px}
  .pp i{position:absolute;right:-7px;bottom:-3px;width:21px;height:21px;border-radius:50%;background:#1f9d55;color:#fff;border:2px solid #14191e;display:flex;align-items:center;justify-content:center;text-shadow:none} .pp i ha-icon{--mdc-icon-size:14px}
  .pp .pn{font-size:14px;line-height:17px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pp:not(.home) .fc{background:#4a5560;color:#cfd8df} .pp:not(.home) .fc img{filter:grayscale(1);opacity:.6} .pp:not(.home) .pn{color:var(--dim);font-weight:400} .skyon .pp:not(.home) .pn{color:#dde5eb}
  .pp.away i,.pp.unknown i{background:#77838d} .pp.zone i{background:#2f7de1}
  .ppl.bare{gap:0} .ppl.bare .pp{width:var(--pw)} .ppl.bare .pn{display:none} .ppl.bare .av,.ppl.bare .fc{width:34px;height:34px} .ppl.bare .fc{font-size:17px} .ppl.bare i{width:18px;height:18px;right:-5px} .ppl.bare i ha-icon{--mdc-icon-size:12px} .top .dt div,.top .r .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .top>.r{flex:none}
  .top .calb+.calb{margin-left:-8px}
  .cal .side .cl.ls{height:52px;border-radius:14px;background:var(--tile);padding:0 14px;font-weight:600;justify-content:space-between} .cal .side .cl.ls.sel{background:var(--lit);color:var(--lit-ink)} .cal .side .cl.ls b{flex:none}
  .lin{display:flex;gap:10px;height:64px;flex:none} .lin input{flex:1;min-width:0;border:0;border-radius:14px;background:var(--tile2);color:var(--ink);font:inherit;font-size:20px;padding:0 18px;outline:none} .lin input:focus{box-shadow:inset 0 0 0 2px var(--lit)} .lin input::placeholder{color:var(--dim)}
  .lin button{border-radius:14px;background:var(--tile2);font-weight:600;padding:0 20px;display:flex;align-items:center;gap:8px;flex:none} .lin .sv{background:var(--lit);color:var(--lit-ink)} .lin .mic{background:var(--ink);color:#12181d} .lin .mic.on{background:#d0271b;color:#fff;animation:mic 1.2s ease-in-out infinite alternate}
  @keyframes mic{to{box-shadow:0 0 0 7px rgba(208,39,27,.35)}} @media (prefers-reduced-motion:reduce){.lin .mic.on{animation:none}}
  .lnote{height:44px;flex:none;display:flex;align-items:center;gap:14px;font-size:17px;color:var(--dim);min-width:0} .lnote span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .lnote.hi{color:var(--ink);font-weight:600} .lnote button{height:44px;border-radius:12px;background:var(--lit);color:var(--lit-ink);padding:0 18px;font-weight:700;flex:none}
  .lit2{display:grid;grid-auto-flow:column;gap:8px;grid-auto-rows:58px}
  .li{background:var(--tile);border-radius:14px;display:flex;align-items:center;min-width:0;height:58px} .li.hit{box-shadow:inset 0 0 0 2px var(--lit)} .li.wait{opacity:.55}
  .li button{height:58px;display:flex;align-items:center;gap:12px;flex:none} .li .tk{width:52px;justify-content:center} .li .nm{flex:1;min-width:0} .li .nm div{min-width:0} .li .nm b,.li .nm .sub{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .li .nm b{font-size:18px;font-weight:600;line-height:1.25} .li .nm .sub{font-size:14px}
  .li .tk ha-icon{--mdc-icon-size:26px;color:var(--dim);flex:none} .li.dn2 .nm b{color:var(--dim);text-decoration:line-through} .li .rm{width:58px;justify-content:center;color:var(--dim)}
  .cal .det>button{height:60px;border-radius:14px;background:var(--ink);color:#12181d;font-weight:700;text-align:center;margin-top:6px}
  .ring{position:absolute;inset:0;z-index:2;background:var(--bg);display:flex;flex-direction:column;gap:12px;padding:16px 24px}
  .ring .rh{display:flex;align-items:center;gap:14px;flex:none} .ring .rh>ha-icon{--mdc-icon-size:40px;color:var(--lit)} .ring .rh b{font-size:28px;line-height:1.1;display:block}
  .ring .vid{flex:1;min-height:0;position:relative;border-radius:var(--r);overflow:hidden;background:#000}
  .ring .vid img,.ring .live,.ring .live>*{position:absolute;inset:0;width:100%;height:100%} .ring .vid img{object-fit:contain}
  .ring .rb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px;flex:none}
  .ring .rb button{height:72px;border-radius:var(--r);background:var(--tile2);font-size:20px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px}
  .ring .rq{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:12px;flex:none}
  .ring .rq button{min-height:72px;border-radius:var(--r);background:var(--tile);font-size:18px;font-weight:600;line-height:1.2;padding:8px 12px;text-align:center}
  .ring .rq button.on{background:var(--lit);color:var(--lit-ink)} .ring .rq button:disabled:not(.on){opacity:.5}
  .ring .rb button.on{background:var(--lit);color:var(--lit-ink)}
  .nav{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;padding:8px 24px 16px}
  .nav button{min-height:68px;border-radius:var(--r);background:var(--tile);display:flex;align-items:center;justify-content:center;
    gap:9px;font-size:18px;font-weight:600;color:var(--dim)}
  .nav button.sel{background:var(--ink);color:#12181d}
  .wide{border-radius:var(--r);background:var(--tile2);height:56px;padding:0 24px;font-weight:600;text-align:center}
  .wide.sure{background:#fff;color:#12181d}
  .ask{position:absolute;top:15px;right:20px;z-index:5;width:58px;height:58px;border-radius:50%;background:#1f6fe0;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.35)} .ask ha-icon{--mdc-icon-size:32px}
  .ask.on{background:#d0271b;animation:mic 1.2s ease-in-out infinite alternate}
  .askon .top{padding-right:92px;gap:20px} .askon .wx .wh,.askon .ring .rh{padding-right:68px} .askon .cal .ch{padding-right:74px}
  .asay{position:absolute;top:86px;right:20px;z-index:5;width:min(560px,calc(100% - 40px));background:#f4f6f8;color:#12181d;border-radius:var(--r);padding:16px 8px 16px 20px;display:flex;gap:8px;align-items:flex-start;box-shadow:0 8px 30px rgba(0,0,0,.5)}
  .asay>div{flex:1;min-width:0;overflow-wrap:anywhere} .asay .sub{display:block;color:#4d5a65;font-size:17px;margin-bottom:6px} .asay b{font-size:21px;font-weight:600;line-height:1.35;display:-webkit-box;-webkit-line-clamp:12;-webkit-box-orient:vertical;overflow:hidden} .asay b.bad{color:#a81d12}
  .asay button{width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:14px;margin:-8px 0} .asay button ha-icon{--mdc-icon-size:28px}
  @media (prefers-reduced-motion:reduce){.ask.on{animation:none}}
  .pinp{position:absolute;inset:0;z-index:4;background:rgba(8,11,14,.93);display:flex;align-items:center;justify-content:center;padding:16px}
  .pinp>div{width:min(400px,100%);height:min(680px,100%);display:flex;flex-direction:column;gap:12px} .pinp h3{font-size:26px;text-align:center} .pinp .msg{min-height:24px;text-align:center;font-size:17px;line-height:1.25;color:var(--dim)} .pinp .msg.bad{color:var(--bad);font-weight:600}
  .pinp .pad{grid-template-rows:repeat(5,minmax(0,1fr))} .pinp .pad button{background:var(--tile2);min-height:0} .pinp .pad .go{grid-column:span 2;background:var(--ink);color:#12181d;font-size:24px;font-weight:700} .pinp .pad .small{font-size:20px} .pinp .dots{background:var(--tile);flex:none}
  .toast{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);background:#fff;color:#12181d;border-radius:14px;
    padding:16px 24px;font-weight:600;z-index:3;max-width:80%}
  @media (max-height:770px){.clock{font-size:44px}.alarm{padding:14px;gap:10px}.state ha-icon{--mdc-icon-size:36px}
    .state b{font-size:25px}.tile{padding:8px 14px;gap:4px}.tile>ha-icon{--mdc-icon-size:30px}
    .nav button{min-height:60px}.nav{padding-bottom:12px}.top{padding-top:10px}.body{gap:11px}}
  @media (orientation:portrait){.askon:not(.wxon) .top{padding-right:24px}.root:not(.wxon) .asay{top:calc(max(420px,44%) + 12px)}.root{grid-template-columns:1fr;grid-template-rows:minmax(420px,44%) 1fr}
    .arm{grid-template-columns:repeat(3,1fr)}.arm button{flex-direction:column;justify-content:center;font-size:24px;padding:8px;gap:10px;text-align:center}
    .arm button.sure{font-size:20px}.arm button.cancel{grid-column:1/-1}
    .nav button{flex-direction:column;gap:2px;font-size:16px;padding:6px 0}}
  `;

  class HouseTabletCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${CSS}${SKY_CSS}</style><div class="sky" aria-hidden="true" hidden></div><div class="root"></div>`;
      this._root = this.shadowRoot.querySelector(".root");
      this._sky = this.shadowRoot.querySelector(".sky");
      this._tab = "home";
      this._pin = "";
      this._msg = "";
      this._sure = null;
      this._target = {};
      this._modes = {};
      this._side = {};
      this._room = null;
      this._all = false; // the list of rooms, when rooms_card takes its place
      this._page = {};
      this._w = 900;
      this._ht = 560;
      this._camTick = Date.now();
      this._lastTouch = Date.now();
      const r = this._root;
      r.addEventListener("pointerdown", (e) => this._down(e));
      r.addEventListener("pointermove", (e) => {
        if (this._hold && Math.hypot(e.clientX - this._hx, e.clientY - this._hy) > 12) this._endHold();
      });
      r.addEventListener("pointerup", () => this._endHold());
      r.addEventListener("pointercancel", () => this._endHold());
      r.addEventListener("contextmenu", (e) => e.target.tagName !== "INPUT" && e.preventDefault());
      r.addEventListener("click", (e) => this._click(e));
      r.addEventListener("input", () => {
        this._lastTouch = Date.now();
        this._draw();
      });
      r.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing && this._ls && e.target.tagName === "INPUT") this._ls.edit ? this._editSave() : this._listTyped("add");
      });
      this._onKey = (e) => this._key(e);
      this._onSize = () => this._size();
    }

    static getStubConfig() {
      return { alarm: { entity: "alarm_control_panel.house_alarm" } };
    }

    setConfig(c) {
      if (!c || !c.alarm || !c.alarm.entity) throw new Error("Set alarm.entity in the card configuration");
      this._c = c;
      if (this._tab === "security" && !c.security_tab) this._tab = "home";
      this._fullscreen();
      this._draw();
    }

    set hass(h) {
      this._h = h;
      this._watchAlarm();
      this._watchBell();
      this._draw();
    }

    getCardSize() {
      return 12;
    }

    connectedCallback() {
      window.addEventListener("keydown", this._onKey);
      window.addEventListener("resize", this._onSize);
      this._timer = setInterval(() => this._tick(), 1000);
      this._fullscreen();
      requestAnimationFrame(this._onSize);
      setTimeout(this._onSize, 600);
    }

    disconnectedCallback() {
      window.removeEventListener("keydown", this._onKey);
      window.removeEventListener("resize", this._onSize);
      clearInterval(this._timer);
      this._pin = "";
      this._menus = false;
      this._setFull(false);
      this._closeRing();
      this._closePage();
      this._askClose();
    }

    /* fullscreen: true hides Home Assistant's sidebar and top bar while this card is showing.
       Holding the clock brings them back until the card is left alone for two minutes. */
    _fullscreen() {
      if (!this.isConnected) return;
      const root = this._huiRoot();
      const editing = !!root?.shadowRoot?.querySelector(".edit-mode");
      if (editing) this._lastTouch = Date.now();
      if (this._menus && Date.now() - this._lastTouch > 120000) this._menus = false;
      this._setFull(!!(this._c?.fullscreen && root && !this._menus && !editing), root);
    }
    _huiRoot() {
      let n = this;
      while (n && n.localName !== "hui-root") n = n.assignedSlot || n.parentNode || n.host;
      return n || null;
    }
    _setFull(on, root) {
      if (on === !!this._full && (!on || this._full.parentNode === root.shadowRoot)) return;
      this._full?.remove();
      const was = !!this._full;
      this._full = null;
      if (on) {
        this._full = document.createElement("style");
        this._full.textContent = "div:not(.edit-mode)>.header{display:none!important} div:not(.edit-mode)>hui-view-container{padding-top:var(--safe-area-inset-top,0px)!important}";
        root.shadowRoot.append(this._full);
      }
      // Home Assistant's own kiosk switch, which hides the sidebar. Leave it alone if something else turned it on.
      if (on && !was) this._kiosk = !(document.querySelector("home-assistant")?.hass || this._h)?.kioskMode; // the live value: this card's copy is old after it was off screen
      if (on !== was && this._kiosk) window.dispatchEvent(new CustomEvent("hass-kiosk-mode", { detail: { enable: on } }));
      requestAnimationFrame(this._onSize);
      setTimeout(this._onSize, 400);
    }

    _size() {
      const top = Math.max(0, this.getBoundingClientRect().top);
      this.style.height = `${Math.max(480, window.innerHeight - top)}px`;
      this._draw();
    }

    _tick() {
      const now = Date.now();
      if (this._pin && now - this._lastTouch > 20000) this._pin = "";
      const busy = this._solo() && ["arming", "pending", "triggered"].includes(this._s(this._c?.alarm.entity)?.state); // keep the keypad up
      if (!busy && (this._tab !== "home" || this._wx || this._cal || this._ls) && now - this._lastTouch > 120000) {
        this._closePage();
        this._tab = "home";
        this._room = null;
        this._all = false;
        this._page = {};
      }
      if (this._cal?.side && now - this._lastTouch > 20000) this._cal.side = false;
      if (this._pinAsk && !this._pinAsk.busy && now - this._lastTouch > 30000) this._pinAsk = null;
      if (this._sure && now > this._sure.until) this._sure = null;
      if (this._ring && now - Math.max(this._ring.at, this._ring.touched) > (this._c.doorbell?.seconds || 60) * 1000) this._closeRing();
      if (this._as && !this._as.voice && this._as.audio.paused && now > this._as.until) this._askClose();
      if (this._toast && now > this._toast.until) this._toast = null;
      if (this._check && now > this._check.until) {
        if (this._check.cancel) this._askPin();
        else {
          this._check = null;
          this._msg = "No answer from the alarm. Try again.";
        }
      }
      if (now - this._camTick > 5000) this._camTick = now;
      this._fullscreen();
      this._draw();
    }

    /* ---------- state helpers ---------- */
    _s(id) {
      return this._h && this._h.states[id];
    }
    _name(it) {
      const s = this._s(it.entity);
      return it.name || (s && s.attributes.friendly_name) || it.entity;
    }
    _visible(it) {
      return !it.show_when || this._s(it.show_when)?.state === "on";
    }
    _call(domain, service, data) {
      return Promise.resolve(this._h.callService(domain, service, data)).catch((e) => {
        this._say(`That didn't work: ${(e && e.message) || "Home Assistant refused it"}`);
        throw e;
      });
    }
    _say(text) {
      this._toast = { text, until: Date.now() + 5000 };
      this._draw();
    }
    _armed(st) {
      return !!st && st !== "disarmed" && !DEAD.includes(st);
    }
    _wrong() {
      return parseInt(this._s(this._c.alarm.wrong_pin_sensor)?.state, 10) || 0;
    }
    _openDoors() {
      return (this._c.security || []).filter((d) => d.warn !== false && this._isOpen(d));
    }
    _isOpen(d) {
      return ["on", "open", "opening"].includes(this._s(d.entity)?.state);
    }
    _watchAlarm() {
      if (!this._c) return;
      const st = this._s(this._c.alarm.entity)?.state;
      if (this._check) {
        if (st === "disarmed") {
          this._check = null;
          this._msg = "";
        } else if (this._wrong() > this._check.wrong) {
          if (this._check.cancel) this._askPin();
          else {
            this._check = null;
            this._msg = "Wrong PIN. Try again.";
          }
        }
      }
      if (st !== this._was) {
        if (st === "disarmed") {
          this._pin = "";
          this._msg = "";
        }
        // The alarm panel comes back whenever it needs someone.
        if (["arming", "pending", "triggered"].includes(st)) {
          this._closePage();
          this._toAlarm();
        }
        if (st === "arming") this._armingAt = Date.now();
        else this._needPin = false;
        // Never leave the keypad waiting on a cancel once the alarm is armed or going off.
        if (this._armed(st) && !["arming", "disarming"].includes(st) && this._check?.cancel) {
          this._check = null;
          this._msg = "Too late to cancel";
        }
        this._was = st;
      }
    }

    /* ---------- input ---------- */
    _down(e) {
      this._lastTouch = Date.now();
      if (this._ring && e.target.closest(".ring")) this._ring.touched = Date.now();
      this._held = false;
      if (this._c.fullscreen && e.target.closest(".clock")) {
        this._hx = e.clientX;
        this._hy = e.clientY;
        this._hold = setTimeout(() => {
          this._menus = !this._menus;
          this._fullscreen();
        }, 1000);
        return;
      }
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      if (b.dataset.act === "digit") {
        this._digit(b.dataset.v); // on touch-down, so fast typing never drops a digit
        return;
      }
      if (b.dataset.act === "pdigit") {
        this._pinDigit(b.dataset.v);
        return;
      }
      if (b.dataset.more) {
        this._hx = e.clientX;
        this._hy = e.clientY;
        this._hold = setTimeout(() => {
          this._held = true;
          this._more(b.dataset.more);
        }, 550);
      }
    }
    _endHold() {
      clearTimeout(this._hold);
      this._hold = null;
    }
    /* ---------- forecast page ---------- */
    _openWx() {
      const id = this._c.weather;
      if (this._wx || ["pending", "triggered"].includes(this._s(this._c.alarm.entity)?.state)) return;
      const has = this._s(id)?.attributes.supported_features || 0; // 1 daily, 2 hourly, 4 day and night
      const types = [has & 1 ? "daily" : has & 4 && "twice_daily", has & 2 && "hourly"].filter(Boolean);
      if (!types.length || !this._h.connection) return this._more(id);
      const wx = (this._wx = { subs: [], failed: 0, types });
      this._fc ||= {};
      for (const type of types)
        wx.subs.push(
          this._h.connection
            .subscribeMessage((m) => {
              this._fc[type === "hourly" ? "hourly" : "daily"] = type === "twice_daily" ? this._pairDays(m.forecast || []) : m.forecast || [];
              if (this._wx === wx) this._draw();
            }, { type: "weather/subscribe_forecast", entity_id: id, forecast_type: type })
            .catch(() => {
              wx.failed++;
              if (this._wx === wx) this._draw();
            })
        );
    }
    _closePage() {
      this._pinAsk = null;
      const wx = this._wx;
      this._wx = null;
      this._cal = null;
      const ls = this._ls;
      this._ls = null;
      if (ls) {
        this._endVoice(ls);
        ls.stop?.();
      }
      wx?.subs.forEach((p) => p.then((stop) => stop?.()).catch(() => {}));
    }
    /* Join separate day and night forecasts into one entry per day. */
    _pairDays(list) {
      const out = [];
      for (const f of list) {
        const last = out[out.length - 1];
        if (f.is_daytime === false && last && last.templow == null) last.templow = f.temperature;
        else out.push(f.is_daytime === false ? { ...f, templow: f.temperature } : { ...f });
      }
      return out;
    }
    _wxPage() {
      const s = this._s(this._c.weather);
      const a = s?.attributes || {};
      const W = (c) => WEATHER[c] || ["", "mdi:thermometer"];
      const wide = this.clientWidth || 1000;
      const deg = (n) => (n == null ? "\u2013" : `${Math.round(n)}\u00b0`);
      const wet = (f) => (f.precipitation_probability >= 5 ? `${Math.round(f.precipitation_probability)}%` : "");
      const clock = (t) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      const sun = this._s("sun.sun")?.attributes || {};
      const dir = typeof a.wind_bearing === "number" ? ` ${["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(a.wind_bearing / 45) % 8]}` : "";
      const facts = [
        a.humidity != null && ["Humidity", `${Math.round(a.humidity)}%`],
        a.wind_speed != null && ["Wind", `${Math.round(a.wind_speed)} ${a.wind_speed_unit || ""}${dir}`],
        a.uv_index != null && ["UV index", Math.round(a.uv_index)],
        a.visibility != null && ["Visibility", `${Math.round(a.visibility)} ${a.visibility_unit || ""}`],
        sun.next_rising && ["Sunrise", clock(sun.next_rising)],
        sun.next_setting && ["Sunset", clock(sun.next_setting)],
      ].filter(Boolean);
      const now = Date.now();
      const today = new Date().toDateString();
      const hours = (this._fc.hourly || []).filter((f) => Date.parse(f.datetime) > now - 3600000).slice(0, Math.min(14, Math.floor(wide / 88)));
      const midnight = new Date().setHours(0, 0, 0, 0);
      const days = (this._fc.daily || []).filter((f) => Date.parse(f.datetime) >= midnight).slice(0, Math.min(10, Math.floor(wide / 108)));
      const temps = days.flatMap((f) => [f.temperature, f.templow]).filter((n) => n != null);
      const hi = Math.max(...temps);
      const span = Math.max(1, hi - Math.min(...temps));
      const pan = (cls, list) => (list.length ? `<div class="pan ${cls}" data-key="${cls}" style="--n:${list.length}">${list.join("")}</div>` : "");
      const [name, icon] = W(s?.state);
      const loaded = hours.length || days.length;
      return `<section class="wx" data-key="wx"><div class="wh"><button class="bk" data-act="wxback"><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon><span>Back</span></button>
        <div class="cur"><ha-icon data-leaf icon="${icon}"></ha-icon><strong>${deg(a.temperature)}</strong><div><b>${name}</b>${a.apparent_temperature != null ? `<span class="sub">Feels like ${deg(a.apparent_temperature)}</span>` : ""}</div></div>
        <div class="clock">${clock(now).replace(/\s?([AP]M)/, "<small>$1</small>")}</div></div>` +
        pan("facts", facts.map(([k, v]) => `<div><span class="sub">${k}</span><b>${esc(String(v))}</b></div>`)) +
        pan("hours", hours.map((f) => `<div><span class="sub">${Date.parse(f.datetime) <= now ? "Now" : new Date(f.datetime).toLocaleTimeString("en-US", { hour: "numeric" })}</span><ha-icon data-leaf icon="${W(f.condition)[1]}"></ha-icon><b>${deg(f.temperature)}</b><span class="wet">${wet(f)}</span></div>`)) +
        pan("days", days.map((f) => {
          const d = new Date(f.datetime);
          const low = f.templow ?? f.temperature;
          return `<div><b>${d.toDateString() === today ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" })}</b><ha-icon data-leaf icon="${W(f.condition)[1]}"></ha-icon><span class="wet">${wet(f)}</span><b>${deg(f.temperature)}</b><div class="rng"><i style="top:${(((hi - f.temperature) / span) * 100).toFixed(1)}%;bottom:${(100 - ((hi - low) / span) * 100).toFixed(1)}%"></i></div><span class="sub">${deg(f.templow)}</span></div>`;
        })) +
        (loaded ? "" : `<div class="msg">${this._wx.failed >= this._wx.types.length ? "The forecast couldn't be loaded." : "Loading the forecast\u2026"}</div>`) +
        "</section>";
    }

    /* ---------- calendar page ---------- */
    _calList() {
      const own = this._c.calendar?.colors || {};
      return Object.keys(this._h.states)
        .filter((id) => id.startsWith("calendar.") && !this._h.entities?.[id]?.hidden)
        .map((id) => ({ id, name: this._s(id).attributes.friendly_name || id }))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c, i) => {
          const set = [own[c.id], this._calColors?.[c.id]].find((x) => /^(#[\da-f]{3,8}|[a-z-]+)$/i.test(x || ""));
          // Home Assistant also allows its theme color names, such as deep-purple.
          return { ...c, real: !!set, color: !set ? PALETTE[i % PALETTE.length] : set[0] === "#" ? set : `var(--${set}-color,${PALETTE[i % PALETTE.length]})` };
        });
    }
    _openCal() {
      if (["pending", "triggered"].includes(this._s(this._c.alarm.entity)?.state)) return;
      this._closePage();
      const cal = (this._cal = { view: "month", date: addDays(new Date(), 0), page: 0, side: false, detail: null });
      this._loadCalPrefs().then(() => {
        cal.ready = true;
        if (this._cal === cal) this._draw();
      });
    }
    /* Which calendars are turned on, and their colors. */
    _loadCalPrefs() {
      const pref = { ready: this._calPrefs?.ready || !this._h.callWS };
      this._calPrefs = pref;
      this._calEvents ||= new Map();
      let local = [];
      try {
        local = JSON.parse(localStorage.getItem(CAL_KEY)) || [];
      } catch (_) {}
      this._calHidden ||= new Set(local);
      this._calTouched = false;
      // The choice is kept in the Home Assistant user's profile, so clearing the browser doesn't lose it.
      const chosen = Promise.resolve(this._h.callWS?.({ type: "frontend/get_user_data", key: CAL_KEY }))
        .then((r) => {
          if (Array.isArray(r?.value?.hidden) && !this._calTouched) this._calHidden = new Set(r.value.hidden);
        })
        .catch(() => {})
        .then(() => {
          pref.ready = true;
          this._draw();
        });
      // The Google integration saves each calendar's color here.
      this._h.callWS?.({ type: "config/entity_registry/get_entries", entity_ids: this._calList().map((c) => c.id) })
        .then((r) => {
          this._calColors = Object.fromEntries(Object.entries(r || {}).map(([id, e]) => [id, e?.options?.calendar?.color]));
          this._draw();
        })
        .catch(() => {});
      return chosen;
    }
    _calSave() {
      this._calTouched = true;
      const hidden = [...this._calHidden];
      try {
        localStorage.setItem(CAL_KEY, JSON.stringify(hidden));
      } catch (_) {}
      this._h.callWS?.({ type: "frontend/set_user_data", key: CAL_KEY, value: { hidden } }).catch(() => {});
    }
    _calMove(n) {
      const { view, date } = this._cal;
      this._cal.date = view === "month" ? new Date(date.getFullYear(), date.getMonth() + n, 1) : addDays(date, view === "week" ? n * 7 : n);
    }
    _calDays() {
      const { view, date } = this._cal;
      if (view === "day") return [date];
      const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
      const first = Math.max(0, names.indexOf(this._c.calendar?.first_day || this._h.locale?.first_weekday));
      const from = view === "week" ? date : new Date(date.getFullYear(), date.getMonth(), 1);
      const start = addDays(from, -((from.getDay() - first + 7) % 7));
      if (view === "week") return Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      const weeks = Math.ceil((Math.round((last - start) / 864e5) + 1) / 7);
      return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
    }
    /* Get events for the days on screen, one request per calendar, kept for five minutes. */
    _calLoad(cals, from, to) {
      const now = Date.now();
      const out = { loading: false, failed: [], events: [] };
      const same = new Map();
      if (this._calEvents.size > 400) this._calEvents.clear();
      for (const c of [...cals].sort((a, b) => b.real - a.real)) {
        const key = `${c.id}|${+from}|${+to}`;
        let hit = this._calEvents.get(key);
        if (!hit || (!hit.busy && now - hit.at > (hit.err ? 60000 : 300000))) {
          hit = { at: now, busy: true, err: false, list: hit?.list };
          this._calEvents.set(key, hit);
          const range = `?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`;
          Promise.resolve(this._h.callApi("GET", `calendars/${c.id}${range}`))
            .then((r) => (hit.list = (r || []).map((e) => this._calEvent(e)).filter(Boolean)))
            .catch(() => (hit.err = true))
            .then(() => {
              hit.busy = false;
              hit.at = Date.now();
              this._draw();
            });
        }
        if (hit.busy && !hit.list) out.loading = true;
        if (hit.err) out.failed.push(c.name);
        // The same event on two calendars is shown once.
        for (const e of hit.list || []) {
          if (e.e <= +from || e.s >= +to) continue;
          const k = `${e.title.trim().toLowerCase()}|${e.s}|${e.e}`;
          const twin = same.get(k);
          if (twin) twin.cals.some((x) => x.id === c.id) || twin.cals.push(c);
          else {
            const n = { ...e, cals: [c] };
            same.set(k, n);
            out.events.push(n);
          }
        }
      }
      out.events.sort((a, b) => b.all - a.all || a.s - b.s || b.e - a.e || a.title.localeCompare(b.title));
      return out;
    }
    _calEvent(e) {
      const read = (x) => {
        const t = x?.dateTime || x?.date || x;
        if (typeof t !== "string") return null;
        const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t); // a plain date means midnight here, not in UTC
        return { all: !!d, t: d ? +new Date(+d[1], d[2] - 1, +d[3]) : Date.parse(t) };
      };
      const s = read(e.start);
      const f = read(e.end) || s;
      if (!s || Number.isNaN(s.t) || Number.isNaN(f.t)) return null;
      const end = f.t > s.t ? f.t : s.all ? +addDays(new Date(s.t), 1) : s.t + 60000;
      return { title: e.summary || "Busy", s: s.t, e: end, all: s.all, loc: e.location || "", text: String(e.description || "").replace(/<br\s*\/?>|<\/p>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim() };
    }
    _calPage() {
      const { view, date, detail } = this._cal;
      const W = this.clientWidth || 1000;
      const slim = W < 960;
      const H = (this.clientHeight || 700) - (slim ? 52 : 0);
      const cals = this._calList();
      const on = cals.filter((c) => !this._calHidden.has(c.id));
      const days = this._calDays();
      const end = addDays(days[days.length - 1], 1);
      // Wait for the saved choice, so calendars that are turned off are not fetched first.
      const data = this._cal.ready || !this._h.callWS ? this._calLoad(on, days[0], end) : { loading: true, failed: [], events: [] };
      this._calShown = data.events;
      const today = +addDays(new Date(), 0);
      const fmt = (d, o) => d.toLocaleDateString("en-US", o);
      const time = (t) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(/\s?([AP])M/, (_, x) => `${x.toLowerCase()}m`);
      const paint = (e) => `--c:${esc(e.cals[0].color)};--i:${inkOn(e.cals[0].color)}`;
      const onDay = (d) => {
        const a = +d;
        const b = +addDays(d, 1);
        return data.events.filter((e) => e.s < b && e.e > a);
      };
      const long = (e, d) => e.all || (e.s <= +d && e.e >= +addDays(d, 1)); // fills the whole day
      const idx = (e) => data.events.indexOf(e);

      const per = Math.max(3, Math.floor((H - 28 - 66 - 48 - 52 - 12) / 42));
      const pages = Math.ceil(cals.length / per);
      const page = (this._cal.page = Math.min(Math.max(0, this._cal.page), Math.max(0, pages - 1)));
      // The list of calendars opens over the calendar and closes again by itself.
      const side = !this._cal.side ? "" : `<div class="drw" data-key="drw"><button class="shut" data-act="calside" aria-label="Close the list of calendars"></button><div class="side"><button class="bk" data-act="calside"><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon><span>Close</span></button>
        ${cals.slice(page * per, page * per + per).map((c) => {
          const off = this._calHidden.has(c.id);
          return `<button class="cl ${off ? "no" : ""}" data-key="${c.id}" data-act="caltog" data-v="${c.id}" role="checkbox" aria-checked="${!off}" style="--c:${esc(c.color)}"><i style="color:${inkOn(c.color)}">${off ? "" : `<ha-icon data-leaf icon="mdi:check"></ha-icon>`}</i><span>${esc(c.name)}</span></button>`;
        }).join("")}<div class="sp"></div>
        ${pages > 1 ? `<div class="pg"><button data-act="calpage" data-v="-1" aria-label="Previous calendars" ${page ? "" : "disabled"}><ha-icon data-leaf icon="mdi:chevron-up"></ha-icon></button><span>${page + 1} of ${pages}</span><button data-act="calpage" data-v="1" aria-label="More calendars" ${page < pages - 1 ? "" : "disabled"}><ha-icon data-leaf icon="mdi:chevron-down"></ha-icon></button></div>` : ""}
        <div class="two"><button data-act="calall" data-v="all">All</button><button data-act="calall" data-v="none">None</button></div></div></div>`;

      const l = days[days.length - 1];
      const title = view === "month" ? fmt(date, { month: "long", year: "numeric" })
        : view === "day" ? fmt(date, { weekday: W < 1100 ? "short" : "long", month: W < 1100 ? "short" : "long", day: "numeric", year: "numeric" })
        : `${fmt(days[0], { month: "short", day: "numeric" })} \u2013 ${fmt(l, { month: "short", day: "numeric", year: "numeric" })}`;
      const head = `<div class="ch ${slim ? "slim" : ""}"><button class="back" data-act="wxback"><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon><span>Back</span></button><button data-act="calside" aria-label="Choose calendars" aria-expanded="${!!this._cal.side}"><ha-icon data-leaf icon="mdi:format-list-checkbox"></ha-icon>${W < 1200 ? "" : "<span>Calendars</span>"}</button><b>${title}</b><button data-act="calnav" data-v="-1" aria-label="Previous ${view}"><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon></button><button data-act="calnow">Today</button><button data-act="calnav" data-v="1" aria-label="Next ${view}"><ha-icon data-leaf icon="mdi:chevron-right"></ha-icon></button>
        <div class="seg">${["month", "week", "day"].map((x) => `<button data-act="calview" data-v="${x}" class="${x === view ? "sel" : ""}">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div></div>`;
      const note = data.failed.length ? `<div class="err" data-key="err">Couldn't load: ${esc(data.failed.join(", "))}</div>`
        : data.loading ? `<div class="err" data-key="err" style="color:var(--dim)">Loading events\u2026</div>`
        : !on.length ? `<div class="err" data-key="err" style="color:var(--dim)">No calendars are turned on. Tap the list button at the top to choose some.</div>` : "";

      let body;
      if (view === "month") {
        const rows = days.length / 7;
        const cell = (H - 28 - 60 - 20 - 20 - (note ? 30 : 0) - 4 * (rows - 1)) / rows;
        const fit = Math.max(1, Math.floor((cell - 32) / 23));
        body = `<div class="dow"><span></span>${days.slice(0, 7).map((d) => `<span>${fmt(d, { weekday: "short" })}</span>`).join("")}</div><div class="mon" data-key="mon">${days.map((d, i) => {
          const ev = onDay(d);
          const pick = (kind) => (this._cal.tap?.key === `${kind}${+d}` ? "pick" : "");
          const week = i % 7 ? "" : `<button class="wb ${pick("week")}" data-act="calpick" data-d="week" data-v="${+d}" aria-label="Week of ${fmt(d, { month: "long", day: "numeric" })}, double-tap to open"><ha-icon data-leaf icon="mdi:chevron-right"></ha-icon><span>Week</span></button>`;
          const show = ev.length > fit ? ev.slice(0, fit - 1) : ev;
          return `${week}<button data-act="calpick" data-d="day" data-v="${+d}" class="${d.getMonth() !== date.getMonth() ? "out" : ""} ${+d === today ? "today" : ""} ${pick("day")}"><span class="dn ${+d === today ? "now" : ""}">${d.getDate()}</span>${show.map((e) =>
            `<span class="ev ${long(e, d) ? "fill" : ""}" style="${paint(e)}">${long(e, d) || e.s < +d ? "" : `<em>${time(e.s)}</em> `}${esc(e.title)}</span>`).join("")}${show.length < ev.length ? `<span class="more">+${ev.length - show.length} more</span>` : ""}</button>`;
        }).join("")}</div>`;
      } else {
        const one = view === "day";
        const cap = one ? 8 : 3;
        const cols = days.map((d) => {
          const ev = onDay(d);
          const at = (t) => (new Date(t) - d) / 36e5;
          return {
            d,
            all: ev.filter((e) => long(e, d)),
            timed: ev.filter((e) => !long(e, d)).map((e) => ({ e, a: Math.max(0, e.s <= +d ? 0 : at(e.s)), b: Math.min(24, at(e.e)) })).sort((x, y) => x.a - y.a || y.b - x.b),
          };
        });
        const timed = cols.flatMap((c) => c.timed);
        const h0 = Math.min(7, ...timed.map((x) => Math.floor(x.a)));
        const h1 = Math.max(21, ...timed.map((x) => Math.ceil(x.b)));
        const span = h1 - h0;
        const pos = (h) => `${(((h - h0) / span) * 100).toFixed(2)}%`;
        for (const c of cols) {
          // Events that overlap sit side by side.
          let group = [];
          let until = -1;
          const close = () => group.forEach((x) => (x.of = Math.max(...group.map((y) => y.lane)) + 1));
          for (const x of c.timed) {
            if (x.a >= until) {
              close();
              group = [];
              until = -1;
            }
            const used = group.filter((y) => Math.max(y.b, y.a + 0.7) > x.a).map((y) => y.lane);
            x.lane = 0;
            while (used.includes(x.lane)) x.lane++;
            group.push(x);
            until = Math.max(until, x.b, x.a + 0.7);
          }
          close();
        }
        const nowH = (Date.now() - today) / 36e5;
        body = `<div class="wk ${one ? "one" : ""}" style="--n:${days.length}" data-key="wk"><span></span>${one ? "" : cols.map((c) => `<button class="wd ${+c.d === today ? "now" : ""}" data-act="calday" data-v="${+c.d}">${fmt(c.d, { weekday: "short" })} ${c.d.getDate()}</button>`).join("") + "<span></span>"}${cols.map((c) => {
          const show = c.all.length > cap ? c.all.slice(0, cap - 1) : c.all;
          return `<div class="ad ${!one && +c.d === today ? "today" : ""}">${show.map((e) => `<button class="ev fill" data-act="calev" data-v="${idx(e)}" style="${paint(e)}">${esc(e.title)}</button>`).join("")}${show.length < c.all.length ? `<span class="more">+${c.all.length - show.length} more</span>` : ""}</div>`;
        }).join("")}</div>
        <div class="tg ${one ? "one" : ""}" data-key="tg" style="--n:${days.length};--h:${span}"><div class="hr">${Array.from({ length: span - 1 }, (_, i) => h0 + i + 1).filter((h) => (H < 760 || span > 16 ? h % 2 === 0 : true)).map((h) => `<span style="top:${pos(h)}">${h % 12 || 12} ${h < 12 ? "AM" : "PM"}</span>`).join("")}</div>${cols.map((c) =>
          `<div class="col ${!one && +c.d === today ? "today" : ""}">${c.timed.map((x) => `<button class="tb" data-act="calev" data-v="${idx(x.e)}" style="${paint(x.e)};top:${pos(x.a)};height:${(((x.b - x.a) / span) * 100).toFixed(2)}%;left:${((x.lane / x.of) * 100).toFixed(2)}%;width:${(100 / x.of).toFixed(2)}%">${((x.b - x.a) / span) * (H - 210) < (one ? 48 : 40) ? `<b>${one ? `<em>${time(x.e.s)}</em> ` : ""}${esc(x.e.title)}</b>` : `<b>${esc(x.e.title)}</b><span>${time(x.e.s)}${one && x.e.loc ? `, ${esc(x.e.loc)}` : ""}</span>`}</button>`).join("")}${+c.d === today && nowH >= h0 && nowH <= h1 ? `<div class="nl" style="top:${pos(nowH)}"></div>` : ""}</div>`).join("")}</div>`;
      }

      let box = "";
      if (detail) {
        const s = new Date(detail.s);
        const last = new Date(detail.all ? detail.e - 1 : detail.e);
        const o = { weekday: "long", month: "long", day: "numeric" };
        const same = fmt(s, o) === fmt(last, o);
        const when = detail.all ? (same ? `${fmt(s, o)}, all day` : `${fmt(s, o)} to ${fmt(last, o)}`) : same ? `${fmt(s, o)}, ${time(detail.s)} to ${time(detail.e)}` : `${fmt(s, o)}, ${time(detail.s)} to ${fmt(last, o)}, ${time(detail.e)}`;
        box = `<div class="dim" data-key="det"><div class="det" role="dialog" aria-label="Event"><h3>${esc(detail.title)}</h3><div>${when}</div>${detail.loc ? `<div class="sub">${esc(detail.loc)}</div>` : ""}${detail.text ? `<p class="sub">${esc(detail.text)}</p>` : ""}
          ${detail.cals.map((c) => `<div class="in" style="--c:${esc(c.color)}"><i></i><span>${esc(c.name)}</span></div>`).join("")}<button data-act="calclose">Close</button></div></div>`;
      }
      return `<section class="cal solo" data-key="cal"><div class="cm" data-key="${view}">${head}${note}${body}</div>${side}${box}</section>`;
    }

    /* ---------- lists page ---------- */
    _todoLists() {
      return Object.keys(this._h.states)
        .filter((id) => id.startsWith("todo.") && !this._h.entities?.[id]?.hidden)
        .map((id) => ({ id, name: this._s(id).attributes.friendly_name || id, n: Number(this._s(id).state) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    _openLists(want) {
      if (["pending", "triggered"].includes(this._s(this._c.alarm.entity)?.state)) return;
      this._closePage();
      const all = this._todoLists();
      let last;
      try {
        last = localStorage.getItem(LIST_KEY);
      } catch (_) {}
      this._ls = { page: 0, side: 0, over: {}, pend: [], voice: null, note: null };
      this._pickList((all.find((l) => l.id === (want || last)) || all[0]).id);
    }
    _pickList(id) {
      const ls = this._ls;
      if (ls.id === id) return;
      ls.stop?.();
      if (ls.edit) this._editEnd();
      Object.assign(ls, { id, page: 0, items: null, err: false });
      try {
        localStorage.setItem(LIST_KEY, id);
      } catch (_) {}
      let live = true;
      const sub = this._h.connection.subscribeMessage((ev) => {
        if (!live) return;
        ls.items = ev.items || [];
        ls.pend = ls.pend.filter((p) => p.id !== id || !ls.items.some((x) => x.status !== "completed" && same(x.summary, p.summary)));
        for (const u of Object.keys(ls.over)) if (ls.over[u].id === id) {
          const x = ls.items.find((y) => y.uid === u);
          const o = ls.over[u];
          if (!x || ((!o.status || x.status === o.status) && (!o.summary || x.summary === o.summary))) delete ls.over[u];
        }
        this._draw();
      }, { type: "todo/item/subscribe", entity_id: id });
      Promise.resolve(sub).catch(() => {
        if (live) ls.err = true;
        this._draw();
      });
      ls.stop = () => {
        live = false;
        Promise.resolve(sub).then((stop) => stop?.()).catch(() => {});
      };
    }
    _can(id, bit) {
      const s = this._s(id);
      return !!s && s.state !== "unavailable" && !!((s.attributes.supported_features || 0) & bit);
    }
    /* What is on the open list, with changes shown before Home Assistant confirms them. */
    _listItems() {
      const ls = this._ls;
      const now = Date.now();
      return (ls.items || []).map((x) => {
        const o = ls.over[x.uid];
        return o && o.until > now ? { ...x, status: o.status || x.status, summary: o.summary || x.summary } : x;
      }).filter((x) => x.status !== "gone");
    }
    _note(text, undo) {
      if (this._ls) this._ls.note = { text, undo, until: Date.now() + 10000 };
      this._draw();
    }
    async _listAdd(id, names) {
      const ls = this._ls;
      if (!this._can(id, 1)) return this._note("This list can't be changed here.");
      const have = id === ls.id ? this._listItems().filter((x) => x.status !== "completed") : [];
      const dup = names.filter((n) => [...have, ...ls.pend.filter((p) => p.id === id)].some((x) => same(x.summary, n)));
      const add = names.filter((n, i) => !dup.includes(n) && names.findIndex((m) => same(m, n)) === i);
      const list = this._name({ entity: id });
      if (!add.length) return this._note(`${dup.join(", ")} ${dup.length > 1 ? "are" : "is"} already on the list.`);
      const ps = add.map((summary) => ({ id, summary, until: Date.now() + 30000 }));
      ls.pend.push(...ps);
      this._note(`Adding ${add.join(", ")}\u2026`);
      const ok = [];
      for (const p of ps) {
        try {
          await this._call("todo", "add_item", { entity_id: id, item: p.summary });
          ok.push(p.summary);
          p.until = Date.now() + 15000;
        } catch (_) {
          ls.pend = ls.pend.filter((x) => x !== p);
        }
      }
      if (this._ls !== ls) return;
      const no = add.filter((n) => !ok.includes(n));
      this._note([ok.length && `Added ${ok.join(", ")} to ${list}.`, no.length && `Couldn't add ${no.join(", ")}.`].filter(Boolean).join(" "));
      return !no.length;
    }
    async _listRemove(id, items) {
      const ls = this._ls;
      if (!items.length) return;
      if (!this._can(id, 2)) return this._note("Items can't be deleted from this list here.");
      items.forEach((x) => (ls.over[x.uid] = { id, status: "gone", until: Date.now() + 20000 }));
      const names = items.map((x) => x.summary).join(", ");
      this._note(`Deleting ${names}\u2026`);
      try {
        await this._call("todo", "remove_item", { entity_id: id, item: items.map((x) => x.uid) });
        if (this._ls === ls) this._note(`Deleted ${names}.`, { id, items });
      } catch (_) {
        items.forEach((x) => delete ls.over[x.uid]);
        if (this._ls === ls) this._note(`Couldn't delete ${names}.`);
      }
    }
    async _listUndo() {
      const ls = this._ls;
      const u = ls.note?.undo;
      if (!u) return;
      ls.note = null;
      if (u.was) return this._listRename(u.id, u.item, u.was);
      const can = this._s(u.id)?.attributes.supported_features || 0;
      for (const x of u.items) {
        const due = !x.due ? {} : x.due.includes("T") ? (can & 32 ? { due_datetime: x.due } : {}) : can & 16 ? { due_date: x.due } : {};
        const p = { id: u.id, summary: x.summary, until: Date.now() + 15000 };
        ls.pend.push(p);
        this._draw();
        await this._call("todo", "add_item", { entity_id: u.id, item: x.summary, ...(x.description && can & 64 ? { description: x.description } : {}), ...due })
          .catch(() => (ls.pend = ls.pend.filter((y) => y !== p)));
      }
    }
    _listDone(id, items, done) {
      const ls = this._ls;
      if (!this._can(id, 4)) return;
      items.forEach((x) => {
        const status = done || x.status !== "completed" ? "completed" : "needs_action";
        ls.over[x.uid] = { ...ls.over[x.uid], id, status, until: Date.now() + 20000 };
        this._call("todo", "update_item", { entity_id: id, item: x.uid, status }).catch(() => {
          delete ls.over[x.uid]?.status;
          if (this._ls === ls) this._note(`Couldn't change ${x.summary}.`);
        });
      });
    }
    /* Editing uses the same box as adding: tap an item, change the text, then Save. */
    _editStart(uid) {
      const ls = this._ls;
      const x = this._listItems().find((y) => y.uid === uid);
      const box = this._root.querySelector(".lin input");
      if (!x || !box || !this._can(ls.id, 4)) return;
      this._endVoice(ls);
      ls.edit = { uid };
      ls.note = null;
      box.value = x.summary;
      box.focus();
      box.setSelectionRange(x.summary.length, x.summary.length);
      this._draw();
    }
    _editEnd() {
      const box = this._root.querySelector(".lin input");
      this._ls.edit = null;
      if (box) box.value = "";
    }
    async _editSave(said) {
      const ls = this._ls;
      const { id, edit } = ls;
      const x = this._listItems().find((y) => y.uid === edit.uid);
      const name = said || this._root.querySelector(".lin input").value.trim();
      this._lastTouch = Date.now();
      if (!x || !name) return;
      if (this._listTaken(x, name)) return;
      this._editEnd();
      this._draw();
      if ((await this._listRename(id, x, name)) !== false || this._ls !== ls || ls.id !== id || ls.edit) return;
      // Put the text back if it could not be saved.
      const note = ls.note;
      if (this._root.querySelector(".lin input").value) return;
      this._editStart(x.uid);
      if (!ls.edit) return;
      this._root.querySelector(".lin input").value = name;
      ls.note = note;
      this._draw();
    }
    _listTaken(x, name, items = this._listItems()) {
      const other = items.find((y) => y.uid !== x.uid && y.status !== "completed" && same(y.summary, name));
      if (other) this._note(`${other.summary} is already on the list.`);
      return !!other;
    }
    async _listRename(id, x, name) {
      const ls = this._ls;
      if (!this._can(id, 4)) return this._note("Items can't be changed on this list here.");
      const was = x.summary;
      if (name === was) return this._draw();
      ls.over[x.uid] = { ...ls.over[x.uid], id, summary: name, until: Date.now() + 20000 };
      this._note(`Changing ${was} to ${name}\u2026`);
      try {
        await this._call("todo", "update_item", { entity_id: id, item: x.uid, rename: name });
        if (this._ls === ls) this._note(`Changed ${was} to ${name}.`, { id, item: { ...x, summary: name }, was });
      } catch (_) {
        delete ls.over[x.uid]?.summary;
        if (this._ls === ls) this._note(`Couldn't change ${was}.`);
        return false;
      }
    }
    _listTyped(op) {
      const box = this._root.querySelector(".lin input");
      const text = box?.value.trim();
      if (!text) return box?.focus();
      this._lastTouch = Date.now();
      if (op === "add") {
        box.value = "";
        this._ls.page = 0;
        const ls = this._ls;
        this._listAdd(ls.id, [text]).then((ok) => {
          // Put the text back if it could not be added.
          const now = ok === false && this._ls === ls && this._root.querySelector(".lin input");
          if (now && !now.value) now.value = text;
          this._draw();
        });
      } else if (this._listDrop("delete", this._ls.id, this._listItems(), [text])) box.value = "";
      this._draw();
    }
    /* Delete, change or tick off items by name. Never guesses between two matches. */
    _listDrop(op, id, items, names, to) {
      const hits = [];
      for (const n of names) {
        const m = findItems(items, n);
        if (m.length !== 1) {
          this._note(m.length ? `More than one item matches "${n}": ${m.map((x) => x.summary).join(", ")}. Say or type the full name.` : `"${n}" isn't on ${this._name({ entity: id })}.`);
          return false;
        }
        if (!hits.includes(m[0])) hits.push(m[0]);
      }
      if (op === "edit") {
        if (!this._listTaken(hits[0], to, items)) this._listRename(id, hits[0], to);
        return true;
      }
      if (op === "done") {
        this._listDone(id, hits, true);
        this._note(`Ticked off ${hits.map((x) => x.summary).join(", ")}.`);
      } else this._listRemove(id, hits);
      return true;
    }

    /* Voice goes through Home Assistant's own speech-to-text, the same as Assist. */
    async _listen(ls, say, ask) {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
        return say(window.isSecureContext ? "This browser can't use the microphone." : "The microphone needs a secure (https) connection to Home Assistant.");
      }
      const v = (ls.voice = { state: "start", buf: [], handler: null, say, ask });
      ls.note = null;
      const gone = () => ls.voice !== v;
      v.timer = setTimeout(() => {
        if (gone()) return;
        this._endVoice(ls);
        say("I didn't hear anything. Tap the microphone to try again.");
      }, 30000);
      this._draw();
      try {
        v.ctx = new AudioContext(); // before any wait, while the tap still counts
        v.ctx.resume?.();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (gone()) return stream.getTracks().forEach((x) => x.stop());
        v.stream = stream;
        const url = URL.createObjectURL(new Blob([RECORDER], { type: "text/javascript" }));
        await v.ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
        if (gone()) return;
        const node = new AudioWorkletNode(v.ctx, "htc-rec");
        node.port.onmessage = (e) => (v.live ? this._sendAudio(v, e.data) : v.buf.push(e.data));
        v.ctx.createMediaStreamSource(stream).connect(node);
      } catch (e) {
        if (gone()) return;
        this._endVoice(ls);
        return say({ NotAllowedError: "Microphone access is blocked. Allow it in the tablet's settings for this app.", NotFoundError: "No microphone was found.", NotReadableError: "Another app is using the microphone." }[e?.name] || "The microphone couldn't be started.");
      }
      let pipeline = (ask ? this._c.assistant : this._c.lists)?.pipeline;
      let end = "stt";
      if (!pipeline || ask) {
        // Use the preferred assistant if it can hear, otherwise the first one that can.
        const r = await Promise.resolve(this._h.callWS({ type: "assist_pipeline/pipeline/list" })).catch(() => null);
        if (gone()) return;
        const able = (r?.pipelines || []).filter((p) => p.stt_engine);
        if (r && !able.length) {
          this._endVoice(ls);
          return say("No voice assistant in Home Assistant has speech-to-text set up.");
        }
        const p = able.find((x) => x.id === (pipeline || r.preferred_pipeline)) || (pipeline ? null : able[0]);
        pipeline = pipeline || p?.id;
        if (ask) end = p?.tts_engine ? "tts" : "intent"; // only an assistant with a voice can answer out loud
      }
      v.sub = Promise.resolve(this._h.connection.subscribeMessage((ev) => this._voiceEvent(ls, v, ev),
        { type: "assist_pipeline/run", start_stage: "stt", end_stage: end, input: { sample_rate: v.ctx.sampleRate }, ...(pipeline ? { pipeline } : {}), ...(ask && this._talk ? { conversation_id: this._talk } : {}) }, { resubscribe: false }));
      v.sub.catch((e) => {
        if (gone()) return;
        this._endVoice(ls);
        say(`Voice didn't work: ${e?.message || "Home Assistant refused it"}`);
      });
    }
    _sendAudio(v, chunk) {
      if (v.handler == null || v.ended) return;
      const d = new Uint8Array(1 + (chunk?.byteLength || 0));
      d[0] = v.handler; // the first byte tells Home Assistant which request this sound belongs to
      if (chunk) d.set(new Uint8Array(chunk), 1);
      else v.ended = true; // an empty message ends the recording
      try {
        this._h.connection.socket.send(d);
      } catch (_) {}
    }
    _voiceEvent(ls, v, ev) {
      if (ls.voice !== v) return;
      if (ev.type === "run-start") v.handler = ev.data?.runner_data?.stt_binary_handler_id ?? null;
      else if (ev.type === "stt-start") {
        v.live = true;
        v.state = "listen";
        v.buf.splice(0).forEach((c) => this._sendAudio(v, c));
        if (v.finish) this._endVoice(ls, true);
      } else if (ev.type === "stt-vad-end") this._endVoice(ls, true);
      else if (v.ask && ["stt-end", "intent-end", "tts-end", "run-end", "error"].includes(ev.type)) this._askEvent(ls, v, ev);
      else if (ev.type === "stt-end") {
        this._endVoice(ls);
        this._heard(ev.data?.stt_output?.text || "");
      } else if (ev.type === "error") {
        this._endVoice(ls);
        v.say(ev.data?.code === "stt-no-text-recognized" ? "I didn't catch that. Tap the microphone to try again." : `Voice didn't work: ${ev.data?.message || "unknown error"}`);
      } else if (ev.type === "run-end") {
        this._endVoice(ls);
        v.say("I didn't catch that. Tap the microphone to try again.");
      }
      this._lastTouch = Date.now();
      this._draw();
    }
    /* finish: stop recording but wait for the words. Otherwise drop everything. */
    _endVoice(ls, finish) {
      const v = ls.voice;
      if (!v) return;
      if (finish && !v.live && v.state === "start") {
        if (!v.stream) return this._endVoice(ls); // the microphone never started
        v.finish = true;
      }
      v.stream?.getTracks().forEach((x) => x.stop());
      if (v.ctx && v.ctx.state !== "closed") v.ctx.close().catch(() => {});
      if (v.live) this._sendAudio(v, null);
      if (finish) {
        v.state = "think";
        return;
      }
      clearTimeout(v.timer);
      v.sub?.then((stop) => stop?.()).catch(() => {});
      ls.voice = null;
    }
    /* ---------- the assistant ---------- */
    _askOn() {
      if (this._askLink()) return true;
      const parts = this._h.config?.components;
      return this._c.assistant !== false && (!parts || parts.includes("assist_pipeline"));
    }
    /* The microphone can start the tablet's own assistant instead of Home Assistant's. */
    _askLink() {
      const a = this._c.assistant;
      if (a === "google") return GOOGLE;
      return typeof a?.open === "string" && /^(intent:|app:\/\/)/.test(a.open) ? a.open : "";
    }
    _askTap() {
      const link = this._askLink();
      if (link) {
        if (this._ls?.voice) this._endVoice(this._ls); // only one of them can use the microphone
        return this._launch(link, "If the assistant didn't open, check that it's set up on this tablet and that this browser may open other apps.");
      }
      const old = this._as;
      if (old?.voice && old.voice.state !== "think") return this._endVoice(old, true);
      const busy = !!old?.voice;
      this._askClose();
      if (busy) return; // a tap while it is thinking calls it off
      if (this._ls?.voice) this._endVoice(this._ls);
      const a = (this._as = { heard: "", said: "", until: 0, audio: new Audio() });
      a.audio.onended = () => (a.until = Math.max(a.until, Date.now() + 5000));
      this._listen(a, (text) => {
        if (this._as === a) this._askSay(a, text, true);
      }, true);
    }
    _askSay(a, text, bad) {
      Object.assign(a, { said: text, bad: !!bad, until: Date.now() + Math.max(10000, text.length * 70) });
      this._draw();
    }
    _askClose() {
      const a = this._as;
      if (!a) return;
      this._as = null;
      this._endVoice(a);
      a.audio.pause();
    }
    _askEvent(a, v, ev) {
      const d = ev.data || {};
      if (ev.type === "stt-end") {
        a.heard = d.stt_output?.text?.trim() || "";
        v.ended = true; // it has heard enough
        this._endVoice(a, true);
        clearTimeout(v.timer);
        v.timer = setTimeout(() => {
          if (a.voice !== v) return;
          this._endVoice(a);
          if (!a.said) v.say("The assistant took too long to answer.");
          this._draw();
        }, 60000);
      } else if (ev.type === "intent-end") {
        const o = d.intent_output || {};
        this._talk = o.conversation_id || null; // so a follow-up question makes sense to it
        this._askSay(a, o.response?.speech?.plain?.speech?.trim() || "Done.", o.response?.response_type === "error");
      } else if (ev.type === "tts-end") {
        const url = d.tts_output?.url;
        if (!url) return;
        a.audio.src = this._h.hassUrl?.(url) || url;
        a.audio.play()?.catch?.(() => {}); // the words are on screen either way
      } else {
        this._endVoice(a);
        if (a.said) return;
        v.say(ev.type === "run-end" || d.code === "stt-no-text-recognized" ? "I didn't catch that. Tap the microphone to try again." : `The assistant didn't work: ${d.message || "unknown error"}`);
      }
    }
    _askView() {
      const a = this._as;
      const v = a?.voice;
      const live = v && v.state !== "think";
      const line = !v || a.said ? "" : { start: "Starting the microphone\u2026", listen: "Listening\u2026", think: "Thinking\u2026" }[v.state];
      return `<button class="ask ${live ? "on" : ""}" data-key="ask" data-act="ask" aria-label="${live ? "Stop listening" : v ? "Cancel" : "Speak to the assistant"}"><ha-icon data-leaf icon="mdi:${live ? "stop" : "microphone"}"></ha-icon></button>` +
        (a ? `<section class="asay" data-key="asay" role="status"><div>${a.heard ? `<span class="sub">"${esc(a.heard)}"</span>` : ""}<b class="${a.bad ? "bad" : ""}">${esc(line || a.said)}</b></div><button data-act="askclose" aria-label="Close"><ha-icon data-leaf icon="mdi:close"></ha-icon></button></section>` : "");
    }
    async _heard(text) {
      const ls = this._ls;
      if (ls.edit) {
        const name = text.trim().replace(/[.!?]+$/, "").replace(/^(?:change|rename)(?: (?:it|this|that))? to\s+/i, "");
        return name ? this._editSave(name[0].toUpperCase() + name.slice(1)) : this._note("I didn't catch that. Tap the microphone to try again.");
      }
      const { op, id: said, items, to } = parseSaid(text, this._todoLists());
      if (!items.length) return this._note("I didn't catch that. Tap the microphone to try again.");
      const id = said || ls.id;
      if (op === "add") {
        this._pickList(id);
        ls.page = 0;
        return this._listAdd(id, items);
      }
      let list = this._listItems();
      if (id !== ls.id) {
        const r = await Promise.resolve(this._h.callWS({ type: "todo/item/list", entity_id: id })).catch(() => null);
        if (this._ls !== ls) return;
        if (!r) return this._note("That list couldn't be loaded.");
        list = r.items;
        this._pickList(id);
      }
      this._listDrop(op, id, list, items, to);
    }
    _listPage() {
      const ls = this._ls;
      const now = Date.now();
      const W = this.clientWidth || 1000;
      const H = this.clientHeight || 700;
      const lists = this._todoLists();
      const id = ls.id;
      const s = this._s(id);
      const dead = !s || s.state === "unavailable";
      const flip = (act, page, pages, a, b, up) => `<button data-act="${act}" data-v="-1" aria-label="${a}" ${page ? "" : "disabled"}><ha-icon data-leaf icon="mdi:chevron-${up ? "up" : "left"}"></ha-icon></button><span>${page + 1} of ${pages}</span><button data-act="${act}" data-v="1" aria-label="${b}" ${page < pages - 1 ? "" : "disabled"}><ha-icon data-leaf icon="mdi:chevron-${up ? "down" : "right"}"></ha-icon></button>`;

      const fit = Math.max(1, Math.floor((H - 28 - 66 - 52) / 56));
      const sp = Math.ceil(lists.length / fit);
      ls.side = Math.min(Math.max(0, ls.side), Math.max(0, sp - 1));
      const side = `<div class="side"><button class="bk" data-act="wxback"><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon><span>Back</span></button>
        ${lists.slice(ls.side * fit, (ls.side + 1) * fit).map((l) => `<button class="cl ls ${l.id === id ? "sel" : ""}" data-key="${l.id}" data-act="list" data-v="${l.id}" aria-pressed="${l.id === id}"><span>${esc(l.name)}</span><b>${Number.isFinite(l.n) ? l.n : "\u2013"}</b></button>`).join("")}
        <div class="sp"></div>${sp > 1 ? `<div class="pg">${flip("lside", ls.side, sp, "Previous lists", "More lists", true)}</div>` : ""}</div>`;

      const items = this._listItems();
      if (ls.edit && !items.some((x) => x.uid === ls.edit.uid)) this._editEnd();
      const edit = ls.edit;
      const typed = this._root.querySelector(".lin input")?.value.trim() || "";
      const hits = !edit && typed.length > 1 ? new Set(findItems(items, typed).map((x) => x.uid)) : new Set();
      ls.pend = ls.pend.filter((p) => p.until > now);
      const rank = (x) => (hits.has(x.uid) ? 0 : x.wait ? 2 : x.status === "completed" ? 3 : 1);
      const rows = [...items, ...ls.pend.filter((p) => p.id === id).map((p) => ({ ...p, wait: true }))].sort((a, b) => rank(a) - rank(b));
      const mw = W - Math.min(290, Math.max(210, W * 0.22)) - 32;
      const cols = Math.max(1, Math.min(3, Math.floor(mw / 300)));
      const per = Math.max(1, Math.floor((H - 28 - 60 - 64 - 44 - 30 + 8) / 66));
      const pages = Math.max(1, Math.ceil(rows.length / (per * cols)));
      ls.page = Math.min(Math.max(0, ls.page), pages - 1);
      const [tick, del] = [this._can(id, 4), this._can(id, 2)];
      const due = (x) => {
        if (!x.due) return "";
        const day = /^\d{4}-\d\d-\d\d$/.test(x.due);
        return `Due ${new Date(day ? `${x.due}T00:00` : x.due).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`;
      };
      const grid = rows.slice(ls.page * per * cols, (ls.page + 1) * per * cols).map((x) => {
        const done = x.status === "completed";
        const sub = [due(x), x.description].filter(Boolean).join(". ");
        return `<div class="li ${done ? "dn2" : ""} ${x.wait ? "wait" : ""} ${hits.has(x.uid) || (edit && edit.uid === x.uid) ? "hit" : ""}" data-key="${esc(x.uid || `new-${x.summary}`)}"><button class="tk" data-act="ldone" data-v="${esc(x.uid)}" role="checkbox" aria-checked="${done}" aria-label="${esc(x.summary)} done" ${tick && !x.wait ? "" : "disabled style=opacity:1"}><ha-icon data-leaf icon="mdi:${done ? "check-circle" : "circle-outline"}" data-key="${done}"></ha-icon></button><button class="nm" data-act="ledit" data-v="${esc(x.uid)}" aria-label="Edit ${esc(x.summary)}" ${tick && !x.wait ? "" : "disabled style=opacity:1"}><div><b>${esc(x.summary)}</b>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</div></button>${del && !x.wait ? `<button class="rm" data-act="lrm" data-v="${esc(x.uid)}" aria-label="Delete ${esc(x.summary)}"><ha-icon data-leaf icon="mdi:trash-can-outline"></ha-icon></button>` : ""}</div>`;
      }).join("");
      const empty = dead ? "This list is offline." : ls.err ? "This list couldn't be loaded." : !ls.items ? "Loading\u2026" : "Nothing on this list.";

      const v = ls.voice;
      const note = ls.note && ls.note.until > now ? ls.note : null;
      const line = v ? { start: "Starting the microphone\u2026", listen: "Listening\u2026", think: "Working out what you said\u2026" }[v.state]
        : note ? note.text : edit ? "Type the new name and press Save, or tap Speak and say it." : `${tick ? "Tap an item to change it. " : ""}Tap Speak to say "add milk" or "delete milk".`;
      const add = this._can(id, 1);
      return `<section class="cal lists" data-key="lists">${side}<div class="cm" data-key="lm"><div class="ch"><b>${esc(s ? this._name({ entity: id }) : "Lists")}</b>${pages > 1 ? flip("lpage", ls.page, pages, "Previous items", "More items") : ""}</div>
        <div class="lin" data-key="lin"><input type="text" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" maxlength="255" aria-label="${edit ? "New name for the item" : "Item to add or delete"}" placeholder="Type an item" ${dead ? "disabled" : ""}>
        ${edit ? `<button data-act="lsave" data-key="s" class="sv" ${typed ? "" : "disabled"}>Save</button><button data-act="lcancel" data-key="c">Cancel</button>` : `<button data-act="ladd" data-key="a" ${typed && add ? "" : "disabled"}>Add</button><button data-act="ldel" data-key="d" ${hits.size && del ? "" : "disabled"}>Delete</button>`}
        <button data-act="lmic" data-key="m" class="mic ${v && v.state !== "think" ? "on" : ""}" aria-label="${v ? "Stop listening" : edit ? "Say the new name" : "Add, change or delete by voice"}" ${dead || v?.state === "think" ? "disabled" : ""}><ha-icon data-leaf icon="mdi:microphone"></ha-icon><span>${v ? "Stop" : "Speak"}</span></button></div>
        <div class="lnote ${v || note ? "hi" : ""}" data-key="note" role="status"><span>${esc(line)}</span>${!v && note?.undo ? '<button data-act="lundo">Undo</button>' : ""}</div>
        ${rows.length ? `<div class="lit2" data-key="grid-${id}" style="grid-template-rows:repeat(${per},58px);grid-template-columns:repeat(${cols},minmax(0,1fr))">${grid}</div>` : `<div class="sub" data-key="empty">${empty}</div>`}</div></section>`;
    }

    /* ---------- doorbell ---------- */
    _watchBell() {
      const d = this._c?.doorbell;
      const s = d && this._s(d.entity);
      if (!s || DEAD.includes(s.state)) return;
      const old = this._bell;
      this._bell = s.state;
      if (old === s.state) return;
      // An event entity's state is the time of the last ring. A ring from before the page loaded counts if it is recent.
      const event = d.entity.startsWith("event.");
      const age = Date.now() - Date.parse(s.state);
      if (event ? age < (old ? 120000 : 30000) : s.state === "on" && old) this._openRing();
    }
    _openRing() {
      this._closePage();
      this._ring = {
        at: Date.now(),
        touched: 0,
        // Browsers block sound until the page has been touched once since it loaded.
        sound: this._ring?.sound ?? !!navigator.userActivation?.hasBeenActive,
      };
      this._loadPlayer();
    }
    /* Quick replies are spoken by the doorbell. They need a speaker and a text-to-speech entity. */
    _replies() {
      const d = this._c.doorbell;
      return d.speaker && d.tts ? (d.replies || []).slice(0, 6).map((r) => (typeof r === "string" ? { name: r, message: r } : { name: r.name || r.message, message: r.message || r.name })) : [];
    }
    _reply(i) {
      const ring = this._ring;
      const r = ring && this._replies()[i];
      if (!r || ring.saying != null) return;
      ring.saying = i;
      const done = () => {
        clearTimeout(t);
        if (ring.saying === i) ring.saying = null;
        ring.touched = Date.now();
        this._draw();
      };
      const t = setTimeout(done, 20000); // in case no answer comes back
      const d = this._c.doorbell;
      this._call("tts", "speak", { entity_id: d.tts, media_player_entity_id: d.speaker, message: r.message }).catch(() => {}).then(done);
    }
    /* Live talk happens in the doorbell's own Android app. Each browser has its own way to open one. */
    _talkApp() {
      const app = this._c.doorbell.talk_app;
      return typeof app === "string" && /^\w+(\.\w+)+$/.test(app) ? app : "";
    }
    _openTalk() {
      const app = this._talkApp();
      if (!app || !this._ring) return;
      this._ring.sound = false; // or the doorbell would be heard twice, and echo
      this._ring.touched = Date.now();
      const inApp = window.externalApp || window.externalAppV2;
      this._launch(
        inApp ? `app://${app}` : `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${app};end`,
        "The app didn't open. Check that it's installed and that this browser may open other apps.",
        app
      );
    }
    /* Leave for another Android app. If this page still has the screen a moment later, say so. */
    _launch(url, failed, app) {
      if (app && window.fully?.startApplication) window.fully.startApplication(app);
      else if (url.startsWith("intent:") && window.fully?.startIntent) window.fully.startIntent(url);
      else this._goTo(url);
      clearTimeout(this._talkT);
      this._talkT = setTimeout(() => {
        if (document.visibilityState === "visible" && document.hasFocus()) this._say(failed);
      }, 4000);
    }
    _goTo(url) {
      window.location.href = url;
    }
    _closeRing() {
      this._ring = null;
      this._player?.remove(); // also ends the video stream
      this._player = null;
    }
    /* Home Assistant loads its video player only when a card needs it. */
    async _loadPlayer() {
      if (customElements.get("ha-camera-stream")) return;
      try {
        const helpers = await window.loadCardHelpers?.();
        helpers?.createCardElement({ type: "picture-entity", entity: this._c.doorbell.camera, camera_view: "live" });
        await customElements.whenDefined("ha-camera-stream");
        this._draw();
      } catch (_) {
        // The snapshot stays on screen instead.
      }
    }
    _ringView() {
      const d = this._c.doorbell;
      const s = this._s(d.camera);
      const url = s?.attributes.entity_picture;
      const at = new Date(this._ring.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      const on = this._ring.sound;
      const say = this._ring.saying;
      const rs = this._replies();
      const cols = rs.length > 4 ? 3 : rs.length > 3 && this._w < 850 ? 2 : rs.length;
      return `<section class="ring" data-key="ring" role="dialog" aria-label="Doorbell"><div class="rh"><ha-icon data-leaf icon="mdi:doorbell"></ha-icon><div><b>Someone is at the door</b><span class="sub">${esc(d.name || "Front door")}, ${at}</span></div></div>
        <div class="vid">${url ? `<img alt="" src="${esc(url)}&t=${this._camTick}">` : ""}<div class="live" data-leaf></div></div>
        ${rs.length ? `<div class="rq" style="--n:${cols}">${rs.map((r, i) => `<button data-act="reply" data-v="${i}" class="${say === i ? "on" : ""}" ${say != null ? "disabled" : ""}>${say === i ? "Speaking\u2026" : esc(r.name)}</button>`).join("")}</div>` : ""}
        <div class="rb">${this._talkApp() ? `<button data-act="ringtalk"><ha-icon data-leaf icon="mdi:microphone-message"></ha-icon><span>Talk</span></button>` : ""}<button data-act="ringsound" class="${on ? "on" : ""}" aria-pressed="${on}"><ha-icon data-leaf icon="${on ? "mdi:volume-high" : "mdi:volume-off"}"></ha-icon><span>${on ? "Sound on" : "Turn sound on"}</span></button><button data-act="ringclose"><ha-icon data-leaf icon="mdi:close"></ha-icon><span>Close</span></button></div></section>`;
    }
    /* Put the live player over the snapshot, once, and keep it up to date. */
    _ringLive() {
      const box = this._ring && this._root.querySelector(".live");
      const s = box && this._s(this._c.doorbell.camera);
      if (!s || DEAD.includes(s.state) || !customElements.get("ha-camera-stream")) return;
      const p = (this._player ||= document.createElement("ha-camera-stream"));
      p.hass = this._h;
      p.stateObj = s;
      p.muted = !this._ring.sound;
      p.fitMode = "contain";
      if (box.clientHeight) {
        p.aspectRatio = box.clientWidth / box.clientHeight;
        p.style.setProperty("--video-max-height", `${box.clientHeight}px`);
      }
      if (p.parentNode !== box) box.append(p);
    }
    _more(entityId) {
      this.dispatchEvent(
        new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } })
      );
    }
    _digit(v) {
      if (this._check) return;
      this._msg = "";
      if (this._pin.length < 12) this._pin += v;
      this._draw();
    }
    _key(e) {
      if (this._pinAsk) return this._pinKey(e);
      if (!this._h || !this._armed(this._s(this._c.alarm.entity)?.state)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.composedPath()[0];
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (/^\d$/.test(e.key)) {
        this._closePage();
        this._toAlarm();
        this._needPin = true; // typing a PIN while arming brings up the keypad
        this._digit(e.key);
      }
      else if (e.key === "Backspace") this._pin = this._pin.slice(0, -1);
      else if (e.key === "Enter" && this._pin) this._disarm();
      else return;
      e.preventDefault();
      this._lastTouch = Date.now();
      this._draw();
    }
    _confirm(key) {
      if (this._sure && this._sure.key === key) {
        this._sure = null;
        return true;
      }
      this._sure = { key, until: Date.now() + 4000 };
      return false;
    }

    _click(e) {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      if (this._held) {
        this._held = false;
        return;
      }
      const { act, v } = b.dataset;
      // A digit is entered on touch-down; only a keyboard "click" (detail 0) lands here.
      if (act === "digit") {
        if (e.detail === 0) this._digit(v);
        return;
      }
      if (act === "pdigit") {
        if (e.detail === 0) this._pinDigit(v);
        return;
      }
      const go = {
        tab: () => {
          this._tab = v;
          if (this._guest?.bad) this._guest = null;
          this._room = null;
          this._all = false;
          this._page = {};
        },
        back: () => (this._pin = this._pin.slice(0, -1)),
        clear: () => {
          this._pin = "";
          this._msg = "";
        },
        disarm: () => this._disarm(),
        cancel: () => this._cancel(),
        room: () => {
          this._room = v === "" ? null : Number(v);
          this._page = {};
        },
        roomlist: () => {
          this._all = v === "1";
          if (!this._all && this._guest?.bad) this._guest = null;
          this._room = null;
          this._page = {};
        },
        page: () => (this._page[v] = (this._page[v] || 0) + Number(b.dataset.d)),
        roomoff: () => {
          if (this._confirm("roomoff"))
            this._call("homeassistant", "turn_off", { entity_id: this._roomLights(this._c.rooms[this._room]) }).catch(() => {});
        },
        arm: () => this._arm(v),
        toggle: () => this._call("homeassistant", "toggle", { entity_id: v }).catch(() => {}),
        lock: () => this._lock(v),
        cover: () => this._cover(v),
        temp: () => this._guard(() => this._temp(v, Number(b.dataset.d), b.dataset.side)),
        hvac: () => this._guard(() => this._setMode(v, b.dataset.d)),
        side: () => (this._side[v] = b.dataset.d),
        hum: () => this._humidity(v, Number(b.dataset.d)),
        humpower: () => this._call("humidifier", this._s(v)?.state === "on" ? "turn_off" : "turn_on", { entity_id: v }).catch(() => {}),
        more: () => (v.startsWith("climate.") ? this._guard(() => this._more(v)) : this._more(v)),
        pback: () => (this._pinAsk.val = this._pinAsk.val.slice(0, -1)),
        pclear: () => (this._pinAsk.val = ""),
        pclose: () => (this._pinAsk = null),
        pok: () => this._pinCheck(),
        ringclose: () => this._closeRing(),
        forecast: () => this._openWx(),
        wxback: () => this._closePage(),
        cal: () => this._openCal(),
        lists: () => this._openLists(),
        openlist: () => this._openLists(v),
        list: () => {
          this._ls.note = null;
          this._pickList(v);
        },
        lpage: () => (this._ls.page += Number(v)),
        lside: () => (this._ls.side += Number(v)),
        ladd: () => this._listTyped("add"),
        ledit: () => this._editStart(v),
        lsave: () => this._editSave(),
        lcancel: () => (this._endVoice(this._ls), this._editEnd(), (this._ls.note = null), this._draw()),
        ldel: () => this._listTyped("delete"),
        lrm: () => this._listRemove(this._ls.id, this._listItems().filter((x) => x.uid === v)),
        ldone: () => this._listDone(this._ls.id, this._listItems().filter((x) => x.uid === v)),
        lundo: () => this._listUndo(),
        lmic: () => (this._ls.voice ? this._endVoice(this._ls, true) : (this._askClose(), this._listen(this._ls, (text) => this._note(text)))),
        ask: () => this._askTap(),
        askclose: () => this._askClose(),
        calview: () => (this._cal.view = v),
        calnav: () => this._calMove(Number(v)),
        calnow: () => (this._cal.date = addDays(new Date(), 0)),
        calday: () => Object.assign(this._cal, { view: "day", date: new Date(Number(v)) }),
        // In the month view, the first tap marks a day or week and a second one opens it.
        calpick: () => {
          const now = Date.now();
          const last = this._cal.tap;
          const key = `${b.dataset.d}${v}`;
          this._cal.tap = { key, at: now };
          if (last?.key === key && now - last.at < 600) Object.assign(this._cal, { view: b.dataset.d, date: new Date(Number(v)), tap: null });
        },
        calside: () => (this._cal.side = !this._cal.side),
        calpage: () => (this._cal.page += Number(v)),
        caltog: () => {
          this._calHidden.has(v) ? this._calHidden.delete(v) : this._calHidden.add(v);
          this._calSave();
        },
        calall: () => {
          this._calHidden = new Set(v === "none" ? this._calList().map((c) => c.id) : []);
          this._calSave();
        },
        calev: () => (this._cal.detail = this._calShown[Number(v)]),
        calclose: () => (this._cal.detail = null),
        reply: () => this._reply(Number(v)),
        ringtalk: () => this._openTalk(),
        ringsound: () => (this._ring.sound = !this._ring.sound),
        alloff: () => {
          if (this._confirm("alloff"))
            this._call("homeassistant", "turn_off", { entity_id: this._lightIds() }).catch(() => {});
        },
      }[act];
      if (go) go();
      this._draw();
    }

    _arm(mode) {
      if (this._openDoors().length && !this._confirm(`arm-${mode}`)) return;
      this._call("alarm_control_panel", MODES[mode][2], { entity_id: this._c.alarm.entity }).catch(() => {});
    }
    /* Cancel the exit countdown. No PIN is sent; if the alarm insists on one, the keypad appears. */
    _cancel() {
      // The button appears where the arm buttons were, so ignore the tail of a double tap.
      if (this._check || Date.now() - this._armingAt < 1000) return;
      const check = (this._check = { cancel: true, wrong: this._wrong(), until: Date.now() + 6000 });
      this._call("alarm_control_panel", "alarm_disarm", { entity_id: this._c.alarm.entity }).catch(() => {
        if (this._check !== check) return;
        this._toast = null;
        this._askPin();
        this._draw();
      });
    }
    _askPin() {
      this._check = null;
      this._needPin = true;
      this._msg = "";
    }
    _disarm() {
      if (!this._pin || this._check) return;
      const code = this._pin;
      this._pin = "";
      this._msg = "";
      this._check = { wrong: this._wrong(), until: Date.now() + 10000 };
      this._call("alarm_control_panel", "alarm_disarm", { entity_id: this._c.alarm.entity, code }).catch(() => {
        this._check = null;
        this._msg = "Couldn't disarm. Try again.";
        this._draw();
      });
    }
    _lock(id) {
      const locked = this._s(id)?.state === "locked";
      if (locked && !this._confirm(id)) return;
      this._call("lock", locked ? "unlock" : "lock", { entity_id: id }).catch(() => {});
    }
    _cover(id) {
      if (!this._confirm(id)) return;
      const st = this._s(id)?.state;
      const svc = st === "opening" || st === "closing" ? "stop_cover" : st === "closed" ? "open_cover" : "close_cover";
      this._call("cover", svc, { entity_id: id }).catch(() => {});
    }
    /* ---------- thermostat PIN ---------- */
    _pinNeeded() {
      const c = this._c.climate || {};
      if (c.pin == null && c.require_pin == null) return false;
      const r = c.require_pin ?? true;
      // A toggle in Home Assistant can switch the PIN on and off. If the toggle is missing, the PIN stays on.
      return typeof r === "string" && r.includes(".") ? this._s(r)?.state !== "off" : ![false, "false", "off", "no"].includes(r);
    }
    /* Run a thermostat change, asking for the PIN first. One entry is good for five minutes. */
    _guard(fn) {
      if (!this._pinNeeded()) return fn();
      if (Date.now() < (this._pinOk || 0)) return fn();
      this._pinAsk = { val: "", fn, msg: "", busy: false };
    }
    _pinDigit(d) {
      const p = this._pinAsk;
      if (!p || p.busy || Date.now() < (this._pinWait || 0)) return;
      p.msg = "";
      if (p.val.length < 12) p.val += d;
      this._draw();
    }
    _pinKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key)) this._pinDigit(e.key);
      else if (e.key === "Backspace") this._pinAsk.val = this._pinAsk.val.slice(0, -1);
      else if (e.key === "Enter") this._pinCheck();
      else if (e.key === "Escape") this._pinAsk = null;
      else return;
      e.preventDefault();
      this._lastTouch = Date.now();
      this._draw();
    }
    async _pinCheck() {
      const p = this._pinAsk;
      if (!p?.val || p.busy || Date.now() < (this._pinWait || 0)) return;
      const want = String(this._c.climate.pin ?? "");
      const script = /^script\.(\w+)$/.exec(want)?.[1];
      let ok = false;
      let broken = "";
      if (script) {
        // The PIN stays in Home Assistant. A script compares it and answers yes or no.
        if (!this._s(want)) broken = `The PIN check isn't set up. ${want} doesn't exist.`;
        else {
          p.busy = true;
          this._draw();
          try {
            const call = this._h.callWS({ type: "call_service", domain: "script", service: script, service_data: { code: p.val }, return_response: true });
            const r = await Promise.race([call, new Promise((_, no) => setTimeout(no, 10000))]);
            if (typeof r?.response?.ok !== "boolean") broken = `${want} didn't give an answer.`;
            ok = r?.response?.ok === true;
          } catch (_) {
            broken = "Couldn't check the PIN. Try again.";
          }
          p.busy = false;
          if (this._pinAsk !== p) return; // closed while waiting
        }
      } else if (!/^\d+$/.test(want)) broken = "The thermostat PIN in the dashboard settings must be digits.";
      else ok = p.val === want;
      p.val = "";
      if (ok) {
        this._pinBad = 0;
        this._pinOk = Date.now() + 300000;
        this._pinAsk = null;
        p.fn();
      } else if (broken) p.msg = broken;
      else {
        this._pinBad = (this._pinBad || 0) + 1;
        p.msg = "Wrong PIN. Try again.";
        if (this._pinBad >= 5) {
          this._pinBad = 0;
          this._pinWait = Date.now() + 60000;
        }
      }
      this._draw();
    }
    _pinPage() {
      const p = this._pinAsk;
      const wait = Math.ceil(((this._pinWait || 0) - Date.now()) / 1000);
      const off = p.busy || wait > 0 ? "disabled" : "";
      const msg = wait > 0 ? `Too many wrong PINs. Wait ${wait} seconds.` : p.busy ? "Checking\u2026" : p.msg || "Enter the PIN to change the thermostat.";
      const k = (n) => `<button data-act="pdigit" data-v="${n}" ${off}>${n}</button>`;
      return `<section class="pinp" data-key="pinp" role="dialog" aria-label="Thermostat PIN"><div><h3>Thermostat PIN</h3><div class="msg ${wait > 0 || p.msg ? "bad" : ""}" role="status">${esc(msg)}</div>
        <div class="dots" aria-label="${p.val.length} digits entered">${"<i></i>".repeat(p.val.length)}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join("")}<button data-act="pclear" class="small" ${off}>Clear</button>${k(0)}<button data-act="pback" aria-label="Delete last digit" ${off}><ha-icon data-leaf icon="mdi:backspace-outline"></ha-icon></button>
        <button data-act="pclose" class="small">Cancel</button><button data-act="pok" class="go" ${p.val && !off ? "" : "disabled"}>OK</button></div></div></section>`;
    }

    /* The target: one temperature, or a low and a high when heating and cooling are both on. */
    _goal(id) {
      const p = this._target[id]?.v;
      if (p != null) return typeof p === "object" ? p : { v: p };
      const a = this._s(id)?.attributes || {};
      if (a.temperature != null) return { v: a.temperature };
      return a.target_temp_low != null && a.target_temp_high != null ? { lo: a.target_temp_low, hi: a.target_temp_high } : {};
    }
    /* side is "lo" or "hi" to move one end of the range. Without it both ends move together. */
    _temp(id, d, side) {
      const { min_temp: min = 45, max_temp: max = 95 } = this._s(id).attributes;
      const g = this._goal(id);
      if (g.v != null) {
        const v = Math.min(max, Math.max(min, g.v + d));
        return this._setTarget(id, v, () => this._call("climate", "set_temperature", { entity_id: id, temperature: v }));
      }
      if (g.lo == null) return this._more(id);
      const n = { lo: g.lo + (side === "hi" ? 0 : d), hi: g.hi + (side === "lo" ? 0 : d) };
      if (n.lo < min || n.hi > max || n.lo >= n.hi) return;
      this._setTarget(id, n, () => this._call("climate", "set_temperature", { entity_id: id, target_temp_low: n.lo, target_temp_high: n.hi }));
    }
    _hvacMode(id) {
      const p = this._modes[id];
      return p && p.until > Date.now() ? p.v : this._s(id)?.state;
    }
    _setMode(id, v) {
      if (this._hvacMode(id) === v) return;
      if (v === "off" && !this._confirm(`off-${id}`)) return;
      // A target for the old mode must not arrive after the change.
      clearTimeout(this._target[id]?.t);
      delete this._target[id];
      // Show the choice at once. Cloud thermostats can take a while to confirm it.
      const p = (this._modes[id] = { v, until: Date.now() + 15000 });
      this._call("climate", "set_hvac_mode", { entity_id: id, hvac_mode: v }).catch(() => {
        if (this._modes[id] === p) delete this._modes[id];
        this._draw();
      });
    }
    /* "hot" or "cold" while the equipment is really running, otherwise "". */
    _running(id) {
      const s = this._s(id);
      const { hvac_action: act, current_temperature: now, temperature: set } = s?.attributes || {};
      if (act) return { heating: "hot", preheating: "hot", cooling: "cold" }[act] || "";
      // Some devices don't report what they are doing, so compare the temperatures.
      if (now == null || set == null) return "";
      return s.state === "heat" && now < set ? "hot" : s.state === "cool" && now > set ? "cold" : "";
    }
    _humidity(id, d) {
      const it = (this._c.climate?.humidifiers || []).find((x) => x.entity === id) || {};
      const a = this._s(id).attributes;
      const cur = this._target[id]?.v ?? a.humidity;
      if (cur == null) return this._more(id);
      const step = it.step || a.target_humidity_step || 5;
      // Land on whole steps, so 47 with a step of 5 goes to 50 or 45.
      const next = d > 0 ? (Math.floor(cur / step) + 1) * step : (Math.ceil(cur / step) - 1) * step;
      const { min, max } = this._humRange(id);
      const v = Math.min(max, Math.max(min, next));
      if (v === cur || (d > 0 ? cur >= max : cur <= min)) {
        this._say(`${this._name({ entity: id, ...it })}: ${d > 0 ? max : min}% is the ${d > 0 ? "highest" : "lowest"} setting.`);
        return;
      }
      // Cloud devices can take minutes to report a new target, so keep showing it until they do.
      this._setTarget(id, v, () => this._call("humidifier", "set_humidity", { entity_id: id, humidity: v }), 240000);
    }
    _humRange(id) {
      const it = (this._c.climate?.humidifiers || []).find((x) => x.entity === id) || {};
      const a = this._s(id)?.attributes || {};
      return { min: it.min ?? a.min_humidity ?? 0, max: it.max ?? a.max_humidity ?? 100 };
    }
    /* Show a new target at once, but send it only when the tapping stops. */
    _setTarget(id, v, send, keep = 2500) {
      clearTimeout(this._target[id]?.t);
      const p = (this._target[id] = { v });
      const drop = () => {
        if (this._target[id] !== p) return; // a newer change took over
        delete this._target[id];
        this._draw();
      };
      p.t = setTimeout(() => {
        send().then(() => {
          p.sent = keep > 2500;
          p.t = setTimeout(drop, keep);
          this._draw();
        }, drop);
      }, 900);
    }

    /* ---------- drawing ---------- */
    _tabs() {
      const c = this._c;
      return TABS.filter(([k]) => (k === "security" ? c.security_tab : k === "rooms" ? c.rooms?.length || c.rooms_card : true));
    }
    _draw(again) {
      if (!this._h || !this._c) return;
      const urgent = this._c.security_tab ? this._alerts().filter((x) => x.level > 1).length : 0;
      const t = document.createElement("template");
      const side = this._hasSide();
      this._root.classList.toggle("wxon", !!(this._wx || this._cal || this._ls || !side));
      const ask = this._askOn();
      this._root.classList.toggle("askon", ask);
      this._sky.style.inset = this._wx || !side ? "0" : ""; // the sky covers the alarm side too while the forecast is open
      t.innerHTML = (this._ls ? this._listPage() : this._cal ? this._calPage() : this._wx ? this._wxPage() :
        (side ? this._alarm() : "") +
        `<main class="main">${this._top()}<div class="body" data-key="${this._tab}${this._room ?? ""}${this._all ? "all" : ""}">${this[`_t_${this._tab}`]()}</div>
        <nav class="nav">${this._tabs().map(([k, n, i]) =>
          `<button data-act="tab" data-v="${k}" class="${k === this._tab ? "sel" : ""}"><ha-icon data-leaf icon="${i}"></ha-icon><span>${n}</span>${k === "security" && urgent ? `<span class="badge" aria-label="${urgent} alerts">${urgent}</span>` : ""}</button>`).join("")}</nav>${this._ring ? this._ringView() : ""}</main>` +
        (this._pinAsk ? this._pinPage() : "") +
        (this._toast ? `<div class="toast" role="alert">${esc(this._toast.text)}</div>` : "")) + (ask ? this._askView() : "");
      morph(this._root, t.content);
      this._weather();
      this._moon();
      this._ringLive();
      this._roomsCard();
      // Nothing scrolls: every tab is laid out for the space it really has.
      const body = this._root.querySelector(".body");
      if (!body) return; // the forecast page sizes itself
      const w = body.clientWidth - 48;
      const h = body.clientHeight - 12;
      if (!again && w > 0 && h > 0 && (Math.abs(w - this._w) > 1 || Math.abs(h - this._ht) > 1)) {
        this._w = w;
        this._ht = h;
        this._draw(true);
      }
    }

    /* Keep the moon in the gap between the people and the weather, so it never sits behind a name. */
    _moon() {
      const moon = !this._sky.hidden && this._sky.querySelector(".moon");
      if (!moon) return;
      const left = this._root.querySelector(".top .ppl");
      const right = this._root.querySelector(".top .r");
      if (!left || !right) return moon.removeAttribute("style"); // the forecast page has open sky
      const a = left.getBoundingClientRect().right;
      const gap = right.getBoundingClientRect().left - a;
      const d = Math.min(74, Math.floor(gap - 10));
      moon.style.cssText = d < 36 ? "display:none" : `left:${Math.round(a + (gap - d) / 2 - this._sky.getBoundingClientRect().left)}px;top:${Math.round(51 - d / 2)}px;width:${d}px;height:${d}px`;
    }

    /* Animated sky behind the Home tab. It is rebuilt only when the weather or day/night changes. */
    _weather() {
      const w = this._s(this._c.weather)?.state;
      const x = this._c.weather_background !== false && !this._cal && !this._ls && (this._tab === "home" || this._wx) && SKY[w];
      this._root.classList.toggle("skyon", !!x);
      if (!x) this._root.classList.remove("skynight");
      this._sky.hidden = !x; // hidden elements don't animate, so other tabs cost nothing
      if (!x) return;
      const sun = this._s("sun.sun")?.state;
      const hour = new Date().getHours();
      const night = w === "clear-night" || (sun ? sun === "below_horizon" : hour < 6 || hour >= 20);
      const key = `${w}|${night}`;
      this._root.classList.toggle("skynight", night);
      if (key === this._skyKey) return;
      this._skyKey = key;
      this._sky.className = ["sky", night ? "night" : "day", x.grey && "grey", x.storm && "storm", x.wind && "wind"].filter(Boolean).join(" ");
      const slow = x.wind ? 38 : 120;
      const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
      this._sky.innerHTML =
        (night && x.stars ? `<i class="stars"></i><i class="stars b"></i><i class="moon"></i>` : "") +
        (!night && x.sun ? `<i class="sun"></i>` : "") +
        many(x.clouds || 0, (i) => `<i class="cloud" style="top:${[-70, 40, 210, -30, 330, 130][i]}px;animation-delay:-${((i * 0.37 + 0.12) % 1 * 0.62 * slow).toFixed(1)}s"></i>`) +
        (x.fog ? many(4, (i) => `<i class="fog" style="top:${i * 20 - 6}%;animation-duration:${38 + i * 9}s;animation-delay:-${i * 13}s"></i>`) : "") +
        (x.rain ? `<i class="rain"></i>` : "") + (x.rain > 1 ? `<i class="rain b"></i>` : "") +
        (x.hail ? `<i class="hail"></i>` : "") +
        (x.snow ? `<i class="sway"><i class="snow"></i></i><i class="sway b"><i class="snow"></i></i>` : "") +
        (x.wind ? many(5, (i) => `<i class="gust" style="top:${8 + i * 19}%;animation-delay:-${(i * 1.7).toFixed(1)}s;animation-duration:${(4.2 + i * 0.6).toFixed(1)}s"></i>`) : "") +
        (x.flash ? `<i class="flash"></i>` : "");
    }

    /* ---------- layout without scrolling ---------- */
    /* Best column count for n tiles in w by h; null if they can't fit at a readable size. */
    _cols(n, w, h, { minW = 150, minH = 62, ratio = 1.9, max = 8 } = {}) {
      let best = null;
      for (let c = 1; c <= max; c++) {
        const tw = (w - GAP * (c - 1)) / c;
        const rows = Math.ceil(n / c);
        const th = (h - GAP * (rows - 1)) / rows;
        if ((tw < minW && c > 1) || th < minH) continue;
        const score = Math.min(tw / ratio, th);
        if (!best || score > best.score + 0.5) best = { c, th, score };
      }
      return best;
    }
    _box(tiles, c, th) {
      const cls = `${th < 114 ? "row" : th < 130 ? "mid" : ""} ${th < 76 ? "tight" : ""} ${(this._w - GAP * (c - 1)) / c < 235 ? "slim" : ""}`;
      return `<div class="grid ${cls}" style="grid-template-columns:repeat(${c},minmax(0,1fr));grid-auto-rows:${Math.floor(th)}px">${tiles.join("")}</div>`;
    }
    /* A grid that fills h, split into pages only when the tiles would get too small to use. */
    _grid(key, tiles, h, opt = {}) {
      if (!tiles.length) return "";
      const fit = this._cols(tiles.length, this._w, h, opt);
      if (fit) return this._box(tiles, fit.c, Math.min(fit.th, opt.maxH || 170));
      const { minW = 150, minH = 62 } = opt;
      const room = h - 52 - GAP;
      const c = Math.max(1, Math.floor((this._w + GAP) / (minW + GAP)));
      const rows = Math.max(1, Math.floor((room + GAP) / (minH + GAP)));
      const pages = Math.ceil(tiles.length / (c * rows));
      const p = (this._page[key] = Math.min(pages - 1, Math.max(0, this._page[key] || 0)));
      return this._box(tiles.slice(p * c * rows, (p + 1) * c * rows), c, (room - GAP * (rows - 1)) / rows) +
        `<div class="pager"><button data-act="page" data-v="${key}" data-d="-1" ${p ? "" : "disabled"}>Previous</button><span>Page ${p + 1} of ${pages}</span><button data-act="page" data-v="${key}" data-d="1" ${p < pages - 1 ? "" : "disabled"}>Next</button></div>`;
    }
    /* Titled groups sharing one tile size. Falls back to one paged grid when headings don't fit. */
    _sections(key, groups, h) {
      const gs = groups.filter((g) => g.tiles.length);
      if (!gs.length) return "";
      const free = h - gs.length * (22 + GAP) - (gs.length - 1) * GAP;
      let best = null;
      for (let c = 2; c <= 7; c++) {
        const tw = (this._w - GAP * (c - 1)) / c;
        if (tw < 150) break;
        const rows = gs.reduce((s, g) => s + Math.ceil(g.tiles.length / c), 0);
        const th = (free - GAP * (rows - gs.length)) / rows;
        const score = Math.min(tw / 1.9, th);
        if (th >= 58 && (!best || score > best.score + 0.5)) best = { c, th, score };
      }
      if (!best) return this._grid(key, gs.flatMap((g) => g.flat || g.tiles), h, { minH: 58 });
      return gs.map((g) => `<h2>${esc(g.title)}</h2>${this._box(g.tiles, best.c, Math.min(best.th, 150))}`).join("");
    }

    /* With a Security tab the alarm lives there, and every other page gets the full width. */
    _solo() {
      return !!this._c.security_tab && !this._c.alarm.side_panel;
    }
    /* The panel at the side: always, or only on the Security tab while a PIN or Cancel is needed. */
    _hasSide() {
      return !this._solo() || (this._tab === "security" && this._armed(this._s(this._c.alarm.entity)?.state));
    }
    _toAlarm() {
      if (!this._solo() || this._tab === "security") return;
      this._tab = "security";
      this._room = null;
      this._all = false;
      this._page = {};
    }
    _armButtons() {
      return (this._c.alarm.modes || ["home", "away", "night"]).map((m) => {
        const sure = this._sure?.key === `arm-${m}`;
        return `<button data-act="arm" data-v="${m}" class="${sure ? "sure" : ""}"><ha-icon data-leaf icon="${MODES[m][1]}"></ha-icon><span>${
          sure ? "Tap again to arm with doors open" : `Arm ${MODES[m][0]}`}</span></button>`;
      }).join("");
    }
    /* Why the alarm can't be used, if it can't. */
    _noAlarm() {
      const s = this._s(this._c.alarm.entity);
      return s && !DEAD.includes(s.state) ? "" : s
        ? "Home Assistant can't reach the alarm right now. Use the UniFi Protect app."
        : `${esc(this._c.alarm.entity)} doesn't exist yet. Add the alarm YAML and restart Home Assistant.`;
    }
    /* The alarm across the top of the Security tab while it is off. */
    _alarmBar(h) {
      const why = this._noAlarm();
      const open = this._openDoors().map((d) => this._name(d));
      return `<div class="abar ${why ? "none" : ""}" data-key="abar" style="height:${h}px"><div class="st" role="status"><ha-icon data-leaf icon="mdi:shield-${why ? "remove" : "off"}-outline"></ha-icon><div><b>${why ? "Alarm unavailable" : "Disarmed"}</b><span class="${open.length && !why ? "warn" : ""}">${
        why || (open.length ? `Open: ${esc(open.join(", "))}` : "All doors are closed.")}</span></div></div>${why ? "" : this._armButtons()}</div>`;
    }
    /* The alarm's state, next to the date on the other tabs. */
    _pill() {
      if (!this._solo() || this._tab === "security") return { html: "", w: 0 };
      const [label, icon, cls] = this._noAlarm() ? ["Alarm unavailable", "mdi:shield-remove-outline", "none"] : ALARM[this._s(this._c.alarm.entity).state] || ["Alarm on", "mdi:shield", "on"];
      const bare = this._w < 1000;
      return { w: bare ? 72 : 82 + label.length * 10.5,
        html: `<button class="pill ${cls}" data-key="pill" data-act="tab" data-v="security" aria-label="Alarm: ${esc(label)}. Open the Security tab"><ha-icon data-leaf icon="${icon}"></ha-icon>${bare ? "" : `<b>${esc(label)}</b>`}</button>` };
    }
    _alarm() {
      const a = this._c.alarm;
      const s = this._s(a.entity);
      const why = this._noAlarm();
      if (why) {
        return `<section class="alarm none" data-key="none"><div class="state"><ha-icon data-leaf icon="mdi:shield-remove-outline"></ha-icon><b>Alarm unavailable</b></div><div class="note">${why}</div></section>`;
      }
      const [label, icon, cls] = ALARM[s.state] || [s.state, "mdi:shield", "on"];
      const head = `<div class="state" role="status"><ha-icon data-leaf icon="${icon}"></ha-icon><b>${esc(label)}</b></div>`;

      if (!this._armed(s.state)) {
        const open = this._openDoors().map((d) => this._name(d));
        const note = open.length
          ? `<div class="note warn">Open: ${esc(open.join(", "))}</div>`
          : `<div class="note">All doors are closed.</div>`;
        return `<section class="alarm ${cls}" data-key="arm">${head}${note}<div class="arm">${this._armButtons()}</div></section>`;
      }

      const arming = s.state === "arming";
      let note = arming ? "Enter your PIN to cancel." : "Enter your PIN to disarm.";
      const due = Date.parse(this._s(a.source)?.attributes.state_promotion_due_at || "");
      const secs = arming && due > Date.now() ? Math.ceil((due - Date.now()) / 1000) : 0;
      if (arming && !this._needPin) {
        const busy = !!this._check;
        return `<section class="alarm ${cls}" data-key="cancel">${head}<div class="note">${secs ? `Leave now. Arms in ${secs} seconds.` : "Leave now. The alarm is arming."}</div>
          <div class="arm"><button data-act="cancel" class="cancel" ${busy ? "disabled" : ""}><ha-icon data-leaf icon="mdi:close-circle-outline"></ha-icon><span>${busy ? "Cancelling\u2026" : "Cancel"}</span></button></div></section>`;
      }
      if (secs) note += ` Arms in ${secs} seconds.`;
      const dots = this._check ? "Checking\u2026" : this._msg ? esc(this._msg) : "<i></i>".repeat(this._pin.length) || `<span class="sub" style="color:#fff">PIN</span>`;
      const k = (n) => `<button data-act="digit" data-v="${n}">${n}</button>`;
      return `<section class="alarm ${cls}" data-key="pad">${head}<div class="note">${note}</div>
        <div class="dots" role="status" aria-label="${this._pin.length} digits entered">${dots}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join("")}<button data-act="clear" class="small">Clear</button>${k(0)}<button data-act="back" aria-label="Delete last digit"><ha-icon data-leaf icon="mdi:backspace-outline"></ha-icon></button>
        <button data-act="disarm" class="go" ${this._pin && !this._check ? "" : "disabled"}>Disarm</button></div></section>`;
    }

    _top() {
      const d = new Date();
      const [time, ap] = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).split(/\s/);
      const w = this._s(this._c.weather);
      const [wn, wi] = (w && WEATHER[w.state]) || ["", "mdi:thermometer"];
      const feels = w?.attributes.apparent_temperature;
      const people = (this._c.people || []).filter((p) => p.always_home || this._s(p.entity));
      const pill = this._pill();
      const panels = this._c.home_panels !== false; // the calendar and lists open from the Home tab instead
      return `<header class="top"><div class="clock">${time}<small>${ap || ""}</small></div>
        <div class="dt"><div>${d.toLocaleDateString("en-US", { weekday: "long" })}</div><div class="sub">${d.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</div></div>
        ${pill.html}
        ${people.length ? this._people(people, pill.w) : ""}
        ${!panels && this._hasCal() ? `<button class="calb" data-act="cal" aria-label="Show the calendar"><ha-icon data-leaf icon="mdi:calendar-month"></ha-icon></button>` : ""}
        ${!panels && this._hasLists() ? `<button class="calb" data-act="lists" aria-label="Show the lists"><ha-icon data-leaf icon="mdi:format-list-checks"></ha-icon></button>` : ""}
        ${w && !DEAD.includes(w.state) ? `<button class="r" data-act="forecast" aria-label="Show the forecast"><ha-icon data-leaf icon="${wi}"></ha-icon><div><b>${Math.round(w.attributes.temperature)}\u00b0</b><div class="sub">${wn}${feels != null && this._w > 760 ? `, feels ${Math.round(feels)}\u00b0` : ""}</div></div></button>` : ""}</header>`;
    }

    _light(it, room) {
      const s = this._s(it.entity);
      const dead = !s || DEAD.includes(s.state);
      const on = s?.state === "on";
      const pct = on && s.attributes.brightness ? ` ${Math.round(s.attributes.brightness / 2.55)}%` : "";
      const icon = it.icon || (it.entity.startsWith("fan.") ? "mdi:fan" : it.entity.startsWith("switch.") ? "mdi:power-socket-us" : it.entity.startsWith("humidifier.") ? "mdi:air-humidifier" : on ? "mdi:lightbulb" : "mdi:lightbulb-outline");
      return `<button class="tile ${on ? "lit" : ""}" data-key="${it.entity}" data-act="toggle" data-v="${it.entity}" data-more="${it.entity}" aria-pressed="${on}" ${dead ? "disabled" : ""}>
        <ha-icon data-leaf icon="${icon}"></ha-icon><div><b>${esc(this._name(it))}</b><span class="sub">${dead ? "Offline" : on ? `On${pct}` : "Off"}${room ? `, ${esc(room)}` : ""}</span></div></button>`;
    }

    _lockTile(it) {
      const st = this._s(it.entity)?.state;
      const dead = !st || DEAD.includes(st);
      const sure = this._sure?.key === it.entity;
      const locked = st === "locked";
      const text = dead ? "Offline" : sure ? "Tap again to unlock" : { locked: "Locked", unlocked: "Unlocked, tap to lock", locking: "Locking", unlocking: "Unlocking", jammed: "Jammed" }[st] || st;
      return `<button class="tile ${sure ? "sure" : locked || dead ? "" : "bad"}" data-key="${it.entity}" data-act="lock" data-v="${it.entity}" data-more="${it.entity}" ${dead ? "disabled" : ""}>
        <ha-icon data-leaf icon="${locked ? "mdi:lock" : "mdi:lock-open-variant"}"></ha-icon><div><b>${esc(this._name(it))}</b><span class="sub">${text}</span></div></button>`;
    }

    _coverTile(it) {
      const st = this._s(it.entity)?.state;
      const dead = !st || DEAD.includes(st);
      const sure = this._sure?.key === it.entity;
      const moving = st === "opening" || st === "closing";
      const verb = moving ? "stop" : st === "closed" ? "open" : "close";
      const text = dead ? "Offline" : sure ? `Tap again to ${verb}` : { open: "Open", closed: "Closed", opening: "Opening", closing: "Closing" }[st] || st;
      return `<button class="tile ${sure ? "sure" : st === "closed" || dead ? "" : "bad"}" data-key="${it.entity}" data-act="cover" data-v="${it.entity}" data-more="${it.entity}" ${dead ? "disabled" : ""}>
        <ha-icon data-leaf icon="${st === "closed" ? "mdi:garage" : "mdi:garage-open"}"></ha-icon><div><b>${esc(this._name(it))}</b><span class="sub">${text}</span></div></button>`;
    }

    _thermoAct(id) {
      const s = this._s(id);
      const run = this._running(id);
      if (run) return run === "hot" ? ["Heating", "mdi:fire"] : ["Cooling", "mdi:fan"];
      return { fan: ["Fan running", "mdi:fan"], drying: ["Drying", "mdi:water-percent"], idle: ["Idle", "mdi:thermostat"], off: ["Off", "mdi:thermostat"] }[s.attributes.hvac_action] || [s.state === "off" ? "Off" : "Idle", "mdi:thermostat"];
    }
    _thermo(id = this._c.climate?.entity) {
      const s = this._s(id);
      if (!s) return "";
      const a = s.attributes;
      const g = this._goal(id);
      const run = this._running(id);
      const [act, icon] = this._thermoAct(id);
      const goal = g.v != null ? `Set ${deg(g.v)}` : g.lo != null ? `${deg(g.lo).slice(0, -1)}\u2013${deg(g.hi)}` : DEAD.includes(s.state) ? "Offline" : "Off";
      const dis = g.v == null && g.lo == null ? "disabled" : "";
      return `<div class="tile thermo ${run}" data-key="thermo-${id}">${FX[run] || ""}<button class="pm" data-key="dn" data-act="temp" data-v="${id}" data-d="-1" aria-label="Cooler" ${dis}>\u2212</button>
        <button class="t" data-key="t" style="text-align:center" data-act="more" data-v="${id}" aria-label="Thermostat, ${act}"><strong>${a.current_temperature != null ? Math.round(a.current_temperature) : "\u2013"}\u00b0</strong><span class="sub"><ha-icon data-leaf icon="${icon}"></ha-icon>${goal}</span></button>
        <button class="pm" data-key="up" data-act="temp" data-v="${id}" data-d="1" aria-label="Warmer" ${dis}>+</button></div>`;
    }
    /* The large thermostat on the Climate tab, laid out like Home Assistant's own. */
    _hvac(w, h) {
      const id = this._c.climate?.entity;
      const s = this._s(id);
      if (!s) return "";
      const a = s.attributes;
      const dead = DEAD.includes(s.state);
      const mode = this._hvacMode(id);
      const run = dead ? "" : this._running(id);
      const [act, icon] = this._thermoAct(id);
      const g = this._goal(id);
      const both = g.lo != null;
      const side = this._side[id] || "lo";
      const all = a.hvac_modes || [];
      const modes = Object.keys(HVAC).filter((m) => all.includes(m));
      const n = modes.length > 5 ? Math.ceil(modes.length / 2) : modes.length;
      const rows = n ? Math.ceil(modes.length / n) : 0;
      const d = Math.floor(Math.max(120, Math.min(w - 32, h - 28 - 44 - rows * 72 - 16, 520)));
      const { min_temp: min = 45, max_temp: max = 95 } = a;
      const at = (v) => Math.min(1, Math.max(0, (v - min) / (max - min))) * 270;
      const arc = (cls, x, y) => `<circle class="${cls}" cx="100" cy="100" r="92" pathLength="360" transform="rotate(135 100 100)" stroke-dasharray="${Math.max(0.01, y - x).toFixed(1)} 360" stroke-dashoffset="${(-x).toFixed(1)}"></circle>`;
      const fill = both ? arc("ah", 0, at(g.lo)) + arc("ac", at(g.hi), 270)
        : g.v == null || mode === "off" ? "" : mode === "cool" ? arc("ac", at(g.v), 270) : arc("ah", 0, at(g.v));
      const now = a.current_temperature;
      const rad = now != null ? ((135 + at(now)) * Math.PI) / 180 : 0;
      const dot = now != null ? `<circle class="dot" cx="${(100 + 92 * Math.cos(rad)).toFixed(1)}" cy="${(100 + 92 * Math.sin(rad)).toFixed(1)}" r="5"></circle>` : "";
      const nowText = now != null ? `Now ${deg(now)}` : "";
      const mid = dead ? "<strong>\u2013</strong><span>Offline</span>"
        : both ? `<div class="two ${g.lo % 1 || g.hi % 1 ? "half" : ""}">${[["lo", "Heat to"], ["hi", "Cool to"]].map(([k, x]) => `<button data-act="side" data-v="${id}" data-d="${k}" class="${k === side ? "sel" : ""}" aria-pressed="${k === side}">${x}<strong>${deg(g[k])}</strong></button>`).join("")}</div><span>${nowText}</span>`
        : g.v != null && mode !== "off" ? `<span>${{ heat: "Heat to", cool: "Cool to" }[mode] || "Set to"}</span><strong>${deg(g.v)}</strong><span>${nowText}</span>`
        : `<span>Now</span><strong>${now != null ? deg(now) : "\u2013"}</strong><span>${mode === "off" ? "Off" : ""}</span>`;
      const dis = dead || mode === "off" || (g.v == null && !both) ? "disabled" : "";
      const pm = (x, label, sign) => `<button class="pm" data-act="temp" data-v="${id}" data-d="${x}" data-side="${both ? side : ""}" aria-label="${label}" ${dis}>${sign}</button>`;
      return `<section class="hvac ${run}" data-key="hvac" style="--d:${d}px">${FX[run] || ""}<button class="hd" data-key="hd" data-act="more" data-v="${id}"><b>${esc(this._c.climate.name || "Thermostat")}${this._pinNeeded() ? ` <ha-icon data-leaf data-key="${Date.now() < (this._pinOk || 0)}" icon="mdi:${Date.now() < (this._pinOk || 0) ? "lock-open-variant-outline" : "lock-outline"}" style="--mdc-icon-size:20px;display:inline-flex;vertical-align:-3px"></ha-icon>` : ""}</b><span class="sub">${dead ? "Offline" : act}${a.current_humidity != null ? `, humidity ${Math.round(a.current_humidity)}%` : ""}</span></button>
        <div class="dial" data-key="dial"><svg viewBox="0 0 200 200" aria-hidden="true">${arc("bg", 0, 270)}${fill}${dot}</svg><div class="mid">${mid}</div><div class="pms">${pm(-1, "Cooler", "\u2212")}${pm(1, "Warmer", "+")}</div></div>
        <div class="modes" data-key="modes" role="group" aria-label="Mode" style="--n:${n}">${modes.map((m) => {
          const sure = this._sure?.key === `${m}-${id}`;
          const name = m === "heat_cool" && all.includes("auto") ? "Heat/Cool" : HVAC[m][0];
          return `<button data-key="${m}" data-act="hvac" data-v="${id}" data-d="${m}" class="${m} ${sure ? "sure" : m === mode ? "sel" : ""}" aria-pressed="${m === mode}" ${dead ? "disabled" : ""}><ha-icon data-leaf icon="${HVAC[m][1]}"></ha-icon><span>${sure ? "Tap again" : name}</span></button>`;
        }).join("")}</div></section>`;
    }

    /* One circle per person: in color with a house while home, gray while away. */
    _people(people, used) {
      const room = (this._w - (this._w > 760 ? 590 : 500) - used - (this._askOn() && (!this._hasSide() || this.clientWidth > this.clientHeight) ? 48 : 0)) / people.length; // what the clock, date and weather leave
      const size = room >= 59 ? "" : "bare";
      return `<div class="ppl ${size}" data-key="ppl" style="--pw:${Math.round(Math.max(24, Math.min(42, room)))}px">${people.map((p, i) => {
        const s = p.entity && this._s(p.entity);
        const st = p.always_home ? "home" : s.state;
        const dead = DEAD.includes(st);
        const at = st === "home" ? "home" : dead ? "unknown" : st === "not_home" ? "away" : "zone"; // a zone is a named place, such as Work
        const name = p.name || s?.attributes.friendly_name || p.entity || "";
        const say = { home: "home", unknown: "location unknown", away: "away", zone: `at ${st}` }[at];
        const color = /^#[\da-f]{6}$/i.test(p.color || "") ? p.color : PALETTE[i % PALETTE.length];
        const url = s?.attributes.entity_picture;
        const face = url ? `<img data-leaf src="${esc(url)}" alt="">` : p.icon ? `<ha-icon data-leaf icon="${esc(p.icon)}"></ha-icon>` : esc([...name.trim()][0]?.toUpperCase() || "?");
        const mark = { home: "home", unknown: "help", away: "walk", zone: "map-marker" }[at];
        const tag = s ? "button" : "div";
        return `<${tag} class="pp ${at}" data-key="pp-${i}" ${s ? `data-act="more" data-v="${p.entity}"` : 'role="img"'} aria-label="${esc(`${name}, ${say}`)}" style="--c:${color};--i:${inkOn(color)}"><span class="av"><span class="fc">${face}</span><i><ha-icon data-leaf icon="mdi:${mark}"></ha-icon></i></span><span class="pn">${esc(name)}</span></${tag}>`;
      }).join("")}</div>`;
    }
    _t_home() {
      const c = this._c;
      const sec = (c.security || []).filter((d) => d.chip !== false);
      const main = [...(c.locks || []).map((l) => this._lockTile(l)), ...(c.covers || []).map((l) => this._coverTile(l)), this._thermo()].filter(Boolean);
      const chips = sec.map((d) => {
        const st = this._s(d.entity)?.state;
        const dead = !st || DEAD.includes(st);
        const on = this._isOpen(d);
        const [y, n] = d.motion ? ["Motion", "Quiet"] : ["Open", "Closed"];
        return `<div class="chip ${(on && !d.motion) || dead ? "bad" : ""}" data-key="${d.entity}"><div class="sub">${esc(this._name(d))}</div><b><ha-icon data-leaf icon="${this._secIcon(d, on)}"></ha-icon>${dead ? "Offline" : on ? y : n}</b></div>`;
      });
      const favs = (c.favorites || []).filter((f) => this._visible(f)).map((f) => (f.action === "all_off" ? this._allOffTile(f) : this._light(f)));
      const info = (c.home_sensors || []).filter((d) => this._visible(d)).map((d) => this._infoChip(d));
      const panels = c.home_panels !== false && (this._hasCal() || this._hasLists());
      const compact = panels || info.length > 0;
      const mc = Math.max(1, Math.min(main.length, Math.floor((this._w + GAP) / 232)));
      const mr = Math.ceil(main.length / mc);
      const cc = Math.max(1, Math.min(chips.length, Math.floor((this._w + GAP) / 132)));
      const cr = Math.ceil(chips.length / cc);
      const ch = compact ? 58 : 68;
      const rowsH = (n, h) => (n ? n * h + (n - 1) * GAP : 0);
      if (!compact) {
        const blocks = [main, chips, favs].filter((x) => x.length).length;
        const free = this._ht - rowsH(cr, ch) - Math.max(0, blocks - 1) * GAP;
        const mh = Math.max(66, Math.min(118, (free * (favs.length ? 0.4 : 1) - (mr - 1) * GAP) / mr));
        return (main.length ? this._box(main, mc, mh) : "") + (chips.length ? this._box(chips, cc, ch) : "") +
          this._grid("fav", favs, free - (main.length ? rowsH(mr, mh) : 0), { minW: 170 });
      }
      const even = (n, min) => {
        const most = Math.max(1, Math.floor((this._w + GAP) / (min + GAP)));
        return Math.ceil(n / Math.ceil(n / most)); // the fewest rows, filled evenly
      };
      const nc = Math.max(1, Math.min(main.length, Math.floor((this._w + GAP) / 212)));
      const nr = Math.ceil(main.length / nc);
      const mh = this._ht < 540 ? 66 : 76;
      const fc = favs.length ? even(favs.length, 170) : 1;
      const fr = Math.ceil(favs.length / fc);
      const top = [rowsH(nr, mh), rowsH(cr, ch)].filter(Boolean).reduce((s, h) => s + h + GAP, 0);
      // On a small screen the extra readouts go first, then the panels shrink to two buttons.
      const one = Math.max(1, Math.floor((this._w + GAP) / (88 + GAP)));
      const sets = info.length > one ? [info, info.slice(0, one), []] : [info, []];
      const plan = (bar) => {
        for (const show of sets) {
          const ic = show.length ? even(show.length, 88) : 1;
          const rest = this._ht - top - (show.length ? rowsH(Math.ceil(show.length / ic), ch) + GAP : 0);
          const least = !panels ? 0 : bar ? 48 : 100;
          if (rest - least - (panels && fr ? GAP : 0) >= rowsH(fr, 62)) return { show, ic, rest, bar };
        }
      };
      const p = plan(false) || (panels && plan(true)) || { show: [], ic: 1, rest: this._ht - top, bar: true };
      if (!panels || p.bar) {
        const ph = panels ? 48 : 0;
        return (main.length ? this._box(main, nc, mh) : "") + (chips.length ? this._box(chips, cc, ch) : "") +
          this._grid("fav", favs, p.rest - (ph ? ph + GAP : 0), { minW: 170, maxH: 110 }) +
          (p.show.length ? this._box(p.show, p.ic, ch) : "") + (panels ? this._homePanels(ph) : "");
      }
      // The panels take a third of the height, or what a small screen has left. The other rows share the rest.
      const ir = Math.ceil(p.show.length / p.ic);
      const spare = p.rest - (fr ? GAP : 0) - rowsH(fr, 62) - 100;
      const third = Math.max(0, Math.round(this._ht / 3) - 100);
      const add = Math.floor(Math.min(60, Math.max(0, spare - third) / Math.max(1, nr + cr + fr + ir)));
      const ph = 100 + spare - add * (nr + cr + fr + ir);
      return (main.length ? this._box(main, nc, mh + add) : "") + (chips.length ? this._box(chips, cc, ch + add) : "") +
        (fr ? this._box(favs, fc, 62 + add) : "") + (ir ? this._box(p.show, p.ic, ch + add) : "") + this._homePanels(ph);
    }
    _hasCal() {
      return this._c.calendar !== false && this._calList().length > 0;
    }
    _hasLists() {
      return this._c.lists !== false && this._todoLists().length > 0;
    }
    /* A small readout on the Home tab. */
    _infoChip(d) {
      const s = this._s(d.entity);
      const dead = !s || DEAD.includes(s.state);
      const a = s?.attributes || {};
      const unit = a.unit_of_measurement || "";
      const n = parseFloat(s?.state);
      const isNum = !dead && s.state !== "" && Number.isFinite(Number(s.state));
      const on = !dead && (d.running_above != null ? n > d.running_above : ["on", "run", "running"].includes(s.state));
      const word = (x) => esc(x.charAt(0).toUpperCase() + x.slice(1).replace(/_/g, " "));
      const text = dead ? "Offline" : d.running_above != null || s.state === "run" ? (on ? "Running" : "Off")
        : !isNum ? word(s.state)
        : unit.startsWith("\u00b0") ? `${Math.round(n)}\u00b0`
        : unit === "%" ? `${Math.round(n)}%`
        : unit === "W" && n >= 1000 ? `${(n / 1000).toFixed(1)} <small>kW</small>`
        : `${Math.round(n)}${unit ? ` <small>${esc(unit)}</small>` : ""}`;
      return `<button class="chip ${on ? "run" : ""}" data-key="i-${d.entity}" data-act="more" data-v="${d.entity}"><div class="sub">${esc(this._name(d))}</div><b>${d.icon && text.replace(/<[^>]*>/g, "").length < 7 ? `<ha-icon data-leaf icon="${d.icon}"></ha-icon>` : ""}<span>${text}</span></b></button>`;
    }
    /* What is coming up and what is on the lists. Tapping opens the full page. */
    _homePanels(h) {
      const cal = this._hasCal();
      const lists = this._hasLists();
      const head = (icon, name, note) => `<span class="gh"><ha-icon data-leaf icon="${icon}"></ha-icon><b>${name}</b>${note ? `<span class="sub">${note}</span>` : ""}<ha-icon data-leaf class="go" icon="mdi:chevron-right"></ha-icon></span>`;
      const small = h < 100;
      let left = "";
      if (cal) {
        let rows = "";
        if (!small) {
          const max = Math.max(1, Math.floor((h - 16 - 26) / (h < 150 ? 22 : 26)));
          const { events, loading } = this._soon();
          const today = addDays(new Date(), 0);
          let last = "";
          rows = events.slice(0, max).map((e) => {
            const d = new Date(Math.max(e.s, +today));
            const day = +addDays(d, 0) === +today ? "Today" : +addDays(d, 0) === +addDays(today, 1) ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "long" });
            const label = day === last ? "" : day;
            last = day;
            const at = e.all || e.s < +today ? "All day" : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
            return `<span class="up" style="--c:${esc(e.cals[0].color)}"><span class="d">${label}</span><i></i><span class="a">${at}</span><span class="n">${esc(e.title)}</span></span>`;
          }).join("") || `<span class="sub">${loading ? "Loading events\u2026" : this._calList().every((c) => this._calHidden.has(c.id)) ? "No calendars are turned on." : "Nothing in the next 7 days."}</span>`;
        }
        left = `<button class="gl" data-key="gcal" data-act="cal" aria-label="Open the calendar">${head("mdi:calendar-month", "Calendar")}${rows}</button>`;
      }
      let right = "";
      if (lists) {
        const all = this._todoLists();
        // Side by side, in as many rows as fit.
        const wide = Math.max(1, Math.min(all.length, Math.floor((this._w / (cal ? 2 : 1) - 34 + 6) / 126)));
        const down = Math.max(1, Math.floor((h - 16 - 28 + 6) / 58));
        const across = Math.min(wide, Math.ceil(all.length / Math.min(down, Math.ceil(all.length / wide)))); // rows filled evenly
        const show = small ? [] : all.slice(0, across * down);
        // "Home Groceries" and "Home Chores" read better here as "Groceries" and "Chores".
        const first = all[0].name.split(" ")[0] + " ";
        const drop = all.length > 1 && all.every((l) => l.name.startsWith(first) && l.name.length > first.length) ? first.length : 0;
        const more = all.length - show.length;
        const rows = Math.max(1, Math.ceil(show.length / across));
        const lines = Math.floor(((h - 16 - 28 + 6) / rows - 6 - 16 - 21) / 20); // what fits under a list's name
        right = `<div class="gl" data-key="glist"><button class="ghb" data-act="lists" aria-label="Open the lists">${head("mdi:format-list-checks", "Lists", !small && more ? `${more} more` : "")}</button>${show.length ? `<div class="lg" style="grid-template-columns:repeat(${across},minmax(0,1fr))">` : ""}${show.map((l) => {
          const items = this._peek(l.id);
          const text = DEAD.includes(this._s(l.id).state) ? "Offline" : l.n === 0 ? "Empty" : items?.length ? items.join(", ") : "";
          const full = lines > 1 && l.n > 0 && items?.length;
          const cut = full && items.length > lines ? items.slice(0, lines - 1) : items;
          return `<button class="li1 ${lines > 1 ? "tall" : ""}" data-key="${l.id}" data-act="openlist" data-v="${l.id}"><span class="lt"><b>${esc(l.name.slice(drop))}</b>${l.n > 0 ? `<em>${l.n}</em>` : ""}</span>${full ? [...cut, ...(cut.length < items.length ? [`${items.length - cut.length} more`] : [])].map((x, i) => `<span class="sub ${i < cut.length ? "it" : ""}">${esc(x)}</span>`).join("") : `<span class="sub">${esc(text)}</span>`}</button>`;
        }).join("")}${show.length ? "</div>" : ""}</div>`;
      }
      return `<div class="glance ${small ? "small" : h < 150 ? "" : "tall"}" data-key="glance" style="height:${Math.floor(h)}px;grid-template-columns:${cal && lists ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)"}">${left}${right}</div>`;
    }
    /* Events from now through the next seven days, on the calendars picked for the calendar page. */
    _soon() {
      if (!this._calPrefs) this._loadCalPrefs();
      if (!this._calPrefs.ready) return { events: [], loading: true };
      const today = addDays(new Date(), 0);
      const on = this._calList().filter((c) => !this._calHidden.has(c.id));
      const { events, loading } = this._calLoad(on, today, addDays(today, 8));
      const now = Date.now();
      const from = (e) => Math.max(e.s, +today);
      const day = (e) => +addDays(new Date(from(e)), 0);
      return { loading, events: events.filter((e) => e.e > now).sort((a, b) => day(a) - day(b) || b.all - a.all || from(a) - from(b)) };
    }
    /* The open items on a list, read again when the list changes and every five minutes. */
    _peek(id) {
      const s = this._s(id);
      if (!s || DEAD.includes(s.state) || !this._h.callWS) return null;
      const now = Date.now();
      const tag = `${s.state}|${s.last_updated}`;
      const was = (this._peeks ||= {})[id];
      if (was && (was.busy || (was.tag === tag && now - was.at < 300000))) return was.items;
      const p = (this._peeks[id] = { tag, at: now, busy: true, items: was?.items });
      Promise.resolve(this._h.callWS({ type: "todo/item/list", entity_id: id }))
        .then((x) => (p.items = (x?.items || []).filter((i) => i.status !== "completed").map((i) => i.summary)))
        .catch(() => {})
        .then(() => {
          p.busy = false;
          this._draw();
        });
      return p.items;
    }

    /* ---------- security tab ---------- */
    _check1(x) {
      const id = x.entity;
      const s = this._s(id);
      let kind = x.type || s?.attributes.device_class;
      if (!s || s.state === "unavailable") return { level: 2, text: "Offline", kind };
      if (id.startsWith("event.")) {
        // Event entities hold the time of the last event, so an alarm counts as active for a while.
        const on = Date.now() - Date.parse(s.state) < (x.minutes || 10) * 60000;
        kind = (on && EVENT_KINDS[s.attributes.event_type]) || x.type;
        const k = KINDS[kind] || KINDS.alert;
        return { on, level: on ? k[2] : 0, text: on ? k[0] : "Clear", kind };
      }
      if (s.state === "unknown") return { level: 2, text: "No data", kind };
      const k = KINDS[kind] || KINDS.alert;
      const on = ["on", "open", "opening"].includes(s.state);
      return { on, level: on ? k[2] : 0, text: on ? k[0] : k[1], kind };
    }
    /* A sensor's state is the worst of its own entity and any extra "alarms" entities. */
    _sensor(d) {
      const main = this._check1(d);
      const extra = (d.alarms || []).map((x) => this._check1(typeof x === "string" ? { entity: x } : x));
      const top = extra.reduce((a, b) => (b.level > a.level ? b : a), main);
      const raw = d.battery && this._s(d.battery)?.state;
      const pct = raw && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;
      const low = raw === "on" || (pct !== null && pct <= (this._c.security_tab?.low_battery ?? 20));
      return { ...top, icon: d.icon || (KINDS[main.kind] || KINDS.alert)[3], pct, low, hasBatt: !!d.battery };
    }
    _alerts() {
      const out = [];
      if (this._s(this._c.alarm.entity)?.state === "triggered") out.push({ level: 3, name: "Alarm", text: "Triggered!", icon: "mdi:shield-alert" });
      for (const d of this._c.security_tab.sensors || []) {
        const r = this._sensor(d);
        if (r.level) out.push({ level: r.level, name: this._name(d), text: r.text, icon: (KINDS[r.kind] || KINDS.alert)[3] });
        if (r.low) out.push({ level: 2, name: this._name(d), text: r.pct === null ? "Low battery" : `Battery ${r.pct}%`, icon: "mdi:battery-alert" });
      }
      return out.sort((a, b) => b.level - a.level);
    }
    _sensorTile(d) {
      const r = this._sensor(d);
      const cls = ["", "warn", "bad", "crit"][r.level] || (r.on ? "act" : "");
      const bi = r.low ? "mdi:battery-alert" : r.pct === null ? "mdi:battery-unknown" : r.pct > 94 ? "mdi:battery" : `mdi:battery-${Math.max(10, Math.round(r.pct / 10) * 10)}`.replace("-100", "");
      const batt = r.hasBatt ? `<span class="batt ${r.low ? "low" : ""}"><ha-icon data-leaf icon="${bi}"></ha-icon>${r.pct === null ? (r.low ? "Low" : "\u2013") : `${r.pct}%`}</span>` : "";
      return `<button class="tile ${cls}" data-key="${d.entity}" data-act="more" data-v="${d.entity}"><ha-icon data-leaf icon="${r.icon}"></ha-icon><div><b>${esc(this._name(d))}</b><div class="line"><span class="sub">${r.text}</span>${batt}</div></div></button>`;
    }
    _t_security() {
      const t = this._c.security_tab;
      const al = this._alerts();
      const show = al.length > 4 ? al.slice(0, 3) : al;
      const rest = al.slice(show.length);
      const bar = al.length
        ? show.map((x) => `<div class="l${x.level}"><ha-icon data-leaf icon="${x.icon}"></ha-icon><span>${esc(x.name)}: ${x.text}</span></div>`).join("") +
          (rest.length ? `<div class="l${rest[0].level}"><span>+${rest.length} more: ${esc(rest.map((x) => x.name).join(", "))}</span></div>` : "")
        : `<div><ha-icon data-leaf icon="mdi:shield-check"></ha-icon><span>No active alerts</span></div>`;
      const cams = t.cameras || this._c.cameras || [];
      const tiles = (t.sensors || []).filter((d) => !d.quiet).map((d) => this._sensorTile(d));
      const bar1 = this._solo() && !this._hasSide() ? (this._ht < 540 ? 70 : 84) : 0;
      const free = this._ht - 60 - GAP - (bar1 ? bar1 + GAP : 0);
      const camH = cams.length ? Math.round(free * (!tiles.length ? 1 : bar1 && this._ht < 560 ? 0.33 : 0.4)) : 0;
      return (bar1 ? this._alarmBar(bar1) : "") + `<div class="alerts" role="status">${bar}</div>` +
        this._grid("sec", tiles, free - (camH ? camH + GAP : 0), { minW: 170, ratio: 2.4, maxH: 150 }) +
        (camH ? this._cams(cams, camH) : "");
    }

    /* ---------- rooms ---------- */
    _roomLights(r) {
      return (r?.items || []).map((i) => i.entity).filter((id) => id.startsWith("light.") && this._s(id)?.state === "on");
    }
    _degrees(id) {
      const v = parseFloat(this._s(id)?.state);
      return Number.isFinite(v) ? `${Math.round(v)}\u00b0` : "";
    }
    /* Another Lovelace card shown in the Rooms tab. Home Assistant creates it, and it is kept while other tabs are open. */
    _roomsCard() {
      const cfg = this._c.rooms_card;
      const key = cfg ? JSON.stringify(cfg) : "";
      if (this._guest && this._guest.key !== key) {
        this._guest.el?.remove();
        this._guest = null;
      }
      const box = cfg && this._root.querySelector(".rcard");
      if (!box) return;
      if (!this._guest) this._makeGuest(cfg, (this._guest = { key }));
      const el = this._guest.el;
      if (this._guest.bad) box.textContent = "This card didn't load. Tap Rooms to try again.";
      if (!el) return;
      el.hass = this._h;
      if (el.parentNode !== box) box.replaceChildren(el);
    }
    /* A private card can be kept as text in a dashboard, which Home Assistant only sends after a login.
     * Files in its www folder can be opened by anyone who knows the address. */
    async _guestCode(cfg) {
      const from = this._c.rooms_card_code;
      const tag = String(cfg.type || "").replace(/^custom:/, "");
      if (!from || customElements.get(tag)) return;
      const d = await this._h.callWS({ type: "lovelace/config", url_path: from, force: false });
      const code = (d.views || []).flatMap((v) => v.cards || []).find((c) => typeof c.code === "string")?.code;
      if (!code) throw new Error(`No code in the dashboard ${from}`);
      const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
      try {
        await import(url);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    async _makeGuest(cfg, g) {
      try {
        await this._guestCode(cfg);
        const helpers = await window.loadCardHelpers();
        if (this._guest !== g) return;
        g.el = helpers.createCardElement(cfg);
        // Sent when the card's own file finishes loading after this one.
        g.el.addEventListener("ll-rebuild", (e) => {
          e.stopPropagation();
          if (this._guest !== g) return;
          g.el.remove();
          this._guest = null;
          this._draw();
        }, { once: true });
        // The card can ask for one of the rooms below it, by its own name for that room.
        g.el.addEventListener("open-room", (e) => {
          const { room, name } = e.detail || {};
          const i = (this._c.rooms || []).findIndex((x) => [].concat(x.card_room ?? x.name).some((n) => n === room || n === name));
          if (i < 0) return;
          e.preventDefault();
          e.stopPropagation();
          this._room = i;
          this._page = {};
          this._draw();
        });
        this._draw();
      } catch (e) {
        console.error("House tablet card: the Rooms tab card didn't load.", e);
        if (this._guest !== g) return;
        g.bad = true; // opening the tab again tries again
        if (this._tab === "rooms") this._all = true; // the list of rooms still works
        this._draw();
      }
    }
    _t_rooms() {
      const rooms = this._c.rooms || [];
      const r = rooms[this._room];
      const guest = !!this._c.rooms_card;
      if (guest && !r && !(this._all && rooms.length)) {
        return `<div class="rwrap" data-key="rwrap" style="height:${this._ht}px"><div class="rcard" data-key="rcard" data-leaf></div>${rooms.length ? `<button class="rall" data-key="rall" data-act="roomlist" data-v="1"><ha-icon data-leaf icon="mdi:view-grid-outline"></ha-icon>All devices</button>` : ""}</div>`;
      }
      if (!r) {
        return (guest ? `<div class="rhead" data-key="rhead"><button data-act="roomlist" data-v=""><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon>Back</button><strong>All devices</strong></div>` : "") + this._grid("rooms", rooms.map((x, i) => {
          const sw = (x.items || []).filter((it) => /^(light|fan|switch|humidifier)\./.test(it.entity));
          const on = sw.filter((it) => this._s(it.entity)?.state === "on").length;
          const busy = this._s(x.occupancy)?.state === "on";
          const bits = [this._degrees(x.temperature), busy ? "Occupied" : ""].filter(Boolean).join(", ");
          return `<button class="tile room" data-key="room-${i}" data-act="room" data-v="${i}"><ha-icon data-leaf icon="${x.icon || "mdi:door"}"></ha-icon><div><b>${esc(x.name)}</b><div class="line"><span class="sub">${bits}</span><span class="sub ${on ? "on" : ""}">${on ? `${on} on` : sw.length ? "All off" : ""}</span></div></div></button>`;
        }), this._ht - (guest ? 60 + GAP : 0), { minW: 170, ratio: 1.6, maxH: 200 });
      }
      const lit = this._roomLights(r).length;
      const sure = lit && this._sure?.key === "roomoff";
      const info = [this._degrees(r.temperature), r.occupancy ? this._check1({ entity: r.occupancy }).text : ""].filter(Boolean).join(", ");
      return `<div class="rhead"><button data-act="room" data-v=""><ha-icon data-leaf icon="mdi:chevron-left"></ha-icon>Rooms</button><strong>${esc(r.name)}</strong><span class="sub">${info}</span>
        ${lit ? `<button class="end ${sure ? "sure" : ""}" data-act="roomoff">${sure ? "Tap again" : "Lights off"}</button>` : ""}</div>` +
        this._grid("room", (r.items || []).map((i) => this._item(i)), this._ht - 60 - GAP, { minW: 190, ratio: 2, maxH: 150 });
    }
    /* Any entity as a tile, by its domain. */
    _item(it) {
      const id = it.entity;
      const dom = id.split(".")[0];
      if (["light", "fan", "switch", "humidifier", "input_boolean"].includes(dom)) return this._light(it);
      if (dom === "lock") return this._lockTile(it);
      if (dom === "cover") return this._coverTile(it);
      if (dom === "climate" && this._s(id)) return this._thermo(id);
      if (dom === "binary_sensor" || dom === "event") return this._sensorTile(it);
      const s = this._s(id);
      const dead = !s || DEAD.includes(s.state);
      const a = s?.attributes || {};
      const num = parseFloat(s?.state);
      let text = dead ? "Offline" : s.state;
      let icon = it.icon || { temperature: "mdi:thermometer", humidity: "mdi:water-percent", battery: "mdi:battery", carbon_dioxide: "mdi:molecule-co2" }[a.device_class] || "mdi:gauge";
      if (dom === "media_player") {
        text = dead ? "Offline" : a.media_title && s.state !== "off" ? a.media_title : s.state.charAt(0).toUpperCase() + s.state.slice(1);
        icon = it.icon || "mdi:television";
      } else if (!dead && dom === "sensor" && Number.isFinite(num)) text = `${Math.round(num)}${a.unit_of_measurement?.startsWith("\u00b0") ? "\u00b0" : a.unit_of_measurement === "%" ? "%" : ` ${a.unit_of_measurement || ""}`}`;
      const live = dom === "media_player" && !dead && !["off", "standby", "idle"].includes(s.state);
      return `<button class="tile ${live ? "act" : ""}" data-key="${id}" data-act="more" data-v="${id}"><ha-icon data-leaf icon="${icon}"></ha-icon><div><b>${esc(this._name(it))}</b><span class="sub">${esc(text)}</span></div></button>`;
    }

    /* icon = normal, icon_open = shown while open or while motion is seen */
    _secIcon(d, on) {
      const base = d.icon || (d.motion ? "mdi:motion-sensor-off" : "mdi:door-closed");
      return on ? d.icon_open || (d.motion ? "mdi:motion-sensor" : d.icon || "mdi:door-open") : base;
    }

    _allOffTile(it) {
      const n = this._lightIds().length;
      const sure = n > 0 && this._sure?.key === "alloff";
      return `<button class="tile ${sure ? "sure" : ""}" data-key="alloff" data-act="alloff" ${n ? "" : "disabled"}>
        <ha-icon data-leaf icon="${it.icon || "mdi:lightbulb-group-off"}"></ha-icon><div><b>${esc(it.name || "All lights off")}</b><span class="sub">${sure ? "Tap again" : n ? `${n} on now` : "All off"}</span></div></button>`;
    }

    _lightIds() {
      return (this._c.lights || []).flatMap((r) => r.items.map((i) => i.entity)).filter((id) => id.startsWith("light.") && this._s(id)?.state === "on");
    }
    _t_lights() {
      const n = this._lightIds().length;
      const sure = this._sure?.key === "alloff";
      return `<button class="wide ${sure ? "sure" : ""}" data-key="alloff" data-act="alloff" ${n ? "" : "disabled"}>${
        !n ? "All lights are off" : sure ? `Tap again to turn off ${n}` : `Turn off all lights (${n} on)`}</button>` +
        this._sections("lights", (this._c.lights || []).map((r) => ({ title: r.room, tiles: r.items.map((i) => this._light(i)), flat: r.items.map((i) => this._light(i, r.room)) })), this._ht - 56 - GAP);
    }

    _t_climate() {
      const c = this._c.climate || {};
      const full = [this._w, this._ht];
      const has = !!this._s(c.entity);
      const tall = full[1] > full[0] * 1.15;
      const hw = !has ? 0 : tall ? full[0] : Math.round(Math.min(full[0] * 0.44, 640));
      const hh = !has ? 0 : tall ? Math.round(Math.min(full[1] * 0.46, 560)) : full[1];
      const hero = this._hvac(hw, hh);
      // The rest is laid out in the space beside or below the thermostat.
      if (has) {
        if (tall) this._ht = full[1] - hh - GAP;
        else this._w = full[0] - hw - GAP;
      }
      const rest = this._climateRest(c);
      [this._w, this._ht] = full;
      return has ? `<div class="cwrap ${tall ? "tall" : ""}" data-key="cwrap" style="height:${full[1]}px;--hw:${hw}px;--hh:${hh}px">${hero}<div class="cside" data-key="cside">${rest}</div></div>` : rest;
    }
    _climateRest(c) {
      const hums = (c.humidifiers || []).map((h) => this._humTile(h));
      const humH = hums.length ? hums.length * 64 + (hums.length - 1) * GAP : 0;
      let left = this._ht - (humH ? humH + GAP : 0);
      const fans = (c.fans || []).map((f) => this._light(f));
      let rooms = (c.rooms || []).filter((r) => r.entity.startsWith("sensor."));
      const others = (c.rooms || []).filter((r) => !rooms.includes(r)).map((r) => this._item(r));
      // Room temperatures are small readouts, so the controls get the space.
      const cols = Math.max(1, Math.floor((this._w + 8) / 158));
      const rows = Math.ceil(rooms.length / cols);
      const [ch, cg] = this._ht < 560 ? [36, 6] : [44, 8];
      const chipH = 34 + rows * ch + (rows - 1) * cg;
      const small = rows && chipH < left * 0.6;
      const chips = small ? `<h2>Rooms</h2><div class="tcs" data-key="tcs" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:${ch}px;gap:${cg}px">${rooms.map((r) => {
        const s = this._s(r.entity);
        const v = Number.parseFloat(s?.state);
        const deg1 = s?.attributes.device_class === "temperature" || /^\u00b0/.test(s?.attributes.unit_of_measurement || "");
        return `<button class="tc" data-key="${r.entity}" data-act="more" data-v="${r.entity}"><span>${esc(this._name(r))}</span><b>${Number.isFinite(v) ? `${Math.round(v)}${deg1 ? "\u00b0" : esc(s.attributes.unit_of_measurement || "")}` : "\u2013"}</b></button>`;
      }).join("")}</div>` : "";
      if (small) left -= chipH + GAP;
      return (hums.length ? `<div class="hums ${this._w < 420 ? "narrow" : ""}" style="height:${humH}px">${hums.join("")}</div>` : "") + chips +
        this._sections("climate", [
          { title: "Rooms", tiles: small ? others : (c.rooms || []).map((r) => this._item(r)) },
          { title: "Fans", tiles: fans },
        ], left);
    }
    /* Is a humidifier that is switched on really working now? Many never say, so a power meter can tell,
     * and otherwise it is worked out from the humidity. Null if there is no way to know. */
    _humWorks(it, s, dry, set) {
      const a = s.attributes;
      const watts = Number.parseFloat(this._s(it.power)?.state);
      if (it.power && Number.isFinite(watts)) return watts > (it.running_above ?? 20);
      if (a.action) return a.action === "humidifying" || a.action === "drying";
      if (a.current_humidity == null || set == null) return null;
      return dry ? a.current_humidity > set : a.current_humidity < set;
    }
    /* Humidifier or dehumidifier: power, current humidity, target. */
    _humTile(it) {
      const id = it.entity;
      const s = this._s(id);
      const dead = !s || DEAD.includes(s.state);
      const a = s?.attributes || {};
      const on = s?.state === "on";
      const dry = a.device_class === "dehumidifier";
      if (this._target[id]?.sent && Math.round(a.humidity) === this._target[id].v) {
        clearTimeout(this._target[id].t);
        delete this._target[id];
      }
      const wait = this._target[id];
      const set = wait?.v ?? a.humidity;
      const { min, max } = this._humRange(id);
      const works = on && this._humWorks(it, s, dry, set);
      const doing = !on ? "off" : works ? "running" : works === false ? "idle" : "on";
      const now = a.current_humidity != null ? `Now ${Math.round(a.current_humidity)}%, ${doing}` : doing[0].toUpperCase() + doing.slice(1);
      const dis = dead || !on || set == null ? "disabled" : "";
      const name = esc(this._name(it));
      return `<div class="tile hum ${works ? (dry ? "arid" : "humid") : ""}" data-key="hum-${id}">${works ? FX[dry ? "arid" : "humid"] : ""}<button class="pw ${on ? "on" : ""}" data-act="humpower" data-v="${id}" aria-pressed="${on}" aria-label="${name} power" ${dead ? "disabled" : ""}><ha-icon data-leaf icon="mdi:power"></ha-icon></button>
        <button class="t" data-act="more" data-v="${id}"><b>${name}</b><span class="sub">${dead ? "Offline" : wait ? `Changing to ${wait.v}%\u2026` : now}</span></button>
        <button data-act="hum" data-v="${id}" data-d="-1" class="${set <= min ? "lim" : ""}" aria-label="${name} target down" ${dis}>\u2212</button><strong>${dead || set == null ? "\u2013" : `${Math.round(set)}%`}</strong><button data-act="hum" data-v="${id}" data-d="1" class="${set >= max ? "lim" : ""}" aria-label="${name} target up" ${dis}>+</button></div>`;
    }

    _t_cameras() {
      return this._cams(this._c.cameras || [], this._ht);
    }
    _cams(list, h) {
      if (!list.length) return "";
      const { c, th } = this._cols(list.length, this._w, h, { minW: 120, minH: 1, ratio: 1.6, max: 6 });
      return this._box(list.map((it) => {
        const s = this._s(it.entity);
        const pic = s && s.state !== "unavailable" && s.attributes.entity_picture;
        const url = pic && (this._h.hassUrl ? this._h.hassUrl(pic) : pic);
        return `<button class="cam" data-key="${it.entity}" data-act="more" data-v="${it.entity}">${url ? `<img alt="" src="${esc(url)}&t=${this._camTick}">` : ""}<span>${esc(this._name(it))}${url ? "" : ": offline"}</span></button>`;
      }), c, th);
    }
  }

  if (!customElements.get("house-tablet-card")) customElements.define("house-tablet-card", HouseTabletCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "house-tablet-card", name: "House Tablet Card", description: "Full-screen wall panel with alarm keypad" });
  console.info(`House Tablet Card ${VERSION}`);
})();
