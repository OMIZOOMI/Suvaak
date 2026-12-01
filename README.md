<div align="center">
  <img src="assets/brand/suvaak-icon.svg" width="68" height="68" alt="">
  <h1>Suvaak · सुवाक्</h1>
  <p><strong>Run your tiffin kitchen by voice.</strong></p>
  <p>Take orders, plan meals, and track payments in Hindi, Hinglish, or English.</p>
  <p>
    <a href="https://suvaak.onrender.com/"><strong>Try Suvaak</strong></a>
    &nbsp; · &nbsp;
    <a href="https://youtu.be/1iGTwtwqHT8"><strong>Watch the demo</strong></a>
    &nbsp; · &nbsp;
    <a href="#run-locally">Run locally</a>
  </p>
</div>

<p align="center">
  <a href="https://youtu.be/1iGTwtwqHT8"><img src="assets/readme/demo-preview.png" width="800" alt="Watch the Suvaak demo. A spoken request changes Rajesh Sharma’s daily lunch count from 4 to 2 and previews the impact on cooking, deliveries, and his bill before confirmation."></a>
</p>

<p align="center">
  <a href="assets/readme/home.jpg"><img src="assets/readme/home.jpg" width="260" alt="Suvaak mobile Home showing lunch and dinner totals, orders that need attention, and the Speak to Suvaak button."></a>
  <br>
  <sub>Mobile Home with the sample kitchen</sub>
</p>

## Try one order change

Choose **Try sample kitchen** in the live app, tap the mic, and say this.

> Sharma ji ke kal se do lunch tiffin kam karo.

Pick **Rajesh Sharma · Sector 14** and review **4 → 2**, the effective dates, and the estimated bill change. Tap **Confirm change** to update the kitchen plan. **Undo** restores the previous plan.

You can also check **“Aaj kitna banana hai?”**, record a payment, or draft a WhatsApp update to review and send in WhatsApp.

## Run locally

Use **Node.js 22.9+**. The default workspace needs **zero API keys** and starts with an empty kitchen.

```sh
npm install
npm run dev
```

Open [localhost:4173](http://localhost:4173/) and say **“Add customer Gita.”** Kitchen records stay in this browser. Speech recognition depends on your browser and may need internet. Use **Type instead** if the mic is unavailable.

<details>
<summary>Tests, deployment, and optional server setup</summary>

Run `npm test` and `npm run build`. For a **Render Static Site**, use build command `npm run build` and publish directory `app`. The standalone build interprets commands in the browser.

For optional Coarena interpretation in server mode, copy [`.env.example`](.env.example) to `.env` and set `COARENA_API_KEY`. `COARENA_MODEL` is optional.

</details>

<sub>Built for Scaler × Wispr Flow Build for Bharat · Livelihoods and small business</sub>

## How Suvaak works

```mermaid
flowchart TD
    A["Speak or type a kitchen request"] --> B["Interpret the request"]
    B --> C{"Does Suvaak need more details?"}
    C -->|Yes| D["Choose a customer or clarify the request"]
    D --> B
    C -->|No| E{"Does the request change kitchen records?"}
    E -->|No| F["Show the answer, such as today's meal count"]
    E -->|Yes| G["Preview the change and its impact"]
    G --> H{"Vendor confirms?"}
    H -->|Yes| I["Save the change in this browser"]
    I --> J["Refresh affected cooking, deliveries, and bills"]
    H -->|Cancel| K["Discard the proposed change"]
```
