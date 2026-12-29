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
                        : percentage >= Math.max(0, targetThreshold - 10)
                            ? "attendance-warn"
                            : "attendance-low"
                }`;


            badge.textContent =
                `${course.percentage}%`;


            courseNameCell.appendChild(
                badge
            );


            if (
                course.bunking &&
                Object.keys(
                    course.bunking
                ).length > 0
            ) {

                const bunkInfo =
                    document.createElement(
                        "div"
                    );


                bunkInfo.className =
                    "attendance-bunk";


                const bunkTitle =
                    document.createElement(
                        "div"
                    );


                bunkTitle.textContent =
                    `Can bunk (${targetThreshold}%):`;


                bunkTitle.className =
                    "attendance-bunk-title";


                bunkInfo.appendChild(
                    bunkTitle
                );


                Object.entries(
                    course.bunking
                ).forEach(
                    ([type, count]) => {

                        const typeName =
                            TYPE_NAMES[type] ||
                            type;


                        const classText =
                            "classes";


                        const bunkLine =
                            document.createElement(
                                "div"
                            );


                        bunkLine.textContent =
                            `${count} ${typeName} ${classText}`;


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