
🚀 CF Rival Highlighter
<hr>

CF Rival Highlighter is a lightweight browser extension designed
for competitive programmers on Codeforces.

It helps you track your progress against a rival/friend by
highlighting the problems they have solved but you haven't solved,
specifically within the difficulty range you care about.

<hr>

✨ FEATURES
<hr>

• Targeted Comparison
  → Enter any Codeforces handle to compare solved problems.

• Rating Filters
  → Focus only on specific difficulty ranges (e.g., 800–3500).

• Seamless Integration
  → Highlights appear directly on the Codeforces `problemset` page.

• Lightweight & Fast
  → Built using Manifest V3 for better performance and privacy.

<hr>
📸 SCREENSHOTS
<hr>

• Extension Popup


  <img src="./images/popup.png" width="100">

• Problemset Page

  <img src="./images/problemset.png" width="200">

<hr>


🛠️ INSTALLATION
<hr>

For Developers (Manual Install)

Step-by-step:

1. Clone the repository:
   <hr>
   git clone https://github.com/your-username/cf-rival-highlighter.git
   <hr>

2. Open Browser Extensions Page:

   Browser   | URL
   ----------|--------------------------
   Edge      | edge://extensions
   Chrome    | chrome://extensions

3. Enable "Developer mode"
   → Usually found as a toggle (top right or sidebar)

4. Click "Load unpacked"

5. Select the cloned/downloaded folder

<hr>

🚀 HOW TO USE
<hr>

1. Go to Codeforces.com

2. Click the CF Rival Highlighter icon in your toolbar

3. Enter your rival's handle

4. Set:
   → Minimum rating
   → Maximum rating

5. Click "Highlight"

6. Watch the problemset update in real-time 🎯

<hr>
🎨 OPTIONAL CUSTOMIZATION
<hr>

If you want to highlight the entire row instead of a single column,
modify the following:

Current:
<hr>

style.textContent = `
    table.problems tr.cf-rival-highlight td:nth-child(3) {
      background-color: #2c3dbc !important;
    }
`;
<hr>

Change to:
<hr>

style.textContent = `
    table.problems tr.cf-rival-highlight td:nth-child(2),
    table.problems tr.cf-rival-highlight td:nth-child(3) {
      background-color: #2c3dbc !important;
    }
`;
<hr>
<hr>


📂 PROJECT STRUCTURE
<hr>

Folder/File     | Description
----------------|-----------------------------------------------
popup/          | UI for extension settings
scripts/        | Logic for API calls & DOM manipulation
icons/          | Extension icons (various resolutions)
manifest.json   | Extension configuration file

<hr>
🛡️ PRIVACY
<hr>

• No user data is collected
• Uses only official Codeforces API
• Fetches publicly available submission data only

<hr>
