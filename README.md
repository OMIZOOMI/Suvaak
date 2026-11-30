# Suvaak

Start with **Node.js 22.9 or later**. The demo runs with zero API keys and no `.env` file.

```sh
npm install
npm run dev
```

Open http://localhost:4173. A fresh kitchen starts at zero. Tap **Speak to Suvaak** and say “Add customer Gita,” or choose **Try sample kitchen** to run the demo below. Use **Type instead** if your browser cannot use the mic.

Suvaak is a mobile-first demo workspace for home kitchens. It stores confirmed changes and Undo history in this browser, separately from your profile, language, theme and voice preferences. Today and Tomorrow follow Asia/Kolkata.

## Project layout

```
app/                 Standalone browser demo
assets/brand/        Canonical brand assets
public/              Browser-delivered application files
src/                 Server, build, and asset-loading code
test/                Automated tests
```

Run the checks from the repository root:

    npm test
    npm run build

The build also refreshes the standalone demo at `app/index.html`.

## Render Static Site

Create a **Static Site** in Render, connect `OMIZOOMI/Suvaak`, and select the `main` branch. Use these settings and deploy:

    Build Command: npm run build
    Publish Directory: app

The generated site runs locally in the browser without API keys, a Node server, or a parser API. Open the HTTPS URL in a browser that supports speech recognition and allow microphone access. Speech recognition is provided by the browser, may require a network connection, and depends on device and language support. **Type instead** is available if speech isn’t supported. Test the microphone and WhatsApp handoff on the phone you’ll use for the demo.

The language selector changes both the UI and recognition language. Hinglish and Hindi use hi-IN recognition. English uses en-IN. Accent recognition and spoken replies depend on the browser's speech service, permissions and installed voices.

To enable the Coarena interpreter, copy .env.example to .env and set COARENA_API_KEY. COARENA_MODEL is optional. Without it, the server selects a model from the authenticated catalog. The prototype also has a local interpreter so the seeded demos and editable fields work if the model API is unavailable. Only the server uses the API key. Profile & Settings shows whether the server has a key configured, not whether the live service has been verified.

## Profile & Settings

Use the gear in the top-right header to edit your kitchen profile, choose Light or Dark, switch language, and toggle automatic spoken replies. The readiness card explains microphone support and the server's Coarena configuration.

Use **Replay guide** to see the spotlight tour again. **Start fresh (0 tiffins)** and **Load sample kitchen** ask before replacing saved kitchen data.

Tap the mic during a spoken reply to interrupt and speak. **Heard** shows the recognized text and lets you edit and submit it. **Listen after a question** is off by default. When enabled, it opens a five-second reply window after a clarification. Saved changes still need an explicit confirmation, and opening WhatsApp requires a tap.

Demo & Safety shows the recent undoable changes without inventing timestamps. Reset demo data requires a separate confirmation, restores the sample records, clears Undo history and preserves preferences. It cannot be undone.

For a phone on the same Wi-Fi network, start the dev server with:

    CHALAO_HOST=0.0.0.0 npm run dev

Open the Mac's LAN IP with port 4173. Plain HTTP on a LAN may prevent mobile microphone access; use a secure HTTPS deployment for the live voice demo.

## Demo

- Type or say “Kal 20 extra lunch kar sakte hain?” then “Later slot wala option. Customer se pooch lo.” Choose a customer, review the draft, and confirm. Open Orders for Tomorrow to simulate acceptance or decline. Share opens the device share sheet or copies the draft for manual sending.
- Type or say “Sharma ji ke kal se do tiffin kam.” Pick Sector 14, review the daily counts and bill, and confirm. Try “Undo that” or tap Undo. Spoken confirmation is available only while a confirmation is visible.
- Say “Sabko WhatsApp group mein bhej do ki aaj lunch mein rajma chawal aur 4 roti hai, 11:30 tak confirm kar dein.” Review the draft, save it, and tap **Open WhatsApp** or **Copy**. Choose the group and send in WhatsApp. Undo removes the draft from Suvaak.
- Open **Orders → WhatsApp** and paste group replies, for example \`Aarav Mehta: yes\` when Aarav has one held order or \`Isha Kapoor: 2 lunch\`. Review the selected order updates before applying them. Replies stay on the device. Use day/month/year for ambiguous exported timestamps. Choose a default order date for undated requests.
- Say “Unpaid customers ko payment reminder bhej do.” Choose a customer for a closed month and review the exact amount. Copy the reminder or open their WhatsApp chat if you’ve saved a number. A clean demo includes two sample balances from the last closed month.
- In Orders → Delivery batches, use To deliver or Delivered to filter the selected date. Open a batch and mark a confirmed order delivered on or after its scheduled date.
- In Payments, select the billing month, expand a customer and choose Money received, and enter a whole-rupee amount and a payment date within that month. Confirming reduces the balance. Undo can reverse either change.
