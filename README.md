# House Tablet Card

A full-screen Home Assistant wall panel for tablets around 11 inches. The alarm's state is always at the top, and the Security tab has the arm buttons and a PIN keypad. Other tabs show lights, climate, door status, locks, garage doors, cameras and rooms. Nothing scrolls: tiles resize to fit the screen, and very long lists split into pages.

Everything is set in the dashboard YAML, so there is no need to edit the JavaScript.

![Home tab with the alarm disarmed](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/home.png)

| Security | Rooms | Lights |
|---|---|---|
| ![Security tab with a low battery alert](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/security.png) | ![Rooms tab](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/rooms.png) | ![Lights tab](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/lights.png) |
| **Climate** | **Keypad while armed** | **Doorbell popup** |
| ![Climate tab while heating](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/climate.png) | ![PIN keypad](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/keypad.png) | ![Doorbell popup with quick replies](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/doorbell.png) |
| **Forecast** | **One room** | **Cameras** |
| ![Full-screen forecast](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/forecast.png) | ![One room](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/room.png) | ![Cameras tab](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/cameras.png) |
| **Calendar month** | **Calendar week** | **Climate while cooling** |
| ![Calendar month view](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/calendar.png) | ![Calendar week view](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/calendar-week.png) | ![Climate tab in Auto while cooling](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/cooling.png) |
| **Lists** | **Thermostat PIN** | |
| ![Lists page](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/lists.png) | ![Thermostat PIN page](https://raw.githubusercontent.com/bmmiller/ha-house-tablet-card/main/images/thermostat-pin.png) | |

Screenshots use sample data.

## Install with HACS

1. In HACS, open the three-dot menu and choose **Custom repositories**.
2. Add `https://github.com/bmmiller/ha-house-tablet-card` with the type **Dashboard**.
3. Open **House Tablet Card**, choose **Download**, then reload the browser.

HACS normally adds the dashboard resource itself. If your resources are managed in YAML, add it by hand:

```yaml
url: /hacsfiles/ha-house-tablet-card/house-tablet-card.js
type: module
```

If you installed the card by hand before, remove the old `/local/house-tablet-card.js` resource so that only one copy loads.

## Updates

Versions are named `YYYY.MM.X`, such as `v2026.12.1`: the year, the month, and the release number within that month. HACS offers each new [release](https://github.com/bmmiller/ha-house-tablet-card/releases) as an update in Home Assistant.

## Example dashboard

Use a `panel` view so the card fills the screen. Only `alarm.entity` is required.

```yaml
title: Tablet
views:
  - title: Tablet
    path: home
    type: panel
    cards:
      - type: custom:house-tablet-card
        alarm:
          entity: alarm_control_panel.house_alarm
          source: alarm_control_panel.my_alarm           # optional, for the exit countdown
          wrong_pin_sensor: sensor.house_alarm_wrong_pins # optional, for "Wrong PIN"
          modes: [home, away, night]
          # side_panel: true   # keep the alarm at the side of every tab
        weather: weather.home
        people:
          - { entity: person.alex, name: Alex }
          - { name: Robin, always_home: true }   # someone without a phone
        locks:
          - { entity: lock.front_door, name: Front door lock }
        covers:
          - { entity: cover.garage_door, name: Garage door }
        security:
          - { entity: binary_sensor.front_door, name: Front door, icon: "mdi:door-closed", icon_open: "mdi:door-open" }
          - { entity: binary_sensor.hall_motion, name: Hall, motion: true, warn: false }
          - { entity: cover.garage_door, name: Garage door, chip: false }
        favorites:
          - { entity: light.kitchen, name: Kitchen, icon: "mdi:fridge-outline" }
          - { action: all_off, name: All lights off }
        home_sensors:   # optional readouts on the Home tab
          - { entity: sensor.bedroom_temperature, name: Upstairs, icon: "mdi:thermometer" }
          - { entity: sensor.washer_power, name: Washer, icon: "mdi:washing-machine", running_above: 5 }
        lights:
          - room: Downstairs
            items:
              - { entity: light.kitchen, name: Kitchen, icon: "mdi:fridge-outline" }
              - { entity: light.living_room, name: Living room, icon: "mdi:sofa" }
        climate:
          entity: climate.thermostat
          humidifiers:   # optional; humidifiers and dehumidifiers
            - { entity: humidifier.whole_house, name: Humidifier }
            - { entity: humidifier.basement, name: Dehumidifier, power: sensor.dehumidifier_power, running_above: 200 }
          rooms:
            - { entity: sensor.kitchen_temperature, name: Kitchen }
          fans:
            - { entity: fan.bedroom, name: Bedroom, icon: "mdi:ceiling-fan" }
        cameras:
          - { entity: camera.front_door, name: Front door }
```

### Full screen

Add `fullscreen: true` to hide Home Assistant's sidebar and top bar while the card is showing. Other dashboards are not affected.

To get the menus back, for example to edit the dashboard, hold the clock for one second. They hide again after two minutes without a touch, or when you hold the clock again. The menus stay while you are editing.

This hides Home Assistant's menus, not the browser's or tablet's own bars. Use a kiosk browser or the companion app's full screen setting for those. The sidebar part needs a Home Assistant version with built-in kiosk mode.

### People

Each person in `people` gets a circle at the top: in color with a house while home, gray while away, and with a blue pin at a named zone such as Work. It shows the person's photo from Home Assistant, or their initial if there is none. Tap it for details.

For someone without a phone, leave out `entity` and add `always_home: true`. You can also set `icon` or `color` (such as `"#8e24aa"`) for each person.

### Home tab

Under the lights, the Home tab shows what is coming up on your calendars in the next seven days and what is on your to-do lists. Tap the calendar panel or a list to open it. The events come from the calendars you picked on the calendar page.

Add `home_sensors` for a row of small readouts. Eight fit across an 11-inch tablet. Tap one for its history. With `running_above`, a power sensor shows **Running** or **Off** instead of watts.

On small screens the readouts are left out first, and then the panels become two buttons. Add `home_panels: false` to leave the panels out and put the calendar and list icons back next to the date.

### Doorbell popup

Add `doorbell` to show live video, with sound, when someone rings.

```yaml
        doorbell:
          entity: event.front_door_doorbell   # or a binary_sensor that turns on
          camera: camera.front_door
          name: Front door
          seconds: 60   # how long it stays open after the ring or the last touch
          talk_app: com.ubnt.unifi.protect   # optional, Android: adds a Talk button that opens this app
          # Optional quick replies, spoken by the doorbell
          speaker: media_player.front_door_speaker
          tts: tts.home_assistant_cloud
          replies:      # up to 6
            - One moment, please
            - { name: Leave package, message: "Please leave the package by the door. Thank you!" }
```

The popup never covers the PIN keypad. Browsers block sound until the page has been touched once since it loaded; until then the popup opens muted with a **Turn sound on** button. The card can't wake a tablet whose screen is off. Tapping a quick reply speaks it through the doorbell.

The card can't carry a live conversation itself. With `talk_app`, the popup gets a **Talk** button that opens your doorbell's own Android app, where you can talk. Give the app's package name, such as `com.ubnt.unifi.protect` for UniFi Protect. It opens the app, not a particular camera. The popup mutes itself so you don't hear the doorbell twice.

In Fully Kiosk Browser, turn on **Web Content > Open Other URL Schemes** first. If you use its Kiosk Mode, also add the app to **Kiosk Mode > App Whitelist**. **Regain Focus After Idle Time** brings the dashboard back afterward.

### Weather background

With `weather` set, the Home tab shows an animated sky that follows the current conditions: sun, clouds, rain, snow, hail, fog, wind, lightning, or stars and a moon. Day and night come from `sun.sun`. The animation runs only while the Home tab is showing, and stays still on devices set to reduce motion.

To turn it off, add `weather_background: false` next to `weather`.

### Forecast

Tap the weather in the top corner for a full-screen forecast with current conditions, the next hours and the coming days. **Back** returns to the tab you were on. The alarm panel is hidden while the forecast is open, and comes back by itself if the alarm starts arming, needs a PIN or goes off, or if someone rings the doorbell. It shows whatever hourly and daily forecasts your `weather` entity provides.

### Climate

The Climate tab has a large thermostat like Home Assistant's own: the target on a dial, the current temperature, minus and plus, and buttons for the modes your thermostat offers. **Auto** is Home Assistant's heat/cool mode. It has two targets: tap **Heat to** or **Cool to**, then use minus and plus. **Off** needs a second tap.

While the system is heating, every thermostat tile turns orange with flames. While it is cooling, the tile turns blue with a spinning fan. This follows what the equipment is doing, not the selected mode, so a thermostat set to Heat stays dark while it is idle. The animation stops if the device asks for reduced motion.

A humidifier's tile turns blue with dripping water while it is running, and a dehumidifier's turns sand-colored with drops drying up. Some devices don't tell Home Assistant whether they are running or only switched on. For those, the card compares the current humidity with the target. For an exact answer, plug the device into a power meter and add its sensor as `power`, with `running_above` set to a wattage between its fan alone and its full power.

Set `name` under `climate` to change the heading from "Thermostat". Room sensors are shown as small readouts.

#### Thermostat PIN

You can ask for a PIN before anyone changes a thermostat from this card. It covers the temperature, the mode, and the details window, for every thermostat on the card. The right PIN is good for five minutes, however many changes are made, and then it is asked again. Five wrong PINs in a row block it for a minute.

1. Put `climate_pin: "your PIN"` in `secrets.yaml`, digits only, keeping the quotes.
2. Add this to `configuration.yaml` and restart. The label after `script` lets it sit beside your existing `script:` line.

```yaml
script climate_pin:
  check_climate_pin:
    alias: Check the thermostat PIN
    mode: queued
    trace:
      stored_traces: 0   # don't keep typed PINs in the script's history
    fields:
      code:
        description: The PIN typed on the tablet
    sequence:
      - variables:
          expected_pin: !secret climate_pin
      - variables:
          result:
            ok: "{{ (code | default('', true) | string) == (expected_pin | string) }}"
      - stop: PIN checked
        response_variable: result
```

3. Add the script to the card:

```yaml
        climate:
          entity: climate.thermostat
          pin: script.check_climate_pin
          require_pin: true   # false turns the PIN off
```

Without `pin` or `require_pin`, no PIN is asked. `require_pin` can also be a toggle, such as `input_boolean.thermostat_pin`, so you can switch the PIN on and off from Home Assistant.

The script keeps the PIN in Home Assistant and only answers yes or no. This stops changes on this card, not in other dashboards or the Home Assistant app.

### Calendar

Tap the calendar panel on the Home tab for a full-screen calendar with month, week and day views. It appears when Home Assistant has any calendars. In the month view, double-tap a day to open that day, or double-tap a **Week** button on the left to open that week. In the week view, tap a day's name to open it. Tap an event in the week or day view for its details.

The calendar uses the whole screen. To pick which calendars to show, tap the list button next to **Back**. The list opens over the calendar and closes when you tap outside it, or by itself after about 20 seconds. The choice is saved in your Home Assistant user profile, so it is the same on every device signed in as that user. An event that is on more than one calendar is shown once.

Each calendar uses the color saved in Home Assistant. The Google Calendar integration copies the color from Google when a calendar is first added, so calendars added before Home Assistant supported this have none. Set a color in the calendar entity's settings, or here:

```yaml
        calendar:            # optional; use "calendar: false" to leave it out
          first_day: sunday
          colors:
            calendar.family: "#0b8043"
```

Hidden calendar entities are left out. The calendar is for viewing only.

### Lists

Tap **Lists** on the Home tab to see every to-do list in Home Assistant, or tap one list to open it. The panel appears when there is at least one.

- **Type** an item and press **Add**. To delete by typing, enter the item's name and press **Delete**. Matching items are outlined as you type.
- **Speak** by tapping the microphone. Say "add milk", "delete milk", "change milk to oat milk" or "check off milk". Name a list to use another one: "add paper towels to the Costco list". Just "milk" adds milk.
- To add several items by voice, pause between them: "milk, eggs, and bread". Without pauses, "mac and cheese" stays one item.
- **Edit** an item by tapping its name. Change the text and press **Save**, or tap **Speak** and say the new name.
- **Tap** the circle to tick an item off, or the trash can to delete it. Deleting and editing show **Undo** for ten seconds.

If a name matches more than one item, nothing is changed and the card asks for the full name.

Voice uses the speech-to-text of your Home Assistant voice assistant, such as Home Assistant Cloud or Whisper. It needs a secure (https) address and permission to use the tablet's microphone. The microphone is on only while the button is red. The preferred assistant is used if it has speech-to-text, otherwise the first one that does. To choose one, or to hide the icon:

```yaml
        lists:               # optional; use "lists: false" to leave them out
          pipeline: 01abc...  # the assistant's ID
```

### Assistant

The blue microphone in the top right corner is on every page. Tap it and say what you want, such as "turn off the kitchen lights" or "is the garage door open?". Your Home Assistant voice assistant carries it out. The answer is shown on the screen and spoken if the assistant has text-to-speech.

The card uses your preferred assistant if it has speech-to-text, otherwise the first one that does. Add an AI conversation agent to that assistant in Home Assistant to have it understand free-form requests. The microphone has the same requirements as on the Lists page.

```yaml
        assistant:           # optional; use "assistant: false" to hide the microphone
          pipeline: 01abc...  # the assistant's ID
```

The assistant can control everything that is exposed to it, and it doesn't ask for the card's PINs. If you use a thermostat PIN, turn off the thermostat under **Settings > Voice assistants > Expose**.

#### Use Google instead

On an Android tablet, the microphone can start Google's assistant (Gemini on current Android versions) instead of Home Assistant's:

```yaml
        assistant: google
```

- To control your home, link Home Assistant to Google Home and sign in to the tablet with an account that belongs to that home. Google then decides what it can control, not the card.
- In Fully Kiosk Browser, turn on **Web Content > Open Other URL Schemes**. If you use its Kiosk Mode, also add `com.google.android.googlequicksearchbox` and `com.google.android.apps.bard` to **Kiosk Mode > App Whitelist**.
- The Lists page still uses Home Assistant's speech-to-text.

To start a different assistant, give its Android link: `assistant: { open: "intent:#Intent;action=android.intent.action.ASSIST;end" }`.

### Security tab

Add `security_tab` to show a tab with the alarm, active alerts, sensor status, battery levels and cameras. The tab button shows how many alerts need attention.

The arm buttons run across the top of this tab. Once the alarm is armed, the PIN keypad takes their place at the side. Every other tab shows the alarm's state next to the date; tap it to come here. The card also opens this tab by itself while the alarm is arming, waiting for a PIN or going off, and stays on it until that is over.

To keep the alarm at the side of every tab instead, add `side_panel: true` under `alarm`. Without `security_tab` it is always at the side.

```yaml
        security_tab:
          low_battery: 20   # percent
          cameras:          # optional; leave out to use the main cameras list
            - { entity: camera.front_door, name: Front door }
          sensors:
            - { entity: binary_sensor.front_door, name: Front door, battery: sensor.front_door_battery, alarms: [binary_sensor.front_door_tamper] }
            - { entity: binary_sensor.hall_smoke, name: Hall smoke, battery: sensor.hall_smoke_battery }
            - { entity: event.smoke_alarm, name: Smoke alarm, type: smoke }
            - { entity: binary_sensor.water_heater_leak, name: Water heater, quiet: true }
```

| Option | What it does |
|---|---|
| `battery` | Battery level sensor to show on the tile |
| `alarms` | Extra entities, such as tamper or CO, that put this tile into alarm |
| `quiet: true` | No tile; appears only in the alert bar |
| `type` | Wording and severity when the entity has no device class: `smoke`, `carbon_monoxide`, `gas`, `moisture`, `glass`, `tamper`, `problem`, `door`, `window`, `motion`, `occupancy` |
| `minutes` | For `event` entities, how long an event counts as active (default 10) |

Motion and occupancy are shown but never count as alerts. Offline sensors do.

### Rooms tab

Add `rooms` to show a button for each room. Tap one to see everything in it.

```yaml
        rooms:
          - name: Bedroom
            icon: mdi:bed
            temperature: sensor.bedroom_temperature      # optional, shown on the button
            occupancy: binary_sensor.bedroom_occupancy   # optional, shown on the button
            items:
              - { entity: light.bedroom, name: Lamp }
              - { entity: fan.bedroom, name: Fan }
              - { entity: sensor.bedroom_temperature, name: Temperature }
```

Items can be lights, fans, switches, humidifiers, locks, covers, thermostats, media players, sensors, binary sensors or events. `battery`, `alarms` and `type` work here too.

To show another card in this tab instead of the buttons, such as a floor plan, add its settings as `rooms_card`. It fills the whole tab. If you also have `rooms`, an **All devices** button at the bottom opens the list of rooms.

The other card can open one of your `rooms` by sending an `open-room` event with `detail: { room: "kitchen" }`. It must bubble and be composed. The card looks for a room with that name, or with that value in `card_room`, which can be a list.

```yaml
        rooms_card:
          type: custom:my-floor-plan-card   # any card that is already installed
```

#### Keep a private card behind the login

Home Assistant serves files in its `www` folder without a login. If your card shows something private, such as the layout of your home, keep its code in a dashboard instead. Dashboards are only sent to people who are logged in.

1. In **Settings > Dashboards**, add a new dashboard from scratch, with **Show in sidebar** off.
2. Open it, choose **Edit**, then **Raw configuration editor**, and paste this, with the card's JavaScript indented under `code`:

   ```yaml
   views:
     - title: Card code
       cards:
         - type: markdown
           content: This dashboard holds the code of a card.
           code: |
             // the card's JavaScript goes here
   ```

3. Add the dashboard's address to the tablet card, next to `rooms_card`:

   ```yaml
        rooms_card_code: my-card-code
   ```

Everyone with a login to your Home Assistant can still read it. Don't add the card as a dashboard resource as well.

### Options

| Option | Where | What it does |
|---|---|---|
| `name`, `icon` | any item | Label and [Material Design icon](https://pictogrammers.com/library/mdi/) |
| `icon_open` | `security` | Icon shown while open, or while motion is detected |
| `motion: true` | `security` | Shows Motion/Quiet instead of Open/Closed |
| `warn: false` | `security` | Ignored by the open-door check when arming |
| `chip: false` | `security` | Checked when arming, but not shown |
| `min`, `max`, `step` | `climate.humidifiers` | Limits and step for the target humidity. Defaults come from the device, with steps of 5 if it gives none |
| `power`, `running_above` | `climate.humidifiers` | Power sensor that tells when the device is running, and the watts it must be above (default 20) |
| `show_when` | `favorites` | Shows the button only while this entity is `on` |
| `action: all_off` | `favorites` | Turns off every light in the `lights` list |

Tap a light or fan to switch it, and hold it for details such as brightness. Unlocking, moving a garage door, turning off all lights, and arming with a door open each need a second tap.

## Cancel while arming

During the exit countdown, the card shows a large **Cancel** button instead of the keypad. It asks `alarm.entity` to disarm without a PIN. If the alarm refuses, the keypad appears and your PIN cancels it.

The template panel below allows a cancel without a PIN only while the alarm is arming. If you added it before `v2026.12.1`, update your copy to match, including the `disarmed` conditions, then restart Home Assistant. Those conditions matter: without them, someone could re-arm an armed panel to start a new countdown, then cancel it without the PIN.

## PIN protection

**The card does not check the PIN.** It sends the PIN to `alarm.entity`, and that alarm panel must check it. If your alarm panel already requires a code, use it directly.

If it doesn't, this template panel adds one. Put `alarm_pin: "your PIN"` in `secrets.yaml`, keeping the quotes, then add this to `configuration.yaml` and restart. Replace `alarm_control_panel.my_alarm` with your own panel. If you already have a `template:` section, add the two list items to it.

```yaml
template:
  - alarm_control_panel:
      - name: House Alarm
        unique_id: house_alarm_pin_panel
        state: "{{ states('alarm_control_panel.my_alarm') }}"
        availability: "{{ has_value('alarm_control_panel.my_alarm') }}"
        code_format: number
        code_arm_required: false
        arm_home:
          - condition: state
            entity_id: alarm_control_panel.my_alarm
            state: disarmed
          - action: alarm_control_panel.alarm_arm_home
            target: { entity_id: alarm_control_panel.my_alarm }
        arm_away:
          - condition: state
            entity_id: alarm_control_panel.my_alarm
            state: disarmed
          - action: alarm_control_panel.alarm_arm_away
            target: { entity_id: alarm_control_panel.my_alarm }
        arm_night:
          - condition: state
            entity_id: alarm_control_panel.my_alarm
            state: disarmed
          - action: alarm_control_panel.alarm_arm_night
            target: { entity_id: alarm_control_panel.my_alarm }
        disarm:
          - variables:
              expected_pin: !secret alarm_pin
          - if:
              - condition: template
                value_template: >-
                  {{ is_state('alarm_control_panel.my_alarm', 'arming')
                     or (code | default('', true) | string) == (expected_pin | string) }}
            then:
              - action: alarm_control_panel.alarm_disarm
                target: { entity_id: alarm_control_panel.my_alarm }
            else:
              - event: house_alarm_wrong_pin

  - triggers:
      - trigger: event
        event_type: house_alarm_wrong_pin
        id: wrong
      - trigger: state
        entity_id: alarm_control_panel.my_alarm
        to: disarmed
        id: reset
    sensor:
      - name: House Alarm Wrong PINs
        unique_id: house_alarm_wrong_pins
        state: "{{ 0 if trigger.id == 'reset' else (this.state | int(0)) + 1 }}"
```

The original panel can still be disarmed without a PIN. Give the tablet its own non-admin user, and keep the original panel off any dashboard it can open. Test arming, cancelling, a wrong PIN and the right PIN before relying on it.

## Limitations

- English only, with US dates and a 12-hour clock.
- Camera pictures refresh every 5 seconds. Tap one for live video.
