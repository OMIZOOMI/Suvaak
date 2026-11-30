<div align="center">
  <img src="assets/brand/suvaak-icon.svg" width="84" height="84" alt="">
  <h1>Suvaak · सुवाक्</h1>
  <p><strong>Run your tiffin kitchen by voice.</strong></p>
  <p>Manage meals, customers, and payments in English, Hinglish, or Hindi.</p>
  <p>
    <a href="https://suvaak.onrender.com/"><strong>Open the live app</strong></a>
    &nbsp; · &nbsp;
    <a href="#try-the-sample-kitchen">Try the sample kitchen</a>
    &nbsp; · &nbsp;
    <a href="#run-locally">Run locally</a>
  </p>
  <sub>Built for Scaler × Wispr Flow Build for Bharat · Livelihoods and small business</sub>
</div>

---

## Run locally

Use **Node.js 22.9 or later**. The default demo requires no secrets or `.env` file.

```sh
npm install
npm run dev
```

Open [localhost:4173](http://localhost:4173/) and say **“Add customer Gita.”**

## One request changes tomorrow’s kitchen

A home-kitchen owner is busy cooking when Sharma ji asks for two fewer lunch tiffins from tomorrow. She needs to know which Sharma, change the cooking and delivery counts, and update the bill estimate. In Suvaak, she says the request, checks the proposed change, and confirms it.

<p align="center">
  <img src="assets/readme/home.jpg" alt="Suvaak Home showing sample kitchen meal counts, orders that need attention, and the Speak to Suvaak button" width="300">
  &nbsp;
  <img src="assets/readme/review.jpg" alt="Suvaak review showing Rajesh Sharma from Sector 14, his daily tiffins changing from four to two, and the estimated bill change before confirmation" width="300">
</p>

## Try the sample kitchen

Open the [live app](https://suvaak.onrender.com/) and choose **Try sample kitchen**. A fresh workspace starts at zero, so you can also say **“Add customer Om”** and build up your own kitchen. If the browser mic is unavailable, enter the same commands under **Type instead**.

1. Tap **Speak to Suvaak** and say **“Sharma ji ke kal se do lunch tiffin kam karo.”**
2. When Suvaak asks which Sharma, say **“Sector 14 wale”** or tap **Rajesh Sharma · Sector 14**.
3. Look for **4 → 2**, the effective dates, and the estimated bill change. Tap **Confirm change** or say **“Confirm”** while the review is open.
4. Tap **Undo** or say **“Last change undo kar do”** to restore the previous kitchen plan.

| Try next | What Suvaak does |
| --- | --- |
| **“Aaj kitna banana hai?”** | Reads today’s total and the lunch and dinner breakdown. |
| **“Koi naya order hai kya?”** | Shows how many orders need review and how many are waiting for a reply. |
| **“Om ke liye ek tiffin add karo”** | Keeps Om and the quantity, then asks for date and meal. Add Om first if you want to use a saved customer. Confirmation holds the meal while you wait for a reply. |
| **“Kal 20 extra lunch kar sakte hain?”** | Checks lunch capacity and shows the available delivery slots. |
| **“Sharma ji ne 1500 de diye”** | Keeps ₹1,500 while you choose which Sharma. Review the proposed balance change before recording the payment. |
| **“Sabko msg bhej do ki kal lunch 30 minute late hoga”** | Prepares an editable WhatsApp update. Tap **Open WhatsApp**, choose the group, and send from WhatsApp. |

The four tabs keep meal counts, orders, customer details, and monthly payments separate. From **Orders → WhatsApp**, paste a group reply such as `Isha Kapoor: 2 lunch` and review the proposed order before applying it. Ask for **“Unpaid customers ko payment reminder bhej do”** to prepare reminders for a closed billing month.

## How it works

```mermaid
flowchart LR
    A["Speak or type"] --> B["Normalize transcript"]
    B --> C["Determine intent and fill active fields"]
    C --> D{"Read or change?"}
    D -->|Read| E["Show the answer"]
    D -->|Change| F["Review the proposed change"]
    F -->|Confirm| G["Save in this browser"]
    G -->|Undo| H["Restore the previous state"]
```

- **Browser voice.** Speech recognition and spoken replies use browser and device services. Voice availability depends on the browser and its permissions, and speech recognition may need an internet connection. **Heard** lets you edit the transcript before submitting it.
- **Local workspace.** The live app interprets commands in the browser. Customer records, payments, and Undo history stay in that browser. Today and Tomorrow use India Standard Time. Pasted WhatsApp replies stay on-device.
- **Kitchen preferences.** Open **Profile & Settings** to change language, switch Light or Dark, choose and test a readback voice, or replay setup and the spotlight guide. **Start fresh** and **Load sample kitchen** ask before replacing your workspace.

## Project and checks

```sh
npm test
npm run build
```

| Path | Purpose |
| --- | --- |
| [`public/parse.mjs`](public/parse.mjs) | Transcript normalization, intent matching, and guided replies |
| [`public/model.mjs`](public/model.mjs) | Orders, capacity, billing, browser storage, and Undo |
| [`public/app.mjs`](public/app.mjs) | Workspace, onboarding, and voice controls |
| [`public/whatsapp.mjs`](public/whatsapp.mjs) | Announcement drafts, reply import, and reminders |
| [`src/`](src/) · [`test/`](test/) | Build and optional server code, plus automated tests |

## Deploy to Render

Connect this repository and the `main` branch to a **Render Static Site**.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `app` |

The build refreshes `app/index.html` for static hosting and `dist/server/index.js` for server deployments. Use the hosted HTTPS URL when testing the mic on a phone.

<details>
<summary>Optional server interpreter</summary>

The server can use Coarena for unresolved commands if you copy [`.env.example`](.env.example) to `.env` and set `COARENA_API_KEY`. `COARENA_MODEL` is optional. The key stays on the server. The standalone Render build uses Suvaak’s local interpreter.

</details>
