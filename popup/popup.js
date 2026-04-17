document.addEventListener("DOMContentLoaded", () => {
  const highlightBtn = document.getElementById("highlight-btn");
  const clearBtn = document.getElementById("clear-btn");
  const loginWarning = document.getElementById("login-warning");
  const appControls = document.getElementById("app-controls");
  const statusMsg = document.getElementById("status-msg");
  const sessionBanner = document.getElementById("session-banner");

  const handleInput = document.getElementById("target-handle");
  const minInput = document.getElementById("min-rating");
  const maxInput = document.getElementById("max-rating");

  const MIN = 800;
  const MAX = 3500;
  const STEP = 100;

  function snapRating(raw) {
    const n = parseInt(raw, 10);
    if (isNaN(n)) return MIN;
    const snapped = Math.round(n / STEP) * STEP;
    return Math.min(MAX, Math.max(MIN, snapped));
  }

  function applySnap(input) {
    input.value = snapRating(input.value);
  }

  minInput.addEventListener("blur", () => applySnap(minInput));
  maxInput.addEventListener("blur", () => applySnap(maxInput));

  [minInput, maxInput].forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      const allowed = [
        "Backspace",
        "Delete",
        "ArrowLeft",
        "ArrowRight",
        "Tab",
        "Enter",
      ];
      if (!allowed.includes(e.key) && !/^\d$/.test(e.key)) e.preventDefault();
      if (e.key === "Enter") applySnap(inp);
    });
  });

  document.querySelectorAll(".step-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const dir = parseInt(btn.dataset.dir, 10);
      const input = document.getElementById(targetId);
      const current = snapRating(input.value);
      input.value = Math.min(MAX, Math.max(MIN, current + dir * STEP));
    });
  });

  function setStatus(msg, isError = false) {
    statusMsg.innerText = msg;
    statusMsg.style.color = isError ? "#f87171" : "#64748b";
  }

  function sendToTab(message, callback) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      chrome.tabs.sendMessage(tabs[0].id, message, callback);
    });
  }

  function showSessionBanner(session) {
    sessionBanner.classList.remove("hidden");
    sessionBanner.innerText = `Active: ${session.handle} | ${session.minRating}–${session.maxRating}`;
    clearBtn.classList.remove("hidden");
  }

  function hideSessionBanner() {
    sessionBanner.classList.add("hidden");
    clearBtn.classList.add("hidden");
  }

  function saveLastInput(handle, minRating, maxRating) {
    chrome.storage.local.set({
      cf_rival_last: { handle, minRating, maxRating },
    });
  }

  function loadLastInput(cb) {
    chrome.storage.local.get("cf_rival_last", (result) => {
      cb(result.cf_rival_last || null);
    });
  }

  sendToTab({ action: "CHECK_LOGIN" }, (response) => {
    if (chrome.runtime.lastError || !response) return;

    if (!response.isLoggedIn) {
      loginWarning.classList.remove("hidden");
      appControls.classList.add("hidden");
      return;
    }

    sendToTab({ action: "GET_SESSION" }, (res) => {
      if (res && res.session) {
        const s = res.session;
        handleInput.value = s.handle;
        minInput.value = s.minRating;
        maxInput.value = s.maxRating;
        showSessionBanner(s);
        setStatus(`Highlighting ${s.handle}'s unsolved problems.`);
      } else {
        loadLastInput((last) => {
          if (last) {
            handleInput.value = last.handle;
            minInput.value = last.minRating;
            maxInput.value = last.maxRating;
          }
        });
      }
    });
  });

  highlightBtn.addEventListener("click", () => {
    applySnap(minInput);
    applySnap(maxInput);

    const handle = handleInput.value.trim();
    const minRating = parseInt(minInput.value, 10);
    const maxRating = parseInt(maxInput.value, 10);

    if (!handle) {
      setStatus("Please enter a handle.", true);
      return;
    }
    if (minRating > maxRating) {
      setStatus("Min must be ≤ Max.", true);
      return;
    }

    saveLastInput(handle, minRating, maxRating);
    setStatus("Fetching submissions…");
    highlightBtn.disabled = true;

    sendToTab(
      {
        action: "HIGHLIGHT_PROBLEMS",
        payload: { handle, minRating, maxRating },
      },
      (response) => {
        highlightBtn.disabled = false;
        if (chrome.runtime.lastError) {
          setStatus("Open a CF problemset page first.", true);
          return;
        }
        if (response && response.success) {
          setStatus(`Highlighted ${response.count} problem(s).`);
          showSessionBanner({ handle, minRating, maxRating });

          setTimeout(() => {
            window.close();
          }, 5000);
        } else {
          setStatus(response?.error || "Something went wrong.", true);
        }
      },
    );
  });

  clearBtn.addEventListener("click", () => {
    sendToTab({ action: "CLEAR_HIGHLIGHTS" }, () => {
      hideSessionBanner();
      setStatus("Highlights cleared.");

      setTimeout(() => {
        window.close();
      }, 3000);
    });
  });
});
