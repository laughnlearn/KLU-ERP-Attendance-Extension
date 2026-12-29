const CourseGrouper = (() => {

    function group(attendanceData) {

        const courses =
            new Map();

        attendanceData.forEach(item => {

            if (
                !courses.has(
                    item.courseCode
                )
            ) {

                courses.set(
                    item.courseCode,
                    {

                        courseCode:
                            item.courseCode,

                        courseName:
                            item.courseName,

                        components: []

                    }
                );

            }

            courses
                .get(item.courseCode)
                .components
                .push({

                    lectureType:
                        item.lectureType,

                    totalClasses:
                        item.totalClasses,

                    attendedClasses:
                        item.attendedClasses

                });

        });

        return [
            ...courses.values()
        ];

    }

    return {
        group
    };

})();