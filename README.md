# SmartDrive Guardian – PWA prototype

Mobile-first Progressive Web App prototype for the SmartDrive Guardian IoT group project.

## Included
- Five screens: Home, Alerts, Contacts, History and Settings.
- Premium automotive dark theme with orange accents.
- Local persistence for contacts, preferences and event history.
- Web Bluetooth client scaffold.
- PWA manifest and service worker for installability/offline app shell.
- User-initiated call/SMS actions only; no automatic emergency dispatch.

## Run locally
Web Bluetooth requires a secure context. `localhost` is considered secure for local development.

```bash
cd smartdrive-guardian
python3 -m http.server 8000
```
Open `http://localhost:8000` in Chrome. For phone testing, deploy on HTTPS and open in Chrome on Android.

## BLE integration contract
The UUIDs in `js/bluetooth/ble-config.js` are proposed placeholders and must match the Raspberry Pi GATT server exactly:
- Service: `12345678-1234-5678-1234-56789abcdef0`
- Driver Status (Read/Notify): `12345678-1234-5678-1234-56789abcdef1`
- Drowsiness Metrics (Read/Notify): `12345678-1234-5678-1234-56789abcdef2`
- Emergency Event (Notify): `12345678-1234-5678-1234-56789abcdef3`
- System Control (Write): `12345678-1234-5678-1234-56789abcdef4`

The current parser expects one complete UTF-8 JSON object per BLE notification. Larger messages require a mutually agreed fragmentation/reassembly strategy or compact binary payload. Commands are JSON objects, e.g. `{ "command": "START_MONITORING", "timestamp": 123 }`.

## Example payloads
```json
{"type":"driver_status","status":"WARNING","drowsiness_level":65,"eye_status":"CLOSED","monitoring":true}
```
```json
{"type":"emergency","event_id":"EVT001","severity":"CRITICAL","reason":"PROLONGED_EYE_CLOSURE","timestamp":1795273200}
```

## Limitations
- Target Chrome on Android for Web Bluetooth; iOS Safari does not offer equivalent Web Bluetooth support.
- A PWA cannot guarantee continuous BLE operation while suspended or the phone is locked.
- Offline app shell does not mean BLE works without an active browser/device connection.
- Calls and SMS are user-initiated; the app does not automatically contact emergency services.
- Academic prototype, not a certified driver safety system.
