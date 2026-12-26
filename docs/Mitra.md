# Ask Mitra

On the market home page, tap **Ask Mitra**. Inside the farmer and consumer dashboards use the sparkle button in the header. It says **Mitra** on smaller screens.

## Try both sides

1. Choose **Sell my harvest** and select Patna. Ask “टमाटर का भाव कितना है?” The answer uses the district’s sample buying rates, ₹20/kg for A and ₹16/kg for B in the initial demo. Try “paise kab milenge” to see how to check a receipt. A payment in the demo moves no money.
2. Return to the market via the logo and choose **Shop produce**. Ask “What is the price of tomatoes?” In the initial Patna demo the household rates are ₹30/kg and ₹24/kg. Ask “எனது ஆர்டர் எங்கே?” for order instructions in Tamil. The **My orders** shortcut opens the order list.
3. Save a vegetable with the heart or add it to the basket. Adjust kg on the card and choose a centre pickup time in checkout. Mitra cannot place an order, change an offer or make a payment.

## Choose how to get help

**Quick help** starts immediately. The browser compares a typed question with examples using weighted words and character fragments. It can suggest screens and show current sample rates from the app. It uses prepared answers for common questions. Choose a reply language to override the automatic script and word checks, especially for shared scripts or mixed-language questions.

The eight core topics cover selling, prices, farmer receipts, storage, shopping, tracking, cancellations and discounts. They are available in English, Hindi, Bengali, Marathi, Tamil, Telugu, Gujarati, Punjabi, Kannada, Malayalam, Urdu, Odia, Assamese and Spanish, plus Hinglish. Extra topics such as weather and registration are available in English and Hindi. The main app itself has English and Hindi navigation.

**Device AI** handles free-form questions on a compatible device. Select it and tap **Load device AI** over Wi-Fi. The first download uses roughly 570 MB with a compatible WebGPU adapter or 512 MB with WebAssembly, plus runtime and tokenizer files. Browser storage limits can cause repeat downloads. Leave the page open while it loads. Older or low-memory phones may run slowly or fail to load it. Quick help stays available.

Device AI uses [Transformers.js](https://github.com/huggingface/transformers.js) from jsDelivr and [Qwen3-0.6B ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX) on compatible GPUs or [Qwen2.5-0.5B Instruct](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) on the CPU from Hugging Face. Inference runs in a dedicated browser worker. Common questions in supported languages can use a prepared answer immediately even in Device AI mode. The text below each answer identifies the source. With **Auto language**, type in another language or request it explicitly. In either AI mode, the language selector also lists additional languages supported by your browser’s language-name database. Quick answers and the interface keep their original language coverage. Model quality and language coverage vary. Check important details on the relevant screen. Suggested topics and recognised crop prices always use the app’s own data and text.

**Online AI** appears only when the server signals readiness. Users must select it before chat text goes to the provider. It uses the current question and up to two preceding exchanges, the audience (such as farmer) and the requested language. The app sends no account record, basket or order database. The server asks OpenAI not to store the response using `store: false`. This setting does not override the provider’s abuse monitoring policies.

Messages stay in page memory. Switching modes, accounts, districts or dashboard roles clears the conversation. Use the reset arrow to clear it manually. Use fictional data only. Never enter passwords, banking details or OTPs. Microphone and read-aloud availability depends on the browser and installed languages. Dictation can use your browser vendor’s speech service. Review the text before pressing send.

## Enable hosted replies on Vercel

1. Use the repository root for the Vercel project. Keep `api/mitra.mjs` and `src/mitra-knowledge.mjs` available to Vercel’s Node runtime. A static upload of `index.html` alone supports Quick help and Device AI.
2. Set `OPENAI_API_KEY` as a secret **server-side** environment variable and `MITRA_ENABLED=true` for the intended environment. Optionally set `MITRA_MODEL` to a Responses API model available to that project. The default is `gpt-4.1-mini`. Never put the key in the HTML, browser config, Git or chat.
3. Before enabling public access, configure a spending cap or appropriate usage controls with the provider, authentication or access controls as appropriate, and a deployment-wide rate limit for `POST /api/mitra`. The built-in limit of 10 requests per IP per minute is per warm instance. It is insufficient by itself for public cost control. Requests incur provider charges.
4. Redeploy. Verify that `GET /api/mitra` returns `{"mitra":true}` and send a sample non-sensitive question in Online AI. Readiness checks configuration only. Look for the **Online AI** label below the answer to confirm a provider response. Set `MITRA_ENABLED=false` and redeploy to turn it off.

Run `node --test tests/mitra-api.mjs` to exercise the endpoint with a simulated provider. Run `python3 tests/mitra.py` with Playwright installed for isolated browser checks. Neither test needs a key or downloads model weights.
