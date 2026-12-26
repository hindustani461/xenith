# FasalMitra panel walkthrough

Allow about five minutes. Open **index.html** in a modern browser, or use the [localhost instructions](../README.md). Choose **Sell my harvest** on your first visit. Use the FasalMitra logo to return to the market. Use one browser for the whole walkthrough. The top-right account menu switches roles. **Continue as…** switches to the other side of the current deal. These controls are for the local demo.

For a short [Mitra demonstration](Mitra.md), ask “टमाटर का भाव कितना है?” in the farmer account. Then open **Shop produce** via the logo and ask “What is the tomato price?” Explain why buyer and seller see different sample rates. Switch back to **Sell my harvest** for the next steps.

| Demo account | What to show |
|---|---|
| Asha Devi | Farmer home, district rates, weather, network and offers |
| Patna Growers Centre | Intake, inspection, payment and pickup orders |
| Ravi Kumar | Household shopping and order tracking |
| Greenleaf Kitchens | Business quotes, negotiation and fulfilment |
| Shanti Storage | Facility registration and booking review |
| Pilot admin | Users, centres, prices, disputes, audit, orders and storage |

Sample accounts open without passwords. Nalanda, Nashik and Kolar Growers Centres, Neelam Singh and Harvest Foods provide extra trading partners.

## 1. Register and offer produce

- From **Asha Devi → Register**, choose Farmer. Use fictional details such as Anita Singh, 0000000000, Bihta, Patna, two acres of vegetables, `anita@example.test` and a unique disposable password of at least eight characters. Registration opens the farmer home. Sign out and sign back in with that email and password. Reload to demonstrate restoration.
- Tap the weather, then **Network** to show a nearby and a distant centre. Open **New offer** from Home. Select Patna Growers Centre, 50 kg tomato, and **Add another crop** for 30 kg potato. Keep the example rates and harvest dates. Request pickup, keep tomorrow's time and enter “Bihta gate” as the meeting point. Choose **Agree & send offer**.
- Send “Can you collect both crates?” in the conversation. Show that the terms are proposed and that pickup has yet to be confirmed.

## 2. Agree, collect, inspect and pay

- **Continue as Patna Growers Centre → Propose changes**. Change tomato to 48 kg at ₹21/kg. Keep potato at ₹16/kg. Send the revision.
- **Continue as Anita Singh → Accept these terms → Accept terms**. Check the estimate of ₹1,488 and open Previous versions. Both parties now agree to version 2.
- Continue as the centre. Choose **Confirm pickup → Mark picked up → Mark delivered → Inspect delivery**. The demo lets you advance these steps immediately.
- Enter 47 kg tomato, accept Grade A and add “Crate tare”. Reject the potato with a reason such as “Broken packaging”. Confirm inspection. Show **50 kg submitted, 48 kg agreed, 47 kg measured**.
- **Payment pending** should show **₹987** from 47 × ₹21. Only then choose **Record demo payment** and confirm. Switch back to Anita. Open the receipt and **Status history**. No money moved.

## 3. Sell from the received stock

- Switch to **Ravi Kumar**. Search for tomato in Patna. Choose the new 47 kg Grade A lot. Open its name to see the source offer. Add 2 kg, open **Basket → Checkout**, choose a pickup slot, then **Place demo order**. The initial total is ₹60.
- Switch to **Patna Growers Centre → Orders → View order**. Mark the order ready, collected, then paid. Return to Ravi's **Orders** to verify its history and the source reference. Only the accepted tomato entered the shop.

## 4. Show the other routes if time permits

- **Direct business trade**. As Greenleaf Kitchens choose **Request bulk quote**, select Asha Devi, enter 75 kg and choose supplier delivery. Switch to Asha to counter or accept. After agreement, Asha plans delivery, marks dispatch and delivery. Greenleaf inspects and records payment. For a centre-supplied deal, select a quantity available from that centre.
- **Storage**. As Anita, open the offer and **Find storage → Shanti Cold Store → Request storage**. Choose tomato and 12 kg. Submit. As Shanti Storage, open **Bookings → Mark reviewed → Accept**. Under **My facilities**, register a warehouse. As Pilot admin open **Storage**, review and decide the listing. Submitted requests stay unconfirmed until accepted.
- **Admin**. Show Inspections, Payments and Audit. From a participant account use **Report an issue** on a deal or order, then **Pilot admin → Disputes → Resolve**.
- **Project figures**. Open About FasalMitra in the footer for the illustrative ₹100 comparison and infrastructure estimates. The targets carry no guarantee. The supplied figures need source verification.

## If the panel asks whether it is live

“The transactions work in this browser. Open-Meteo supplies forecasts when available. The partner list, distances, prices, transport, inspections and payments are examples. We have prepared Supabase sign-in, database rules and a server function. Shared accounts require configuration and testing. This copy has no public host, real transfers, SMS or dispatch service.”

Use **Reset Demo Data** in the footer and confirm only when finished. It deletes local demo registrations and transactions for this address.
