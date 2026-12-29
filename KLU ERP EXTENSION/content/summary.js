const TYPE_NAMES = {
    L: "Lecture",
    T: "Tutorial",
    P: "Practical",
    S: "Skill"
};

const courseSimState = {};


const SummaryRenderer = {

    render(courses, targetThreshold = 85) {

        const rows =
            AttendanceReader.getRows();

        rows.forEach(row => {

            row.querySelectorAll(
                ".attendance-summary, .attendance-bunk, .klu-course-sim"
            ).forEach(element => {

                element.remove();

            });

        });


        courses.forEach(course => {

            const courseRows =
                rows.filter(row => {

                    const cells =
                        row.querySelectorAll("td");

                    if (
                        cells.length < 10
                    ) {
                        return false;
                    }


                    const courseCode =
                        cells[1]
                            ?.textContent
                            .trim();


                    return (
                        courseCode ===
                        course.courseCode
                    );

                });


            if (
                courseRows.length === 0
            ) {
                return;
            }


            const firstRow =
                courseRows[0];


            const cells =
                firstRow.querySelectorAll(
                    "td"
                );


            if (
                cells.length < 10
            ) {
                return;
            }


            const courseNameCell =
                cells[2];


            if (!courseNameCell) {
                return;
            }


            const badge =
                document.createElement(
                    "span"
                );


            const percentage =
                Number(
                    course.percentage
                ) || 0;


            badge.className =
                `attendance-summary ${
                    percentage >= targetThreshold
                        ? "attendance-ok"
                        : "attendance-low"
                }`;


            badge.textContent =
                `${course.percentage}%`;


            courseNameCell.appendChild(
                badge
            );

            if (course.simPresent > 0 && course.simulatedPercentage !== null) {
                const simBadge = document.createElement("span");
                const simPct = Number(course.simulatedPercentage) || 0;
                simBadge.className = `attendance-summary klu-sim-badge ${
                    simPct >= targetThreshold ? "attendance-ok" : "attendance-low"
                }`;
                simBadge.textContent = `After +${course.simPresent} cls: ${simPct}%`;
                courseNameCell.appendChild(simBadge);
            }


            const isBelow = Boolean(course.isBelowTarget) && course.recover && Object.keys(course.recover).length > 0;
            const mapToRender = isBelow ? course.recover : course.bunking;

            if (
                mapToRender &&
                Object.keys(
                    mapToRender
                ).length > 0
            ) {

                const bunkInfo =
                    document.createElement(
                        "div"
                    );


                bunkInfo.className =
                    isBelow ? "attendance-bunk attendance-recover" : "attendance-bunk";


                const bunkTitle =
                    document.createElement(
                        "div"
                    );


                bunkTitle.textContent =
                    isBelow
                        ? `Attend next (${targetThreshold}%):`
                        : `Can bunk (${targetThreshold}%):`;


                bunkTitle.className =
                    "attendance-bunk-title";


                bunkInfo.appendChild(
                    bunkTitle
                );


                Object.entries(
                    mapToRender
                ).forEach(
                    ([type, count], idx) => {

                        const typeName =
                            TYPE_NAMES[type] ||
                            type;


                        const classText =
                            count === 1 ? "class" : "classes";

                        const prefix = idx > 0 ? "or " : "";


                        const bunkLine =
                            document.createElement(
                                "div"
                            );


                        bunkLine.textContent =
                            isBelow
                                ? `${prefix}${count} ${typeName} ${classText} continuously`
                                : `${prefix}${count} ${typeName} ${classText}`;


                        bunkInfo.appendChild(
                            bunkLine
                        );

                    }
                );


                courseNameCell.appendChild(
                    bunkInfo
                );

            }

            if (Array.isArray(course.components) && course.components.length > 0 && course.weightedConducted > 0) {
                const code = course.courseCode || "course";
                if (!courseSimState[code]) courseSimState[code] = {};
                const simBox = document.createElement("div");
                simBox.className = "klu-course-sim";

                const simHeader = document.createElement("div");
                simHeader.className = "klu-sim-title";
                simHeader.textContent = "Bunk this subject (LTPS):";
                simBox.appendChild(simHeader);

                const simRow = document.createElement("div");
                simRow.className = "klu-sim-row";

                const resultEl = document.createElement("div");
                resultEl.className = "klu-sim-result";

                const updateCourseSim = () => {
                    const state = courseSimState[code] || {};
                    let extraConducted = 0;
                    const parts = [];
                    course.components.forEach((comp) => {
                        const miss = Math.max(0, Number(state[comp.type] || 0));
                        if (miss > 0) {
                            extraConducted += comp.weight * miss;
                            parts.push(`${comp.type}×${miss}`);
                        }
                    });
                    if (extraConducted === 0) {
                        resultEl.textContent = "";
                        resultEl.className = "klu-sim-result";
                        return;
                    }
                    const simPct = Math.ceil((course.weightedAttended / (course.weightedConducted + extraConducted)) * 100);
                    resultEl.textContent = `Miss ${parts.join(", ")} → ${simPct}%`;
                    resultEl.className = `klu-sim-result visible ${
                        simPct >= targetThreshold ? "ok" : "low"
                    }`;
                };

                course.components.forEach((comp) => {
                    const chip = document.createElement("div");
                    chip.className = "klu-sim-chip";

                    const lbl = document.createElement("span");
                    lbl.className = "klu-sim-type";
                    lbl.textContent = comp.type;
                    lbl.title = TYPE_NAMES[comp.type] || comp.type;

                    const minus = document.createElement("button");
                    minus.type = "button";
                    minus.className = "klu-sim-step";
                    minus.textContent = "−";

                    const valSpan = document.createElement("span");
                    valSpan.className = "klu-sim-val";
                    valSpan.textContent = String(courseSimState[code][comp.type] || 0);

                    const plus = document.createElement("button");
                    plus.type = "button";
                    plus.className = "klu-sim-step";
                    plus.textContent = "+";

                    minus.addEventListener("click", (ev) => {
                        ev.stopPropagation();
                        const next = Math.max(0, Number(courseSimState[code][comp.type] || 0) - 1);
                        courseSimState[code][comp.type] = next;
                        valSpan.textContent = String(next);
                        updateCourseSim();
                    });

                    plus.addEventListener("click", (ev) => {
                        ev.stopPropagation();
                        const next = Math.min(25, Number(courseSimState[code][comp.type] || 0) + 1);
                        courseSimState[code][comp.type] = next;
                        valSpan.textContent = String(next);
                        updateCourseSim();
                    });

                    chip.appendChild(lbl);
                    chip.appendChild(minus);
                    chip.appendChild(valSpan);
                    chip.appendChild(plus);
                    simRow.appendChild(chip);
                });

                simBox.appendChild(simRow);
                simBox.appendChild(resultEl);
                updateCourseSim();
                courseNameCell.appendChild(simBox);
            }

        });

    }

};