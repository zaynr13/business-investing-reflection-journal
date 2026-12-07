(function () {
  "use strict";

  var STORAGE_KEY = "capital-notes-journal-v2";
  var LEGACY_STORAGE_KEY = "capital-notes-journal-v1";
  var DEFAULT_DRAFTS = [
    {
      id: "starter-index-funds-2026-11-01",
      topic: "Index Funds & Diversification",
      date: "2026-11-01",
      source: "",
      learning: "An index fund can spread an investment across many companies instead of depending on one stock.",
      reflection: "Draft: Before this topic, I mostly associated investing with choosing individual companies. Learning how index funds use diversification changed the way I think about risk: a strong long-term plan can depend more on broad exposure, low costs, and patience than on predicting one winner. Add one sentence about the real source or example that made this clear to you.",
      next: "Personalize this draft with the source you used and one detail you genuinely found interesting.",
      evidenceTitle: "",
      evidenceUrl: "",
      outcomes: [],
      draft: true,
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-01T12:00:00.000Z"
    },
    {
      id: "starter-compound-growth-2026-11-04",
      topic: "Compound Interest & Consistency",
      date: "2026-11-04",
      source: "",
      learning: "Compound growth happens when returns begin earning additional returns, making time and consistency important.",
      reflection: "Draft: This idea made me realize that investing is not only about finding the highest possible return. Starting earlier, contributing consistently, and allowing gains to build can matter more than making one perfect decision. The biggest lesson for me was that small choices can become significant over a long period. Replace or expand this with the calculation, example, or source you actually reviewed.",
      next: "Add a real compound-growth example and explain what surprised you about the result.",
      evidenceTitle: "",
      evidenceUrl: "",
      outcomes: [],
      draft: true,
      createdAt: "2026-11-04T12:00:00.000Z",
      updatedAt: "2026-11-04T12:00:00.000Z"
    },
    {
      id: "starter-risk-return-2026-11-07",
      topic: "Risk, Return & Business Decisions",
      date: "2026-11-07",
      source: "",
      learning: "Higher potential returns usually involve more uncertainty, so a decision should be judged by both its upside and its risks.",
      reflection: "Draft: Thinking about risk and return helped me see that a good opportunity is not automatically a good decision. Investors and business owners have to consider what could go wrong, how likely it is, and whether the possible reward justifies that uncertainty. This shifted my focus from asking only how much something could gain to asking what I could lose and why. Add a real company, investment, or class example you examined.",
      next: "Connect this draft to one real decision and identify the most important risk involved.",
      evidenceTitle: "",
      evidenceUrl: "",
      outcomes: [],
      draft: true,
      createdAt: "2026-11-07T12:00:00.000Z",
      updatedAt: "2026-11-07T12:00:00.000Z"
    }
  ];
  var state = loadState();
  var activePrompt = "";
  var toastTimer = null;

  var dialog = document.getElementById("entry-dialog");
  var form = document.getElementById("entry-form");
  var entryList = document.getElementById("entry-list");
  var emptyState = document.getElementById("empty-state");
  var noResults = document.getElementById("no-results");
  var searchInput = document.getElementById("search-input");
  var topicFilter = document.getElementById("topic-filter");
  var importFile = document.getElementById("import-file");

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          var legacyParsed = JSON.parse(legacyRaw);
          if (legacyParsed && Array.isArray(legacyParsed.entries) && legacyParsed.entries.length) {
            return { entries: legacyParsed.entries.filter(isValidEntry) };
          }
        }
        return { entries: cloneDefaultDrafts() };
      }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.entries)) return { entries: cloneDefaultDrafts() };
      return { entries: parsed.entries.filter(isValidEntry) };
    } catch (error) {
      return { entries: cloneDefaultDrafts() };
    }
  }

  function cloneDefaultDrafts() {
    return DEFAULT_DRAFTS.map(function (entry) {
      return Object.assign({}, entry, { outcomes: (entry.outcomes || []).slice() });
    });
  }

  function isValidEntry(entry) {
    return entry && typeof entry.id === "string" && typeof entry.topic === "string";
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    render();
  }

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "entry-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Date not added";
    var date = new Date(dateValue + "T12:00:00");
    if (Number.isNaN(date.getTime())) return "Date not added";
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric"
    }).format(date);
  }

  function render() {
    renderStats();
    renderFilters();
    renderEntries();
  }

  function renderStats() {
    var topics = new Set();
    var outcomes = new Set();
    var evidence = 0;

    state.entries.forEach(function (entry) {
      if (text(entry.topic)) topics.add(entry.topic.toLowerCase());
      (entry.outcomes || []).forEach(function (outcome) {
        outcomes.add(outcome);
      });
      if (text(entry.evidenceTitle) || text(entry.evidenceUrl)) evidence += 1;
    });

    document.getElementById("entry-count").textContent = String(state.entries.length);
    document.getElementById("topic-count").textContent = String(topics.size);
    document.getElementById("evidence-count").textContent = String(evidence);
    document.getElementById("outcome-count").textContent = String(outcomes.size);
  }

  function renderFilters() {
    var current = topicFilter.value || "all";
    var topics = Array.from(
      new Set(
        state.entries
          .map(function (entry) { return text(entry.topic); })
          .filter(Boolean)
      )
    ).sort(function (a, b) { return a.localeCompare(b); });

    topicFilter.innerHTML = '<option value="all">All topics</option>' +
      topics.map(function (topic) {
        return '<option value="' + escapeHtml(topic) + '">' + escapeHtml(topic) + "</option>";
      }).join("");

    topicFilter.value = topics.indexOf(current) >= 0 ? current : "all";
  }

  function filteredEntries() {
    var query = text(searchInput.value).toLowerCase();
    var filter = topicFilter.value;

    return state.entries
      .filter(function (entry) {
        var matchesTopic = filter === "all" || entry.topic === filter;
        var haystack = [
          entry.topic,
          entry.source,
          entry.learning,
          entry.reflection,
          entry.next,
          entry.evidenceTitle
        ].join(" ").toLowerCase();
        return matchesTopic && (!query || haystack.indexOf(query) >= 0);
      })
      .sort(function (a, b) {
        if (a.date && b.date && a.date !== b.date) return b.date.localeCompare(a.date);
        if (a.date && !b.date) return -1;
        if (!a.date && b.date) return 1;
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
      });
  }

  function renderEntries() {
    var entries = filteredEntries();
    var hasEntries = state.entries.length > 0;

    emptyState.hidden = hasEntries;
    noResults.hidden = !hasEntries || entries.length > 0;
    entryList.hidden = !hasEntries || entries.length === 0;
    entryList.innerHTML = entries.map(entryCardHtml).join("");
  }

  function entryCardHtml(entry) {
    var outcomes = (entry.outcomes || []).map(function (outcome) {
      return "<span>" + escapeHtml(outcome) + "</span>";
    }).join("");

    var source = text(entry.source)
      ? '<div class="entry-source">Source/material: ' + escapeHtml(entry.source) + "</div>"
      : '<div class="entry-source">No source note added</div>';

    var nextBlock = text(entry.next)
      ? '<div class="detail-block"><strong>Next question or action</strong><p>' + escapeHtml(entry.next) + "</p></div>"
      : "";

    var evidenceBlock = text(entry.evidenceTitle) || text(entry.evidenceUrl)
      ? '<div class="detail-block"><strong>Evidence note</strong><p>' +
          (text(entry.evidenceTitle) ? escapeHtml(entry.evidenceTitle) : "Untitled evidence") +
          (text(entry.evidenceUrl) ? ' · <a href="' + escapeHtml(entry.evidenceUrl) + '" target="_blank" rel="noopener noreferrer">Open link</a>' : "") +
        "</p></div>"
      : "";

    var outcomeBlock = outcomes
      ? '<div class="detail-block"><strong>CAS outcomes reflected on</strong><div class="outcome-row">' + outcomes + "</div></div>"
      : "";

    return (
      '<article class="entry-card" data-entry-id="' + escapeHtml(entry.id) + '">' +
        '<div class="entry-meta">' +
          '<span class="entry-date">' + escapeHtml(formatDate(entry.date)) + "</span>" +
          '<span class="entry-topic">' + escapeHtml(entry.topic) + "</span>" +
          (entry.draft ? '<span class="draft-badge">Draft to personalize</span>' : "") +
        "</div>" +
        '<div class="entry-content">' +
          "<h3>" + escapeHtml(entry.learning) + "</h3>" +
          "<p>" + escapeHtml(entry.reflection) + "</p>" +
          source +
          '<details class="entry-details">' +
            "<summary>View full reflection details</summary>" +
            '<div class="entry-details-inner">' +
              '<div class="detail-block"><strong>What I learned</strong><p>' + escapeHtml(entry.learning) + "</p></div>" +
              '<div class="detail-block"><strong>My reflection</strong><p>' + escapeHtml(entry.reflection) + "</p></div>" +
              nextBlock + outcomeBlock + evidenceBlock +
            "</div>" +
          "</details>" +
        "</div>" +
        '<div class="entry-actions">' +
          '<button class="icon-button" type="button" data-edit="' + escapeHtml(entry.id) + '" aria-label="Edit entry">' +
            '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 14.5-.5 3 3-.5L15 8.5 12.5 6 4 14.5Z"/><path d="m11.5 7 2.5 2.5"/></svg>' +
          "</button>" +
          '<button class="icon-button delete" type="button" data-delete="' + escapeHtml(entry.id) + '" aria-label="Delete entry">' +
            '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11M9 9v5M11 9v5"/></svg>' +
          "</button>" +
        "</div>" +
      "</article>"
    );
  }

  function resetForm() {
    form.reset();
    document.getElementById("entry-id").value = "";
    document.getElementById("entry-draft").checked = false;
    document.getElementById("dialog-title").textContent = "New journal entry";
    activePrompt = "";
    updateActivePrompt();
  }

  function openNewEntry(options) {
    resetForm();
    options = options || {};
    if (options.topic) document.getElementById("entry-topic").value = options.topic;
    if (options.prompt) {
      activePrompt = options.prompt;
      updateActivePrompt();
      document.getElementById("entry-reflection").placeholder = options.prompt;
    } else {
      document.getElementById("entry-reflection").placeholder =
        "What surprised you, challenged you, or changed your understanding?";
    }
    dialog.showModal();
    window.setTimeout(function () {
      document.getElementById("entry-topic").focus();
    }, 50);
  }

  function updateActivePrompt() {
    var promptNote = document.getElementById("active-prompt");
    promptNote.hidden = !activePrompt;
    promptNote.textContent = activePrompt ? "Prompt: " + activePrompt : "";
  }

  function openEditEntry(id) {
    var entry = state.entries.find(function (item) { return item.id === id; });
    if (!entry) return;

    resetForm();
    document.getElementById("dialog-title").textContent = "Edit journal entry";
    document.getElementById("entry-id").value = entry.id;
    document.getElementById("entry-topic").value = entry.topic || "";
    document.getElementById("entry-date").value = entry.date || "";
    document.getElementById("entry-source").value = entry.source || "";
    document.getElementById("entry-learning").value = entry.learning || "";
    document.getElementById("entry-reflection").value = entry.reflection || "";
    document.getElementById("entry-next").value = entry.next || "";
    document.getElementById("entry-evidence-title").value = entry.evidenceTitle || "";
    document.getElementById("entry-evidence-url").value = entry.evidenceUrl || "";
    document.getElementById("entry-draft").checked = Boolean(entry.draft);

    form.querySelectorAll('input[name="outcomes"]').forEach(function (checkbox) {
      checkbox.checked = (entry.outcomes || []).indexOf(checkbox.value) >= 0;
    });

    dialog.showModal();
  }

  function closeDialog() {
    dialog.close();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var id = document.getElementById("entry-id").value;
    var now = new Date().toISOString();
    var previous = state.entries.find(function (entry) { return entry.id === id; });
    var entry = {
      id: id || makeId(),
      topic: text(document.getElementById("entry-topic").value),
      date: document.getElementById("entry-date").value || "",
      source: text(document.getElementById("entry-source").value),
      learning: text(document.getElementById("entry-learning").value),
      reflection: text(document.getElementById("entry-reflection").value),
      next: text(document.getElementById("entry-next").value),
      evidenceTitle: text(document.getElementById("entry-evidence-title").value),
      evidenceUrl: text(document.getElementById("entry-evidence-url").value),
      draft: document.getElementById("entry-draft").checked,
      outcomes: Array.from(form.querySelectorAll('input[name="outcomes"]:checked')).map(function (input) {
        return input.value;
      }),
      createdAt: previous ? previous.createdAt : now,
      updatedAt: now
    };

    if (previous) {
      state.entries = state.entries.map(function (item) {
        return item.id === entry.id ? entry : item;
      });
    } else {
      state.entries.push(entry);
    }

    saveState();
    closeDialog();
    showToast(previous ? "Entry updated." : "Reflection saved in this browser.");
    document.getElementById("journal").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteEntry(id) {
    var entry = state.entries.find(function (item) { return item.id === id; });
    if (!entry) return;
    var confirmed = window.confirm(
      'Delete the "' + entry.topic + '" entry? This cannot be undone unless you have an exported backup.'
    );
    if (!confirmed) return;
    state.entries = state.entries.filter(function (item) { return item.id !== id; });
    saveState();
    showToast("Entry deleted.");
  }

  function exportBackup() {
    var payload = {
      format: "capital-notes-journal",
      version: 1,
      exportedAt: new Date().toISOString(),
      project: "Business & Investing Reflection Journal",
      entries: state.entries
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "business-investing-reflection-journal.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast(state.entries.length ? "Journal backup exported." : "Empty journal template exported.");
  }

  function importBackup(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        var entries = Array.isArray(parsed.entries) ? parsed.entries : [];
        if (!entries.every(isValidEntry)) throw new Error("Invalid entries");

        var confirmed = window.confirm(
          "Import " + entries.length + " entries? This will replace the journal currently saved in this browser."
        );
        if (!confirmed) return;

        state = { entries: entries };
        saveState();
        showToast("Journal backup imported.");
      } catch (error) {
        showToast("That file is not a valid journal backup.");
      } finally {
        importFile.value = "";
      }
    };
    reader.readAsText(file);
  }

  function showToast(message) {
    var toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2600);
  }

  document.querySelectorAll('[data-action="new-entry"]').forEach(function (button) {
    button.addEventListener("click", function () { openNewEntry(); });
  });

  document.querySelectorAll("[data-prompt]").forEach(function (button) {
    button.addEventListener("click", function () {
      openNewEntry({ prompt: button.getAttribute("data-prompt") || "" });
    });
  });

  document.querySelectorAll("[data-topic]").forEach(function (button) {
    button.addEventListener("click", function () {
      openNewEntry({ topic: button.getAttribute("data-topic") || "" });
    });
  });

  entryList.addEventListener("click", function (event) {
    var editButton = event.target.closest("[data-edit]");
    var deleteButton = event.target.closest("[data-delete]");
    if (editButton) openEditEntry(editButton.getAttribute("data-edit"));
    if (deleteButton) deleteEntry(deleteButton.getAttribute("data-delete"));
  });

  form.addEventListener("submit", handleSubmit);
  document.getElementById("close-dialog").addEventListener("click", closeDialog);
  document.getElementById("cancel-dialog").addEventListener("click", closeDialog);
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) closeDialog();
  });

  searchInput.addEventListener("input", renderEntries);
  topicFilter.addEventListener("change", renderEntries);
  document.getElementById("export-button").addEventListener("click", exportBackup);
  document.getElementById("import-button").addEventListener("click", function () {
    importFile.click();
  });
  importFile.addEventListener("change", function () {
    if (importFile.files && importFile.files[0]) importBackup(importFile.files[0]);
  });

  var navLinks = Array.from(document.querySelectorAll(".desktop-nav a"));
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute("href")); })
    .filter(Boolean);

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });

    sections.forEach(function (section) { observer.observe(section); });
  }

  render();
})();
