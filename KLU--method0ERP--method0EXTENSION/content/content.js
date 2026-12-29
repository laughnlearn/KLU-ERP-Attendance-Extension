(() => {

    const ATTENDANCE_PATH =
        "studentattendance/studentdailyattendance/searchgetinput";

    let lastDataSignature =
        null;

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

    async function handleAttendanceTable() {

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

        const currentSignature =
            getDataSignature(rows);

        if (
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
                    groupedCourses
                );

            if (
                calculatedCourses.length === 0
            ) {
                return;
            }

            SummaryRenderer.render(
                calculatedCourses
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