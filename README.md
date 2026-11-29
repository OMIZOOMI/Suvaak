# Suvaak

Suvaak is a mobile-first demo workspace for home kitchens. It stores confirmed changes and Undo history in this browser, separately from your profile, language, theme and voice preferences. Today and Tomorrow follow Asia/Kolkata.

## Project layout

```
app/                 Standalone browser demo
assets/brand/        Canonical brand assets
public/              Browser-delivered application files
src/                 Server, build, and asset-loading code
test/                Automated tests
```

Run from the repository root with Node 22 or later:

    npm run dev
    npm test
    npm run build

The build also refreshes the standalone demo at `app/index.html`.

Open http://localhost:4173. Tap Speak to Suvaak in a browser with speech recognition enabled, or open Type instead. The language selector changes both the UI and recognition language. Hinglish and Hindi use hi-IN recognition. English uses en-IN. Accent recognition and spoken replies depend on the browser's speech service, permissions and installed voices.

To enable the Coarena interpreter, copy .env.example to .env and set COARENA_API_KEY. COARENA_MODEL is optional. Without it, the server selects a model from the authenticated catalog. The prototype also has a local interpreter so the seeded demos and editable fields work if the model API is unavailable. Only the server uses the API key. Profile & Settings shows whether the server has a key configured, not whether the live service has been verified.

## Profile & Settings

Use the gear in the top-right header to edit your kitchen profile, choose Light or Dark, switch language, and toggle automatic spoken replies. The readiness card explains microphone support and the server's Coarena configuration.

Demo & Safety shows the recent undoable changes without inventing timestamps. Reset demo data requires a separate confirmation, restores the sample records, clears Undo history and preserves preferences. It cannot be undone.

For a phone on the same Wi-Fi network, start the dev server with:

    CHALAO_HOST=0.0.0.0 npm run dev

Open the Mac's LAN IP with port 4173. Plain HTTP on a LAN may prevent mobile microphone access; use a secure HTTPS deployment for the live voice demo.

## Demo

- Type or say “Kal 20 extra lunch kar sakte hain?” then “Later slot wala option. Customer se pooch lo.” Choose a customer, review the draft, and confirm. Open Orders for Tomorrow to simulate acceptance or decline. Share opens the device share sheet or copies the draft for manual sending.
- Type or say “Sharma ji ke kal se do tiffin kam.” Pick Sector 14, review the daily counts and bill, and confirm. Try “Undo that” or tap Undo. Spoken confirmation is available only while a confirmation is visible.
- The WhatsApp inbox accepts pasted messages for review. Simulated replies are labelled on the reservation card.
- In Orders → Delivery batches, use To deliver or Delivered to filter the selected date. Open a batch and mark a confirmed order delivered on or after its scheduled date.
- In Payments, select the billing month, expand a customer and choose Money received, and enter a whole-rupee amount and a payment date within that month. Confirming reduces the balance. Undo can reverse either change.
