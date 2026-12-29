/* House Tablet Card: a full-screen wall panel for Home Assistant.
 * Everything shown is set in the dashboard YAML; you should not need to edit this file.
 * The PIN is never stored or checked here. It is sent to Home Assistant, which checks it. */
(() => {
  const VERSION = "2026.12.1";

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
    ["lights", "Lights", "mdi:lightbulb-group"],
    ["climate", "Climate", "mdi:thermostat"],
    ["cameras", "Cameras", "mdi:cctv"],
  ];
  const DEAD = ["unavailable", "unknown"];

  const CSS = `
  :host{display:block;--bg:#101418;--tile:#1d242b;--tile2:#29323b;--ink:#f4f6f7;--dim:#b3bdc6;
    --lit:#ffd98a;--lit-ink:#2b1f05;--bad:#ff8a73;--r:18px}
  *{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
  .root{display:grid;grid-template-columns:minmax(340px,32%) 1fr;height:100%;background:var(--bg);color:var(--ink);
    font-family:Roboto,system-ui,sans-serif;font-size:18px;line-height:1.25;overflow:hidden;
    user-select:none;-webkit-user-select:none;touch-action:manipulation}
  button{font:inherit;color:inherit;border:0;background:none;text-align:left;cursor:pointer;touch-action:manipulation}
  button:active{filter:brightness(1.25)} button:disabled{opacity:.45}
  button:focus-visible{outline:3px solid #fff;outline-offset:2px}
  ha-icon{--mdc-icon-size:30px;display:inline-flex;flex:none}

  .alarm{display:flex;flex-direction:column;padding:22px;gap:14px;min-height:0;transition:background .4s}
  .alarm.off{background:#14503f}.alarm.on{background:#1f4a8a}.alarm.wait{background:#8a4b00}
  .alarm.alert{background:#b3170f;animation:pulse 1s infinite alternate}.alarm.none{background:#3a424a}
  @keyframes pulse{to{background:#e0281c}}
  @media (prefers-reduced-motion:reduce){.alarm.alert{animation:none}.alarm{transition:none}}
  .state{display:flex;align-items:center;gap:14px}
  .state ha-icon{--mdc-icon-size:52px}
  .state b{font-size:34px;line-height:1.1;font-weight:700}
  .note{font-size:18px;min-height:46px;display:flex;align-items:center}
  .note.warn{background:rgba(0,0,0,.35);border-radius:12px;padding:8px 14px;font-weight:600}
  .arm{display:grid;gap:14px;flex:1;min-height:0;grid-auto-rows:1fr}
  .arm button{display:flex;align-items:center;gap:20px;padding:0 24px;border-radius:var(--r);
    background:rgba(255,255,255,.16);font-size:30px;font-weight:700}
  .arm button ha-icon{--mdc-icon-size:44px}
  .arm button.sure{background:#ffd98a;color:#2b1f05;font-size:24px}
  .arm button.cancel{flex-direction:column;justify-content:center;gap:12px;background:#fff;color:#12181d;font-size:38px;text-align:center}
  .arm button.cancel ha-icon{--mdc-icon-size:72px}
  .dots{height:52px;border-radius:12px;background:rgba(0,0,0,.35);display:flex;align-items:center;
    justify-content:center;gap:14px;font-size:20px}
  .dots i{width:16px;height:16px;border-radius:50%;background:#fff}
  .pad{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(5,1fr);gap:10px;flex:1;min-height:0}
  .pad button{border-radius:14px;background:rgba(255,255,255,.17);font-size:34px;font-weight:600;
    display:flex;align-items:center;justify-content:center}
  .pad button.small{font-size:20px}
  .pad button.go{grid-column:1/-1;background:#fff;color:#12181d;font-size:26px;font-weight:700}

  .main{display:flex;flex-direction:column;min-width:0;min-height:0}
  .top{display:flex;align-items:center;gap:28px;padding:16px 24px 12px}
  .clock{font-size:56px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
  .clock small{font-size:22px;font-weight:500;margin-left:6px}
  .sub{color:var(--dim)} .top .r{margin-left:auto;display:flex;align-items:center;gap:12px;text-align:right}
  .top .r b{font-size:34px;line-height:1.1} .top .r ha-icon{--mdc-icon-size:44px}
  .body{flex:1;min-height:0;overflow-y:auto;padding:4px 24px 16px;display:flex;flex-direction:column;gap:14px;touch-action:pan-y}
  .body>*{flex-shrink:0}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(4,1fr)}
  .grid.three{grid-template-columns:repeat(3,1fr)}
  .body>.fill{flex:1 0 auto;grid-auto-rows:minmax(100px,1fr)}
  h2{font-size:18px;font-weight:600;color:var(--dim);margin-top:4px}
  .tile{background:var(--tile);border-radius:var(--r);padding:14px 16px;min-height:100px;min-width:0;
    display:flex;flex-direction:column;justify-content:space-between;gap:8px;text-align:left}
  .tile>ha-icon{--mdc-icon-size:38px}
  .tile b{display:block;font-size:19px;font-weight:600;overflow-wrap:anywhere}
  .tile .sub{font-size:17px}
  .tile.lit{background:var(--lit);color:var(--lit-ink)} .tile.lit .sub{color:#5a4410}
  .tile.bad{box-shadow:inset 0 0 0 3px var(--bad)} .tile.bad .sub{color:var(--bad);font-weight:700}
  .tile.sure{background:#fff;color:#12181d;box-shadow:none} .tile.sure .sub{color:#12181d;font-weight:700}
  .strip{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:12px}
  .chip{background:var(--tile);border-radius:14px;padding:10px 14px;min-width:0}
  .chip b{display:flex;align-items:center;gap:8px;font-size:18px;margin-top:2px} .chip ha-icon{--mdc-icon-size:26px} .chip.bad b{color:var(--bad)}
  .chip .sub{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .thermo{flex-direction:row;align-items:center;gap:10px}
  .thermo .t{flex:1;min-width:0} .thermo .t strong{font-size:40px;line-height:1.05;display:block}
  .thermo button.pm{width:58px;height:64px;border-radius:14px;background:var(--tile2);font-size:34px;text-align:center;flex:none}
  .thermo.big{padding:20px 24px;gap:18px} .thermo.big .t strong{font-size:72px}
  .thermo.big button.pm{width:104px;height:104px;font-size:52px}
  .thermo .sub{white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:5px} .thermo .sub ha-icon{--mdc-icon-size:22px}
  .read .sub{display:flex;align-items:center;gap:10px} .read ha-icon{--mdc-icon-size:28px}
  .read strong{font-size:34px;line-height:1.1}
  .cams{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
  .cam{position:relative;border-radius:var(--r);overflow:hidden;background:#000;aspect-ratio:16/10;padding:0}
  .cam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .cam span{position:absolute;left:0;right:0;bottom:0;padding:26px 16px 12px;font-size:20px;font-weight:600;
    background:linear-gradient(transparent,rgba(0,0,0,.8))}
  .nav{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px 24px 18px}
  .nav button{min-height:68px;border-radius:var(--r);background:var(--tile);display:flex;align-items:center;justify-content:center;
    gap:12px;font-size:20px;font-weight:600;color:var(--dim)}
  .nav button.sel{background:var(--ink);color:#12181d}
  .wide{border-radius:var(--r);background:var(--tile2);min-height:64px;padding:0 24px;font-weight:600;text-align:center}
  .wide.sure{background:#fff;color:#12181d}
  .toast{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);background:#fff;color:#12181d;border-radius:14px;
    padding:16px 24px;font-weight:600;z-index:3;max-width:80%}
  @media (max-height:770px){.clock{font-size:44px}.alarm{padding:16px;gap:10px}.state ha-icon{--mdc-icon-size:42px}
    .state b{font-size:29px}.tile{min-height:88px;padding:10px 14px;gap:4px}.tile>ha-icon{--mdc-icon-size:30px}.chip{padding:7px 14px}.fill{grid-auto-rows:minmax(88px,1fr)}
    .nav button{min-height:60px}.nav{padding-bottom:12px}.top{padding-top:10px}.body{gap:11px}}
  @media (orientation:portrait){.root{grid-template-columns:1fr;grid-template-rows:minmax(420px,44%) 1fr}
    .arm{grid-template-columns:repeat(3,1fr)}.arm button{flex-direction:column;justify-content:center;font-size:24px;padding:8px;gap:10px;text-align:center}
    .arm button.sure{font-size:20px}.arm button.cancel{grid-column:1/-1}}
  `;

  class HouseTabletCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="root"></div>`;
      this._root = this.shadowRoot.querySelector(".root");
      this._tab = "home";
      this._pin = "";
      this._msg = "";
      this._sure = null;
      this._target = {};
      this._camTick = Date.now();
      this._lastTouch = Date.now();
      const r = this._root;
      r.addEventListener("pointerdown", (e) => this._down(e));
      r.addEventListener("pointermove", (e) => {
        if (this._hold && Math.hypot(e.clientX - this._hx, e.clientY - this._hy) > 12) this._endHold();
      });
      r.addEventListener("pointerup", () => this._endHold());
      r.addEventListener("pointercancel", () => this._endHold());
      r.addEventListener("contextmenu", (e) => e.preventDefault());
      r.addEventListener("click", (e) => this._click(e));
      this._onKey = (e) => this._key(e);
      this._onSize = () => this._size();
    }

    static getStubConfig() {
      return { alarm: { entity: "alarm_control_panel.house_alarm" } };
    }

    setConfig(c) {
      if (!c || !c.alarm || !c.alarm.entity) throw new Error("Set alarm.entity in the card configuration");
      this._c = c;
      this._draw();
    }

    set hass(h) {
      this._h = h;
      this._watchAlarm();
      this._draw();
    }

    getCardSize() {
      return 12;
    }

    connectedCallback() {
      window.addEventListener("keydown", this._onKey);
      window.addEventListener("resize", this._onSize);
      this._timer = setInterval(() => this._tick(), 1000);
      requestAnimationFrame(this._onSize);
      setTimeout(this._onSize, 600);
    }

    disconnectedCallback() {
      window.removeEventListener("keydown", this._onKey);
      window.removeEventListener("resize", this._onSize);
      clearInterval(this._timer);
      this._pin = "";
    }

    _size() {
      const top = Math.max(0, this.getBoundingClientRect().top);
      this.style.height = `${Math.max(480, window.innerHeight - top)}px`;
    }

    _tick() {
      const now = Date.now();
      if (this._pin && now - this._lastTouch > 20000) this._pin = "";
      if (this._tab !== "home" && now - this._lastTouch > 120000) this._tab = "home";
      if (this._sure && now > this._sure.until) this._sure = null;
      if (this._toast && now > this._toast.until) this._toast = null;
      if (this._check && now > this._check.until) {
        if (this._check.cancel) this._askPin();
        else {
          this._check = null;
          this._msg = "No answer from the alarm. Try again.";
        }
      }
      if (now - this._camTick > 5000) this._camTick = now;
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
        if (st === "arming") this._armingAt = Date.now();
        else this._needPin = false;
        if (st?.startsWith("armed_") && this._check?.cancel) {
          this._check = null;
          this._msg = "Too late to cancel";
        }
        this._was = st;
      }
    }

    /* ---------- input ---------- */
    _down(e) {
      this._lastTouch = Date.now();
      this._held = false;
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      if (b.dataset.act === "digit") {
        this._digit(b.dataset.v); // on touch-down, so fast typing never drops a digit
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
      if (!this._h || !this._armed(this._s(this._c.alarm.entity)?.state)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.composedPath()[0];
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (/^\d$/.test(e.key)) {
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
      const go = {
        tab: () => {
          this._tab = v;
          const body = this.shadowRoot.querySelector(".body");
          if (body) body.scrollTop = 0;
        },
        back: () => (this._pin = this._pin.slice(0, -1)),
        clear: () => {
          this._pin = "";
          this._msg = "";
        },
        disarm: () => this._disarm(),
        cancel: () => this._cancel(),
        arm: () => this._arm(v),
        toggle: () => this._call("homeassistant", "toggle", { entity_id: v }).catch(() => {}),
        lock: () => this._lock(v),
        cover: () => this._cover(v),
        temp: () => this._temp(v, Number(b.dataset.d)),
        more: () => this._more(v),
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
    _temp(id, d) {
      const a = this._s(id).attributes;
      const cur = this._target[id]?.v ?? a.temperature;
      if (cur == null) return this._more(id);
      const v = Math.min(a.max_temp, Math.max(a.min_temp, cur + d));
      clearTimeout(this._target[id]?.t);
      this._target[id] = {
        v,
        t: setTimeout(() => {
          this._call("climate", "set_temperature", { entity_id: id, temperature: v })
            .catch(() => {})
            .finally(() => setTimeout(() => { delete this._target[id]; this._draw(); }, 2500));
        }, 900),
      };
    }

    /* ---------- drawing ---------- */
    _draw() {
      if (!this._h || !this._c) return;
      const t = document.createElement("template");
      t.innerHTML =
        this._alarm() +
        `<main class="main">${this._top()}<div class="body" data-key="${this._tab}">${this[`_t_${this._tab}`]()}</div>
        <nav class="nav">${TABS.map(([k, n, i]) =>
          `<button data-act="tab" data-v="${k}" class="${k === this._tab ? "sel" : ""}"><ha-icon data-leaf icon="${i}"></ha-icon>${n}</button>`).join("")}</nav></main>` +
        (this._toast ? `<div class="toast" role="alert">${esc(this._toast.text)}</div>` : "");
      morph(this._root, t.content);
    }

    _alarm() {
      const a = this._c.alarm;
      const s = this._s(a.entity);
      if (!s || DEAD.includes(s.state)) {
        const why = s
          ? "Home Assistant can't reach the alarm right now. Use the UniFi Protect app."
          : `${esc(a.entity)} doesn't exist yet. Add the alarm YAML and restart Home Assistant.`;
        return `<section class="alarm none" data-key="none"><div class="state"><ha-icon data-leaf icon="mdi:shield-remove-outline"></ha-icon><b>Alarm unavailable</b></div><div class="note">${why}</div></section>`;
      }
      const [label, icon, cls] = ALARM[s.state] || [s.state, "mdi:shield", "on"];
      const head = `<div class="state" role="status"><ha-icon data-leaf icon="${icon}"></ha-icon><b>${esc(label)}</b></div>`;

      if (!this._armed(s.state)) {
        const open = this._openDoors().map((d) => this._name(d));
        const note = open.length
          ? `<div class="note warn">Open: ${esc(open.join(", "))}</div>`
          : `<div class="note">All doors are closed.</div>`;
        const modes = a.modes || ["home", "away", "night"];
        return `<section class="alarm ${cls}" data-key="arm">${head}${note}<div class="arm">${modes.map((m) => {
          const sure = this._sure?.key === `arm-${m}`;
          return `<button data-act="arm" data-v="${m}" class="${sure ? "sure" : ""}"><ha-icon data-leaf icon="${MODES[m][1]}"></ha-icon><span>${
            sure ? "Tap again to arm with doors open" : `Arm ${MODES[m][0]}`}</span></button>`;
        }).join("")}</div></section>`;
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
      const people = (this._c.people || []).filter((p) => this._s(p.entity));
      const home = people.filter((p) => this._s(p.entity).state === "home").map((p) => this._name(p));
      return `<header class="top"><div class="clock">${time}<small>${ap || ""}</small></div>
        <div><div>${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
        ${people.length ? `<div class="sub">${home.length ? `Home: ${esc(home.join(", "))}` : "Nobody home"}</div>` : ""}</div>
        ${w && !DEAD.includes(w.state) ? `<div class="r"><ha-icon data-leaf icon="${wi}"></ha-icon><div><b>${Math.round(w.attributes.temperature)}\u00b0</b><div class="sub">${wn}${feels != null ? `, feels ${Math.round(feels)}\u00b0` : ""}</div></div></div>` : ""}</header>`;
    }

    _light(it) {
      const s = this._s(it.entity);
      const dead = !s || DEAD.includes(s.state);
      const on = s?.state === "on";
      const pct = on && s.attributes.brightness ? ` ${Math.round(s.attributes.brightness / 2.55)}%` : "";
      const icon = it.icon || (it.entity.startsWith("fan.") ? "mdi:fan" : on ? "mdi:lightbulb" : "mdi:lightbulb-outline");
      return `<button class="tile ${on ? "lit" : ""}" data-key="${it.entity}" data-act="toggle" data-v="${it.entity}" data-more="${it.entity}" aria-pressed="${on}" ${dead ? "disabled" : ""}>
        <ha-icon data-leaf icon="${icon}"></ha-icon><div><b>${esc(this._name(it))}</b><span class="sub">${dead ? "Offline" : on ? `On${pct}` : "Off"}</span></div></button>`;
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

    _thermo(big) {
      const id = this._c.climate?.entity;
      const s = this._s(id);
      if (!s) return "";
      const a = s.attributes;
      const set = this._target[id]?.v ?? a.temperature;
      const act = { heating: "Heating", cooling: "Cooling", fan: "Fan running", idle: "Idle", off: "Off", drying: "Drying" }[a.hvac_action] || "";
      const actIcon = { heating: "mdi:fire", cooling: "mdi:snowflake", fan: "mdi:fan", drying: "mdi:water-percent" }[a.hvac_action] || "mdi:thermostat";
      const goal = set != null ? `${big ? "Set to" : "Set"} ${set}\u00b0` : a.target_temp_low != null ? `${a.target_temp_low}\u00b0 to ${a.target_temp_high}\u00b0` : "Off";
      const dis = set == null ? "disabled" : "";
      return `<div class="tile thermo ${big ? "big" : ""}" data-key="thermo"><button class="pm" data-act="temp" data-v="${id}" data-d="-1" aria-label="Cooler" ${dis}>\u2212</button>
        <button class="t" style="text-align:center" data-act="more" data-v="${id}"><strong>${a.current_temperature != null ? Math.round(a.current_temperature) : "\u2013"}\u00b0</strong><span class="sub"><ha-icon data-leaf icon="${actIcon}"></ha-icon>${goal}${big && act ? `. ${act}` : ""}</span></button>
        <button class="pm" data-act="temp" data-v="${id}" data-d="1" aria-label="Warmer" ${dis}>+</button></div>`;
    }

    _t_home() {
      const c = this._c;
      const sec = (c.security || []).filter((d) => d.chip !== false);
      return `<div class="grid three">${(c.locks || []).map((l) => this._lockTile(l)).join("")}${(c.covers || []).map((l) => this._coverTile(l)).join("")}${this._thermo(false)}</div>
        <div class="strip">${sec.map((d) => {
          const st = this._s(d.entity)?.state;
          const dead = !st || DEAD.includes(st);
          const on = this._isOpen(d);
          const [y, n] = d.motion ? ["Motion", "Quiet"] : ["Open", "Closed"];
          return `<div class="chip ${(on && !d.motion) || dead ? "bad" : ""}" data-key="${d.entity}"><div class="sub">${esc(this._name(d))}</div><b><ha-icon data-leaf icon="${this._secIcon(d, on)}"></ha-icon>${dead ? "Offline" : on ? y : n}</b></div>`;
        }).join("")}</div>
        <div class="grid fill">${(c.favorites || []).filter((f) => this._visible(f)).map((f) => (f.action === "all_off" ? this._allOffTile(f) : this._light(f))).join("")}</div>`;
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
        (this._c.lights || []).map((r) => `<h2 data-key="h-${esc(r.room)}">${esc(r.room)}</h2><div class="grid" data-key="${esc(r.room)}">${r.items.map((i) => this._light(i)).join("")}</div>`).join("");
    }

    _t_climate() {
      const c = this._c.climate || {};
      const read = (it) => {
        const s = this._s(it.entity);
        const v = Number(s?.state);
        return `<div class="tile read" data-key="${it.entity}"><span class="sub"><ha-icon data-leaf icon="${it.icon || "mdi:thermometer"}"></ha-icon>${esc(this._name(it))}</span><strong>${Number.isFinite(v) && s ? `${Math.round(v)}\u00b0` : "\u2013"}</strong></div>`;
      };
      return `${this._thermo(true)}<h2>Rooms</h2><div class="grid three">${(c.rooms || []).map(read).join("")}</div>
        <h2>Fans</h2><div class="grid three">${(c.fans || []).map((f) => this._light(f)).join("")}</div>`;
    }

    _t_cameras() {
      return `<div class="cams">${(this._c.cameras || []).map((it) => {
        const s = this._s(it.entity);
        const pic = s && s.state !== "unavailable" && s.attributes.entity_picture;
        const url = pic && (this._h.hassUrl ? this._h.hassUrl(pic) : pic);
        return `<button class="cam" data-key="${it.entity}" data-act="more" data-v="${it.entity}">${url ? `<img alt="" src="${esc(url)}&t=${this._camTick}">` : ""}<span>${esc(this._name(it))}${url ? "" : ": offline"}</span></button>`;
      }).join("")}</div><div class="sub">Pictures refresh every 5 seconds. Tap one for live video.</div>`;
    }
  }

  if (!customElements.get("house-tablet-card")) customElements.define("house-tablet-card", HouseTabletCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "house-tablet-card", name: "House Tablet Card", description: "Full-screen wall panel with alarm keypad" });
  console.info(`House Tablet Card ${VERSION}`);
})();
