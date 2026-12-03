/*
  FX Syndicate — student academy application.
  Vanilla JavaScript, no dependencies. Reads window.COURSE (see course-data.js).
  All dynamic text is set with textContent, never innerHTML.
*/
(() => {
  "use strict";

  const KEYS = {
    completed: "fxsyndicate.completed.v1",
    lastLesson: "fxsyndicate.lastLesson.v1"
  };

  const STATUS_INFO = {
    recorded: { label: "Recorded", tone: "ready" },
    "upload-pending": { label: "Upload pending", tone: "pending" },
    "coming-soon": { label: "Coming soon", tone: "muted" },
    live: { label: "Live session", tone: "live" }
  };

  const PLACEHOLDER_COPY = {
    "upload-pending": {
      title: "Recording being prepared",
      body: "This class has not been uploaded yet. It will appear here once it is available."
    },
    "coming-soon": {
      title: "Class coming soon",
      body: "This lesson has not been recorded yet. Check back later."
    },
    live: {
      title: "Live session details",
      body: "Joining details will be shared with students."
    }
  };

  const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{10,100}$/;
  const MOBILE_QUERY = "(max-width: 850px)";
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

  const $ = (selector) => document.querySelector(selector);

  function setText(selector, value) {
    const node = $(selector);
    if (node) node.textContent = value == null ? "" : String(value);
  }

  function warn(message) {
    if (window.console && typeof console.warn === "function") {
      console.warn("[FX Syndicate] " + message);
    }
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function asText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  /* Safe element builder. Strings become text nodes; never HTML. */
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value == null || value === false) return;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = String(value);
      else if (key.startsWith("on") && typeof value === "function") {
        node.addEventListener(key.slice(2), value);
      } else node.setAttribute(key, value === true ? "" : String(value));
    });
    children.flat(Infinity).forEach((child) => {
      if (child == null || child === false) return;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    });
    return node;
  }

  /* ---------- Storage (safe if disabled, full or corrupted) ---------- */

  const store = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; }
    },
    remove(key) {
      try { window.localStorage.removeItem(key); return true; } catch (_) { return false; }
    }
  };

  function storageWorks() {
    const probe = "fxsyndicate.probe";
    return store.set(probe, "1") && store.remove(probe);
  }

  /* ---------- Data normalisation and validation ---------- */

  function normalizeCourse(raw) {
    const result = { title: "", modules: [], lessons: [] };

    if (!raw || typeof raw !== "object") {
      warn("window.COURSE is missing. Check that course-data.js loads before app.js.");
      return result;
    }

    result.title = asText(raw.title);
    const seenIds = new Set();
    const rawModules = Array.isArray(raw.modules) ? raw.modules : [];

    rawModules.forEach((rawModule, moduleIndex) => {
      if (!rawModule || typeof rawModule.title !== "string") {
        warn(`Module ${moduleIndex + 1} skipped: it has no title.`);
        return;
      }

      const module = {
        id: asText(rawModule.id) || `module-${moduleIndex + 1}`,
        number: result.modules.length + 1,
        title: asText(rawModule.title),
        subtitle: asText(rawModule.subtitle),
        lessons: []
      };

      const rawLessons = Array.isArray(rawModule.lessons) ? rawModule.lessons : [];

      rawLessons.forEach((rawLesson) => {
        const id = rawLesson ? asText(rawLesson.id) : "";
        const title = rawLesson ? asText(rawLesson.title) : "";

        if (!id || !title) {
          warn(`A lesson in "${module.title}" was skipped: it needs an id and a title.`);
          return;
        }
        if (seenIds.has(id)) {
          warn(`Duplicate lesson id "${id}" was skipped. Give every lesson a unique id.`);
          return;
        }
        seenIds.add(id);

        const candidates = Array.isArray(rawLesson.videoOptions) && rawLesson.videoOptions.length
          ? rawLesson.videoOptions
          : (asText(rawLesson.videoId) ? [{ label: "Recording", videoId: rawLesson.videoId }] : []);

        const videos = [];
        candidates.forEach((option) => {
          const videoId = option ? asText(option.videoId) : "";
          if (!videoId) return;
          if (VIDEO_ID_PATTERN.test(videoId)) {
            videos.push({ label: asText(option.label) || "Recording", videoId });
          } else {
            warn(`Lesson "${id}" has an invalid Google Drive file ID and it was ignored.`);
          }
        });

        let status = STATUS_INFO[rawLesson.status] ? rawLesson.status : "coming-soon";
        if (videos.length) {
          status = "recorded";
        } else if (status === "recorded") {
          warn(`Lesson "${id}" is marked recorded but has no valid video ID. It is shown as coming soon.`);
          status = "coming-soon";
        }

        const lesson = {
          id,
          title,
          description: asText(rawLesson.description),
          duration: asText(rawLesson.duration),
          status,
          videos,
          notes: asText(rawLesson.notes),
          practiceTask: asText(rawLesson.practiceTask),
          moduleId: module.id,
          moduleTitle: module.title,
          moduleNumber: module.number,
          position: module.lessons.length + 1
        };

        module.lessons.push(lesson);
        result.lessons.push(lesson);
      });

      result.modules.push(module);
    });

    return result;
  }

  const course = normalizeCourse(window.COURSE);
  const lessonById = new Map(course.lessons.map((lesson) => [lesson.id, lesson]));
  const isPlayable = (lesson) => lesson.videos.length > 0;
  const playableLessons = course.lessons.filter(isPlayable);

  /* ---------- State ---------- */

  const state = {
    completed: new Set(),
    lastLessonId: null,
    selectedId: null,
    selectedVideoIndex: 0,
    query: "",
    expanded: new Set()
  };

  let storageOk = storageWorks();

  function loadCompleted() {
    const valid = new Set();
    let saved = [];
    const raw = store.get(KEYS.completed);

    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error("Saved progress is not a list.");
        saved = parsed;
      } catch (_) {
        warn("Saved progress could not be read and has been reset.");
        store.remove(KEYS.completed);
      }
    }

    saved.forEach((id) => {
      const lesson = typeof id === "string" ? lessonById.get(id) : null;
      if (lesson && isPlayable(lesson)) valid.add(id);
    });

    return valid;
  }

  function loadLastLesson() {
    const id = store.get(KEYS.lastLesson);
    return id && lessonById.has(id) ? id : null;
  }

  function persistCompleted() {
    storageOk = store.set(KEYS.completed, JSON.stringify([...state.completed]));
    updateStorageNotice();
  }

  function resumeTarget() {
    if (state.lastLessonId && lessonById.has(state.lastLessonId)) {
      return lessonById.get(state.lastLessonId);
    }
    return playableLessons.find((lesson) => !state.completed.has(lesson.id))
      || playableLessons[0]
      || course.lessons[0]
      || null;
  }

  /* ---------- URLs ---------- */

  function driveEmbedUrl(videoId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(videoId)}/preview`;
  }

  function driveViewUrl(videoId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(videoId)}/view`;
  }

  /* ---------- Rendering: dashboard ---------- */

  function renderDashboard() {
    const recorded = playableLessons.length;
    const done = state.completed.size;
    const percent = recorded ? Math.round((done / recorded) * 100) : 0;

    setText("#stat-modules", course.modules.length);
    setText("#stat-lessons", course.lessons.length);
    setText("#stat-recorded", recorded);
    setText("#stat-completed", done);

    setText("#progress-percent", `${percent}%`);
    setText("#progress-fraction", `${done} of ${recorded} recorded ${recorded === 1 ? "lesson" : "lessons"}`);
    setText("#progress-caption", !recorded
      ? "No recordings published yet"
      : percent === 100
        ? "Course completed — great work!"
        : done
          ? "Keep up the momentum"
          : "Ready when you are");

    $("#progress-bar").style.width = `${percent}%`;
    $("#progress-track").setAttribute("aria-valuenow", String(percent));

    renderContinueCard();
  }

  function renderContinueCard() {
    const target = resumeTarget();
    const button = $("#continue-btn");

    if (!target) {
      setText("#continue-title", "No lessons available yet");
      setText("#continue-meta", "Check back soon.");
      setText("#continue-status", "");
      button.disabled = true;
      return;
    }

    const done = state.completed.has(target.id);
    const statusLabel = done
      ? "Completed"
      : isPlayable(target)
        ? "Ready to watch"
        : STATUS_INFO[target.status].label;

    setText("#continue-title", target.title);
    setText("#continue-meta", `Module ${target.moduleNumber} · ${target.moduleTitle}`);
    setText("#continue-status", statusLabel);
    setText("#continue-label", state.lastLessonId ? "Continue learning" : "Start learning");
    button.disabled = false;
  }

  function updateStorageNotice() {
    $("#storage-notice").hidden = storageOk;
  }

  /* ---------- Rendering: curriculum ---------- */

  function matchesQuery(lesson, query) {
    return [lesson.title, lesson.description, lesson.moduleTitle]
      .join(" ")
      .toLowerCase()
      .includes(query);
  }

  function renderLessonItem(lesson) {
    const active = lesson.id === state.selectedId;
    const done = isPlayable(lesson) && state.completed.has(lesson.id);
    const info = done ? { label: "Completed", tone: "done" } : STATUS_INFO[lesson.status];

    return h("button", {
      type: "button",
      class: `lesson-item${active ? " active" : ""}${done ? " is-done" : ""}`,
      "aria-current": active ? "true" : null,
      onclick: () => selectLesson(lesson.id, { fromUser: true })
    },
      h("span", { class: "lesson-index", "aria-hidden": "true", text: done ? "✓" : `${lesson.moduleNumber}.${lesson.position}` }),
      h("span", { class: "lesson-info" },
        h("b", { text: lesson.title }),
        h("small", { text: lesson.duration || info.label })),
      h("span", { class: `status-badge tone-${info.tone}`, text: info.label })
    );
  }

  function toggleModule(moduleId) {
    if (state.expanded.has(moduleId)) state.expanded.delete(moduleId);
    else state.expanded.add(moduleId);
    renderCurriculum();
  }

  function clearSearch() {
    const input = $("#lesson-search");
    input.value = "";
    state.query = "";
    $("#search-clear").hidden = true;
    renderCurriculum();
    input.focus();
  }

  function renderCurriculum() {
    const list = $("#module-list");
    list.replaceChildren();

    if (!course.lessons.length) {
      list.append(h("div", { class: "empty-state", text: "Course content could not be loaded. Please refresh the page." }));
      return;
    }

    const query = state.query.trim().toLowerCase();
    let matches = 0;

    course.modules.forEach((module) => {
      const lessons = module.lessons.filter((lesson) => !query || matchesQuery(lesson, query));
      if (!lessons.length) return;
      matches += lessons.length;

      const expanded = Boolean(query) || state.expanded.has(module.id);
      const bodyId = `module-body-${module.id}`;
      const recordedCount = module.lessons.filter(isPlayable).length;
      const doneCount = module.lessons.filter((lesson) => isPlayable(lesson) && state.completed.has(lesson.id)).length;
      const percent = recordedCount ? Math.round((doneCount / recordedCount) * 100) : 0;

      const toggle = h("button", {
        type: "button",
        class: "module-toggle",
        "aria-expanded": String(expanded),
        "aria-controls": bodyId,
        onclick: () => toggleModule(module.id)
      },
        h("span", { class: "module-meta" },
          h("span", { class: "module-number", text: `MODULE ${pad(module.number)}` }),
          h("span", { class: "module-title", text: module.title }),
          module.subtitle ? h("span", { class: "module-sub", text: module.subtitle }) : null),
        h("span", { class: "module-side" },
          h("span", { class: "module-count", text: recordedCount ? `${doneCount}/${recordedCount}` : "No recordings" }),
          recordedCount ? h("span", { class: "module-bar", "aria-hidden": "true" },
            h("span", { style: `width:${percent}%` })) : null),
        h("span", { class: "chevron", "aria-hidden": "true" })
      );

      list.append(h("section", { class: "module" },
        h("h3", { class: "module-heading" }, toggle),
        h("div", { id: bodyId, class: "module-body", hidden: !expanded },
          lessons.map(renderLessonItem))
      ));
    });

    if (!matches) {
      list.append(h("div", { class: "empty-state" },
        h("p", { text: `No lessons match “${state.query.trim()}”.` }),
        h("button", { type: "button", class: "ghost-btn", onclick: clearSearch, text: "Clear search" })
      ));
    }
  }

  /* ---------- Rendering: player ---------- */

  function setDriveLink(videoId) {
    const link = $("#open-drive");
    if (videoId) {
      link.href = driveViewUrl(videoId);
      link.removeAttribute("aria-disabled");
      link.classList.remove("disabled");
      link.tabIndex = 0;
    } else {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.classList.add("disabled");
      link.tabIndex = -1;
    }
  }

  function showPlaceholder(lesson) {
    const copy = (lesson && PLACEHOLDER_COPY[lesson.status]) || {
      title: "Your class will appear here",
      body: "Select a lesson from the curriculum."
    };
    const body = lesson && lesson.status === "live" && lesson.notes ? lesson.notes : copy.body;

    $("#video-frame").replaceChildren(
      h("div", { class: "video-placeholder" },
        h("div", { class: "big-play", "aria-hidden": "true", text: "▶" }),
        h("strong", { text: copy.title }),
        h("span", { text: body }))
    );
  }

  function loadVideo(lesson, index) {
    const video = lesson.videos[index];
    const loadingText = h("span", { text: "Loading class…" });
    const loading = h("div", { class: "video-loading", role: "status" },
      h("span", { class: "spinner", "aria-hidden": "true" }),
      loadingText);

    const iframe = h("iframe", {
      src: driveEmbedUrl(video.videoId),
      title: `${lesson.title} — ${video.label}`,
      allow: "autoplay; fullscreen; picture-in-picture",
      allowfullscreen: true,
      referrerpolicy: "strict-origin-when-cross-origin"
    });
    iframe.addEventListener("load", () => loading.remove());

    $("#video-frame").replaceChildren(iframe, loading);

    window.setTimeout(() => {
      if (loading.isConnected) {
        loadingText.textContent = "Still loading? Use “Open in Google Drive” below.";
      }
    }, 15000);

    setDriveLink(video.videoId);
  }

  function renderVideo(lesson) {
    const choiceWrap = $("#video-choice-wrap");
    choiceWrap.replaceChildren();
    choiceWrap.hidden = true;
    $("#access-help").hidden = !lesson || !isPlayable(lesson);

    if (!lesson || !isPlayable(lesson)) {
      showPlaceholder(lesson);
      setDriveLink(null);
      return;
    }

    if (state.selectedVideoIndex >= lesson.videos.length) state.selectedVideoIndex = 0;

    if (lesson.videos.length > 1) {
      const select = h("select", {
        id: "video-choice",
        onchange: (event) => {
          state.selectedVideoIndex = Number(event.target.value) || 0;
          loadVideo(lesson, state.selectedVideoIndex);
        }
      }, lesson.videos.map((video, index) => h("option", {
        value: index,
        selected: index === state.selectedVideoIndex ? true : null,
        text: video.label
      })));

      choiceWrap.append(h("label", { for: "video-choice", text: "Recording" }), select);
      choiceWrap.hidden = false;
    }

    loadVideo(lesson, state.selectedVideoIndex);
  }

  function setStatusBadge(lesson) {
    const badge = $("#selected-status");
    if (!lesson) {
      badge.hidden = true;
      return;
    }
    const info = state.completed.has(lesson.id)
      ? { label: "Completed", tone: "done" }
      : STATUS_INFO[lesson.status];
    badge.hidden = false;
    badge.textContent = info.label;
    badge.className = `status-badge tone-${info.tone}`;
  }

  function renderPlayerInfo() {
    const lesson = lessonById.get(state.selectedId) || null;
    const button = $("#complete-btn");

    setStatusBadge(lesson);

    if (!lesson) {
      setText("#selected-module", "FX SYNDICATE COURSE");
      setText("#selected-title", "Select a lesson");
      setText("#selected-description", "Choose a lesson from the curriculum to begin.");
      setText("#selected-duration", "");
      $("#lesson-extras").replaceChildren();
      $("#lesson-extras").hidden = true;
      button.disabled = true;
      setText("#complete-hint", "");
      return;
    }

    const playable = isPlayable(lesson);
    const done = state.completed.has(lesson.id);

    setText("#selected-module", `Module ${lesson.moduleNumber} · ${lesson.moduleTitle}`);
    setText("#selected-title", lesson.title);
    setText("#selected-description", lesson.description || "Watch the class and review your notes.");
    setText("#selected-duration", lesson.duration);
    $("#selected-duration").hidden = !lesson.duration;

    const extras = $("#lesson-extras");
    extras.replaceChildren();
    if (lesson.notes) {
      extras.append(h("div", { class: "info-block" }, h("h4", { text: "Lesson notes" }), h("p", { text: lesson.notes })));
    }
    if (lesson.practiceTask) {
      extras.append(h("div", { class: "info-block" }, h("h4", { text: "Practice task" }), h("p", { text: lesson.practiceTask })));
    }
    extras.hidden = !extras.childElementCount;

    button.disabled = !playable;
    button.textContent = done ? "Undo complete" : "✓ Mark complete";
    button.classList.toggle("is-done", done);
    button.setAttribute("aria-pressed", String(done));

    setText("#complete-hint", playable
      ? (done ? "This lesson is counted in your progress." : "")
      : "Completion can be tracked once this class has a recording.");
  }

  function renderPlayer({ reloadVideo }) {
    renderPlayerInfo();
    if (reloadVideo) renderVideo(lessonById.get(state.selectedId) || null);
  }

  function renderAll() {
    renderDashboard();
    renderCurriculum();
    renderPlayer({ reloadVideo: false });
  }

  /* ---------- Actions ---------- */

  function announce(message) {
    setText("#live-status", message);
  }

  function selectLesson(id, { fromUser = false } = {}) {
    const lesson = lessonById.get(id);
    if (!lesson) return;

    state.selectedId = id;
    state.selectedVideoIndex = 0;
    state.lastLessonId = id;
    state.expanded.add(lesson.moduleId);
    store.set(KEYS.lastLesson, id);

    renderDashboard();
    renderCurriculum();
    renderPlayer({ reloadVideo: true });

    if (fromUser) {
      const behavior = REDUCED_MOTION.matches ? "auto" : "smooth";
      if (window.matchMedia(MOBILE_QUERY).matches) {
        $("#player").scrollIntoView({ behavior, block: "start" });
      }
      $("#selected-title").focus({ preventScroll: true });
    }
  }

  function toggleComplete() {
    const lesson = lessonById.get(state.selectedId);
    if (!lesson || !isPlayable(lesson)) return;

    const nowDone = !state.completed.has(lesson.id);
    if (nowDone) state.completed.add(lesson.id);
    else state.completed.delete(lesson.id);

    persistCompleted();
    renderPlayerInfo();
    renderDashboard();
    renderCurriculum();
    announce(nowDone ? `${lesson.title} marked complete.` : `${lesson.title} marked incomplete.`);
  }

  function bindEvents() {
    $("#complete-btn").addEventListener("click", toggleComplete);

    $("#continue-btn").addEventListener("click", () => {
      const target = resumeTarget();
      if (!target) return;
      selectLesson(target.id, { fromUser: false });
      $("#curriculum").scrollIntoView({ behavior: REDUCED_MOTION.matches ? "auto" : "smooth", block: "start" });
    });

    const input = $("#lesson-search");
    input.addEventListener("input", () => {
      state.query = input.value;
      $("#search-clear").hidden = !state.query;
      renderCurriculum();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && input.value) {
        event.preventDefault();
        clearSearch();
      }
    });
    $("#search-clear").addEventListener("click", clearSearch);

    const resetBtn = $("#reset-btn");
    const confirmBox = $("#reset-confirm");
    resetBtn.addEventListener("click", () => {
      confirmBox.hidden = false;
      resetBtn.hidden = true;
      $("#reset-no").focus();
    });
    $("#reset-no").addEventListener("click", () => {
      confirmBox.hidden = true;
      resetBtn.hidden = false;
      resetBtn.focus();
    });
    $("#reset-yes").addEventListener("click", () => {
      state.completed.clear();
      persistCompleted();
      confirmBox.hidden = true;
      resetBtn.hidden = false;
      renderAll();
      resetBtn.focus();
      announce("Progress has been reset.");
    });

    const backTop = $("#back-to-top");
    const onScroll = () => { backTop.hidden = window.scrollY < 600; };
    window.addEventListener("scroll", onScroll, { passive: true });
    backTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION.matches ? "auto" : "smooth" });
    });
    onScroll();
  }

  /* ---------- Init ---------- */

  function init() {
    setText("#year", new Date().getFullYear());

    state.completed = loadCompleted();
    state.lastLessonId = loadLastLesson();

    const initial = resumeTarget();
    state.selectedId = initial ? initial.id : null;
    if (initial) state.expanded.add(initial.moduleId);

    updateStorageNotice();
    bindEvents();
    renderAll();
    renderVideo(lessonById.get(state.selectedId) || null);
  }

  init();
})();
