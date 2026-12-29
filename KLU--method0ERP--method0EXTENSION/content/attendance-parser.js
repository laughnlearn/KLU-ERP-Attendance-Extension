const AttendanceParser = (() => {

    function parse(rows) {

        return rows.map(row => {

            const cells =
                row.querySelectorAll("td");

            const courseCode =
                cells[1]
                    ?.textContent
                    .trim();

            const courseName =
                cells[2]
                    ?.childNodes[0]
                    ?.textContent
                    .trim()
                ||
                cells[2]
                    ?.textContent
                    .trim();

            const lectureType =
                cells[3]
                    ?.textContent
                    .trim()
                    .toUpperCase();

            const totalClasses =
                Number(
                    cells[8]
                        ?.textContent
                        .trim()
                );

            const attendedClasses =
                Number(
                    cells[9]
                        ?.textContent
                        .trim()
                );

            return {

                courseCode,

                courseName,

                lectureType,

                totalClasses,

                attendedClasses

            };

        }).filter(item =>

            item.courseCode &&
            item.courseName &&
            item.lectureType

        );

    }

    return {
        parse
    };

})();