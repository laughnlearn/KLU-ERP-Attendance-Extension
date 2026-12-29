(() => {

    const ATTENDANCE_PATH =
        "studentattendance/studentdailyattendance/searchgetinput";

    const TIMETABLE_PATH =
        "universitymasteracademictimetableview";

    const KLU_HUB_TIMETABLE_URL =
        "https://klu-hub.web.app/";

    const TARGET_STORAGE_KEY =
        "klu_erp_target_pct";

    const TARGET_OPTIONS = [85, 75, 65];

    const PRESENT_OPTIONS = [0, 1, 2, 3, 5];

    let simPresentCount = 0;

    let lastCalculatedCourses = [];

    let lastDataSignature =
        null;

    function getTargetThreshold() {
        try {
            const val = Number(localStorage.getItem(TARGET_STORAGE_KEY));
            if (Number.isFinite(val) && val >= 1 && val <= 99) return val;
        } catch {}
        return 85;
    }

    function setTargetThreshold(val) {
        try {
            localStorage.setItem(TARGET_STORAGE_KEY, String(val));
        } catch {}
    }

    function ensureTargetSelector() {
        const existing = document.getElementById("klu-target-pct-bar");
        if (existing) return;

        const candidates = Array.from(
            document.querySelectorAll("button, input[type='reset'], input[type='button'], a.btn")
        );
        const resetBtn = candidates.find((el) => {
            const txt = (el.textContent || el.value || "").trim().toLowerCase();
            return txt === "reset";
        });
        if (!resetBtn || !resetBtn.parentElement) return;

        const bar = document.createElement("div");
        bar.id = "klu-target-pct-bar";
        bar.className = "klu-target-bar";

        const targetRow = document.createElement("div");
        targetRow.className = "klu-bar-group";

        const label = document.createElement("span");
        label.className = "klu-target-label";
        label.textContent = "Target:";
        targetRow.appendChild(label);

        const activeVal = getTargetThreshold();
        TARGET_OPTIONS.forEach((pct) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = `${pct}%`;
            btn.dataset.pct = String(pct);
            btn.className = `klu-target-btn${pct === activeVal ? " active" : ""}`;
            btn.addEventListener("click", () => {
                setTargetThreshold(pct);
                customInput.value = "";
                bar.querySelectorAll("[data-pct]").forEach((b) => {
                    b.classList.toggle("active", Number(b.dataset.pct) === pct);
                });
                lastDataSignature = null;
                handleAttendanceTable(true);
            });
            targetRow.appendChild(btn);
        });

        const customInput = document.createElement("input");
        customInput.type = "number";
        customInput.min = "1";
        customInput.max = "99";
        customInput.placeholder = "Custom %";
        customInput.title = "Enter any target % (1–99)";
        customInput.className = "klu-target-input";
        if (!TARGET_OPTIONS.includes(activeVal)) {
            customInput.value = String(activeVal);
        }
        customInput.addEventListener("input", () => {
            const val = Number(customInput.value);
            if (!Number.isFinite(val) || val < 1 || val > 99) return;
            setTargetThreshold(val);
            bar.querySelectorAll("[data-pct]").forEach((b) => {
                b.classList.toggle("active", Number(b.dataset.pct) === val);
            });
            lastDataSignature = null;
            handleAttendanceTable(true);
        });
        targetRow.appendChild(customInput);
        bar.appendChild(targetRow);

        const presentWrap = document.createElement("div");
        presentWrap.className = "klu-bar-group";
        const presentLbl = document.createElement("span");
        presentLbl.className = "klu-target-label";
        presentLbl.textContent = "Plan Present:";
        presentWrap.appendChild(presentLbl);

        const customPresentInput = document.createElement("input");
        customPresentInput.type = "number";
        customPresentInput.min = "0";
        customPresentInput.max = "200";
        customPresentInput.placeholder = "+Classes";
        customPresentInput.title = "Enter custom number of classes to attend";
        customPresentInput.className = "klu-target-input";

        PRESENT_OPTIONS.forEach((cnt) => {
            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.textContent = cnt === 0 ? "Now" : `+${cnt} cls`;
            pBtn.dataset.cnt = String(cnt);
            pBtn.className = `klu-target-btn${cnt === simPresentCount ? " active" : ""}`;
            pBtn.addEventListener("click", () => {
                simPresentCount = cnt;
                customPresentInput.value = "";
                presentWrap.querySelectorAll("[data-cnt]").forEach((b) => {
                    b.classList.toggle("active", Number(b.dataset.cnt) === cnt);
                });
                lastDataSignature = null;
                handleAttendanceTable(true);
            });
            presentWrap.appendChild(pBtn);
        });

        customPresentInput.addEventListener("input", () => {
            const raw = customPresentInput.value.trim();
            const val = raw === "" ? 0 : Math.max(0, Math.min(200, Math.floor(Number(raw))));
            if (!Number.isFinite(val)) return;
            simPresentCount = val;
            presentWrap.querySelectorAll("[data-cnt]").forEach((b) => {
                b.classList.toggle("active", Number(b.dataset.cnt) === val);
            });
            lastDataSignature = null;
            handleAttendanceTable(true);
        });
        presentWrap.appendChild(customPresentInput);
        bar.appendChild(presentWrap);

        const note = document.createElement("span");
        note.className = "klu-target-note";
        note.textContent = "Note: 1 class = 50 mins (Lecture, Practical & Skill)";
        bar.appendChild(note);

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "klu-copy-btn";
        copyBtn.textContent = "Copy Report";
        copyBtn.addEventListener("click", async () => {
            if (!lastCalculatedCourses.length) return;
            const target = getTargetThreshold();
            const lines = [`KLU Attendance Report (Target: ${target}%)`, ""];
            lastCalculatedCourses.forEach((c) => {
                const status = c.isBelowTarget
                    ? `Attend next: ${Object.entries(c.recover || {}).map(([t, n]) => `${n} ${t}`).join(", ")}`
                    : `Can bunk: ${Object.entries(c.bunking || {}).map(([t, n]) => `${n} ${t}`).join(", ")}`;
                lines.push(`• ${c.courseCode} (${c.courseName}): ${c.percentage}% — ${status}`);
            });
            try {
                await navigator.clipboard.writeText(lines.join("\n"));
                copyBtn.textContent = "Copied! ✓";
                copyBtn.classList.add("copied");
                setTimeout(() => {
                    copyBtn.textContent = "Copy Report";
                    copyBtn.classList.remove("copied");
                }, 2000);
            } catch {}
        });
        bar.appendChild(copyBtn);

        // Place full-width bar cleanly above the Attendance table instead of squeezed beside Reset
        const formRow = resetBtn.closest(".row") || resetBtn.closest("form");
        if (formRow && formRow.parentElement) {
            formRow.insertAdjacentElement("afterend", bar);
        } else {
            resetBtn.insertAdjacentElement("afterend", bar);
        }

        ensureCommunityFooter();
    }

    function ensureCommunityFooter(rows) {
        if (document.getElementById("klu-lnl-footer")) return;
        const sampleRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
        const table = sampleRow ? sampleRow.closest("table") : document.querySelector(".kv-grid-table, .grid-view table");
        if (!table) return;
        const anchor = table.closest(".panel, .box") || table.closest(".grid-view") || table.parentElement || table;
        const footer = document.createElement("div");
        footer.id = "klu-lnl-footer";
        footer.className = "klu-lnl-footer";
        footer.innerHTML = `
            <span class="klu-lnl-text">Attendance Calculator made by <strong>LaughNLearn Community</strong></span>
            <div class="klu-lnl-actions">
                <a href="https://www.whatsapp.com/channel/0029VahZYatElagxeLkcLD2B" target="_blank" rel="noopener" class="klu-lnl-wa">Join WhatsApp Channel</a>
                <a href="https://klu-hub.web.app/" target="_blank" rel="noopener" class="klu-lnl-hub">Open KLU Hub</a>
            </div>
        `;
        anchor.insertAdjacentElement("afterend", footer);
    }

    let processingScheduled =
        false;

    let isProcessing =
        false;

    function isAttendancePage() {

        const url =
            decodeURIComponent(
                window.location.href
            );

        return url.includes(
            ATTENDANCE_PATH
        );

    }

    function getDataSignature(rows) {

        return rows
            .map(row => {

                const cells =
                    row.querySelectorAll("td");

                return [

                    cells[1]
                        ?.textContent
                        .trim(),

                    cells[2]
                        ?.childNodes[0]
                        ?.textContent
                        .trim(),

                    cells[3]
                        ?.textContent
                        .trim(),

                    cells[8]
                        ?.textContent
                        .trim(),

                    cells[9]
                        ?.textContent
                        .trim()

                ].join(":");

            })
            .join("|");

    }

    async function handleAttendanceTable(force = false) {

        ensureTargetSelector();

        if (isProcessing) {
            return;
        }

        const rows =
            AttendanceReader.getRows();

        ensureCommunityFooter(rows);

        if (
            !rows ||
            rows.length === 0
        ) {

            lastDataSignature =
                null;

            return;

        }

        const targetThreshold = getTargetThreshold();
        const currentSignature =
            `${targetThreshold}|${simPresentCount}|${getDataSignature(rows)}`;

        if (
            !force &&
            currentSignature ===
            lastDataSignature
        ) {
            return;
        }

        isProcessing =
            true;

        lastDataSignature =
            currentSignature;

        try {

            const attendanceData =
                AttendanceParser.parse(
                    rows
                );

            if (
                attendanceData.length === 0
            ) {
                return;
            }

            const groupedCourses =
                CourseGrouper.group(
                    attendanceData
                );

            if (
                groupedCourses.length === 0
            ) {
                return;
            }

            const calculatedCourses =
                AttendanceCalculator.calculate(
                    groupedCourses,
                    targetThreshold,
                    simPresentCount
                );

            if (
                calculatedCourses.length === 0
            ) {
                return;
            }

            lastCalculatedCourses = calculatedCourses;

            SummaryRenderer.render(
                calculatedCourses,
                targetThreshold
            );

        } catch (error) {

            console.warn(
                "Attendance: Processing skipped:",
                error?.message || error
            );

        } finally {

            isProcessing =
                false;

        }

    }

    function scheduleProcessing() {

        if (processingScheduled) {
            return;
        }

        processingScheduled =
            true;

        setTimeout(() => {

            processingScheduled =
                false;

            handleAttendanceTable();

        }, 200);

    }

    function observePage() {

        const observer =
            new MutationObserver(
                mutations => {

                    const relevantChange =
                        mutations.some(
                            mutation => {

                                for (
                                    const node of
                                    mutation.addedNodes
                                ) {

                                    if (
                                        node.nodeType ===
                                        Node.ELEMENT_NODE
                                    ) {

                                        if (
                                            node.classList
                                                ?.contains(
                                                    "attendance-summary"
                                                )
                                        ) {

                                            continue;

                                        }

                                    }

                                    return true;

                                }

                                return false;

                            }
                        );

                    if (
                        relevantChange
                    ) {

                        scheduleProcessing();

                    }

                }
            );

        observer.observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );

    }

    function isTimetablePage() {
        const url = decodeURIComponent(window.location.href).toLowerCase();
        return url.includes(TIMETABLE_PATH) || url.includes("individualstudenttimetableget");
    }

    function findTimetableTable() {
        const tables = Array.from(document.querySelectorAll("table"));
        return tables.find((tbl) => {
            const text = (tbl.innerText || "").toLowerCase();
            return text.includes("mon") && text.includes("tue") && text.includes("wed");
        }) || null;
    }

    function extractTimetableTsv(table) {
        const rows = Array.from(table.querySelectorAll("tr"));
        return rows
            .map((tr) => {
                const cells = Array.from(tr.querySelectorAll("th, td"));
                return cells
                    .map((c) => (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim())
                    .join("\t");
            })
            .filter((line) => line.replace(/\t/g, "").trim().length > 0)
            .join("\n");
    }

    function injectTimetableHubBanner() {
        const table = findTimetableTable();
        if (!table || document.getElementById("klu-hub-tt-banner")) return;

        const banner = document.createElement("div");
        banner.id = "klu-hub-tt-banner";
        banner.className = "klu-hub-tt-banner";

        const info = document.createElement("div");
        info.className = "klu-hub-tt-info";
        info.innerHTML = `
            <span class="klu-hub-tt-title">KLU Hub Live Class Alerts</span>
            <span class="klu-hub-tt-sub">Add this timetable to KLU Hub to get live class status &amp; phone notifications.</span>
        `;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "klu-hub-tt-btn";
        btn.textContent = "Add Timetable to KLU Hub →";
        btn.addEventListener("click", () => {
            const tsv = extractTimetableTsv(table);
            if (!tsv) return;
            const encoded = btoa(unescape(encodeURIComponent(tsv)));
            const targetUrl = `${KLU_HUB_TIMETABLE_URL}?importTimetable=${encodeURIComponent(encoded)}#timetable`;
            window.open(targetUrl, "_blank", "noopener");
        });

        banner.appendChild(info);
        banner.appendChild(btn);
        table.parentElement?.insertBefore(banner, table);
    }

    function init() {

        if (isTimetablePage()) {
            injectTimetableHubBanner();
            const ttObserver = new MutationObserver(() => injectTimetableHubBanner());
            ttObserver.observe(document.body, { childList: true, subtree: true });
            return;
        }

        if (
            !isAttendancePage()
        ) {
            return;
        }

        scheduleProcessing();

        observePage();

    }

    init();

})();