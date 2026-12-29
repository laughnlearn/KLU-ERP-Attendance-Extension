const TYPE_NAMES = {
    L: "Lecture",
    T: "Tutorial",
    P: "Practical",
    S: "Skill"
};


const SummaryRenderer = {

    render(courses, targetThreshold = 85) {

        const rows =
            AttendanceReader.getRows();

        rows.forEach(row => {

            row.querySelectorAll(
                ".attendance-summary, .attendance-bunk"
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

            if (course.simMiss > 0 && course.simulatedPercentage !== null) {
                const simBadge = document.createElement("span");
                const simPct = Number(course.simulatedPercentage) || 0;
                simBadge.className = `attendance-summary klu-sim-badge ${
                    simPct >= targetThreshold ? "attendance-ok" : "attendance-low"
                }`;
                simBadge.textContent = `After -${course.simMiss} cls: ${simPct}%`;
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
                    ([type, count]) => {

                        const typeName =
                            TYPE_NAMES[type] ||
                            type;


                        const classText =
                            count === 1 ? "class" : "classes";


                        const bunkLine =
                            document.createElement(
                                "div"
                            );


                        bunkLine.textContent =
                            isBelow
                                ? `${count} ${typeName} ${classText} continuously`
                                : `${count} ${typeName} ${classText}`;


                        bunkInfo.appendChild(
                            bunkLine
                        );

                    }
                );


                courseNameCell.appendChild(
                    bunkInfo
                );

            }

        });

    }

};