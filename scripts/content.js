function injectStyles() {
  const STYLE_ID = "cf-rival-injected-styles";
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    table.problems tr.cf-rival-highlight td:nth-child(3) {
      background-color: #2c3dbc !important;
    }
  `;
  document.head.appendChild(style);
}

class CodeforcesAPI {
  async fetchUserStatus(handle) {
    try {
      const response = await fetch(
        `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`,
      );
      const data = await response.json();
      if (data.status === "OK") return data.result;
      throw new Error(data.comment || "API Error");
    } catch (error) {
      console.error("[CF Rival] Fetch error:", error);
      return null;
    }
  }

  getSolvedSet(submissions, minRating, maxRating) {
    const solved = new Set();
    for (const sub of submissions) {
      if (
        sub.verdict === "OK" &&
        sub.problem &&
        sub.problem.rating >= minRating &&
        sub.problem.rating <= maxRating
      ) {
        solved.add(`${sub.problem.contestId}${sub.problem.index}`);
      }
    }
    return solved;
  }
}

class UIModifier {
  isUserLoggedIn() {
    const loginLink = document.querySelector('a[href*="/enter"]');
    return loginLink === null;
  }

  highlightProblems(targetSolvedSet) {
    injectStyles();

    const rows = document.querySelectorAll("table.problems tr");
    let count = 0;

    rows.forEach((row) => {
      if (row.querySelector("th")) return;

      if (
        row.classList.contains("accepted-problem") ||
        row.querySelector(".accepted-problem")
      ) {
        row.classList.remove("cf-rival-highlight");
        return;
      }

      const idCell = row.querySelector("td.id a");
      if (!idCell) return;

      let problemId = idCell.innerText.trim();

      if (/^[A-Z]\d*$/.test(problemId)) {
        const match = idCell.href.match(/\/contest\/(\d+)\/problem\//);
        if (match) problemId = `${match[1]}${problemId}`;
      }

      if (targetSolvedSet.has(problemId)) {
        row.classList.add("cf-rival-highlight");
        count++;
      } else {
        row.classList.remove("cf-rival-highlight");
      }
    });

    return count;
  }

  clearHighlights() {
    document.querySelectorAll("tr.cf-rival-highlight").forEach((row) => {
      row.classList.remove("cf-rival-highlight");
    });
  }
}

const SESSION_KEY = "cf_rival_session";
const TTL_MS = 1 * 60 * 60 * 1000;

function saveSession(data) {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ ...data, savedAt: Date.now() }),
  );
}

function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw);
    if (Date.now() - payload.savedAt > TTL_MS) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return payload;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

class ExtensionController {
  constructor() {
    this.api = new CodeforcesAPI();
    this.ui = new UIModifier();
    this.restoreFromSession();
    this.listenForMessages();
  }

  async restoreFromSession() {
    const session = loadSession();
    if (!session) return;
    const targetSolvedSet = new Set(session.solvedIds);
    this.ui.highlightProblems(targetSolvedSet);
  }

  listenForMessages() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "CHECK_LOGIN") {
        sendResponse({ isLoggedIn: this.ui.isUserLoggedIn() });
        return true;
      }

      if (request.action === "HIGHLIGHT_PROBLEMS") {
        this.processHighlighting(request.payload)
          .then((count) => sendResponse({ success: true, count }))
          .catch((err) => sendResponse({ success: false, error: err.message }));
        return true;
      }

      if (request.action === "CLEAR_HIGHLIGHTS") {
        this.ui.clearHighlights();
        clearSession();
        sendResponse({ success: true });
        return true;
      }

      if (request.action === "GET_SESSION") {
        const session = loadSession();
        sendResponse({ session });
        return true;
      }
    });
  }

  async processHighlighting({ handle, minRating, maxRating }) {
    if (!this.ui.isUserLoggedIn()) {
      throw new Error("You must be logged in to Codeforces.");
    }

    const submissions = await this.api.fetchUserStatus(handle);
    if (!submissions) {
      throw new Error("Failed to fetch submissions for that handle.");
    }

    const targetSolvedSet = this.api.getSolvedSet(
      submissions,
      minRating,
      maxRating,
    );

    saveSession({
      handle,
      minRating,
      maxRating,
      solvedIds: [...targetSolvedSet],
    });

    const count = this.ui.highlightProblems(targetSolvedSet);
    return count;
  }
}

const app = new ExtensionController();
