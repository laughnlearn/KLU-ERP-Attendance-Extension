(() => {

    const ATTENDANCE_PATH =
        "studentattendance/studentdailyattendance/searchgetinput";

    const TARGET_STORAGE_KEY =
        "klu_erp_target_pct";

    const TARGET_OPTIONS = [85, 75, 65];

    let lastDataSignature =
        null;

    function getTargetThreshold() {
        try {
            const val = Number(localStorage.getItem(TARGET_STORAGE_KEY));
            if (TARGET_OPTIONS.includes(val)) return val;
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

        const label = document.createElement("span");
        label.className = "klu-target-label";
        label.textContent = "Target:";
        bar.appendChild(label);

        const activeVal = getTargetThreshold();
        TARGET_OPTIONS.forEach((pct) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = `${pct}%`;
            btn.dataset.pct = String(pct);
            btn.className = `klu-target-btn${pct === activeVal ? " active" : ""}`;
            btn.addEventListener("click", () => {
                setTargetThreshold(pct);
                bar.querySelectorAll(".klu-target-btn").forEach((b) => {
                    b.classList.toggle("active", Number(b.dataset.pct) === pct);
                });
                lastDataSignature = null;
                handleAttendanceTable(true);
            });
            bar.appendChild(btn);
        });

        resetBtn.insertAdjacentElement("afterend", bar);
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
            `${targetThreshold}|${getDataSignature(rows)}`;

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
                    targetThreshold
                );

            if (
                calculatedCourses.length === 0
            ) {
                return;
            }

            SummaryRenderer.render(
                calculatedCourses,
                targetThreshold
            );

        } catch (error) {

            console.error(
                "Attendance: Processing failed:",
                error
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

    function init() {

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