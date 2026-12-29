const AttendanceCalculator = (() => {

    const WEIGHTS = {
        L: 100,
        T: 100,
        P: 50,
        S: 25
    };

    const DEFAULT_THRESHOLD = 85;

    function calculateBunk(
        weightedAttended,
        weightedConducted,
        classWeight,
        threshold = DEFAULT_THRESHOLD
    ) {

        if (
            !Number.isFinite(weightedAttended) ||
            !Number.isFinite(weightedConducted) ||
            !Number.isFinite(classWeight) ||
            classWeight <= 0
        ) {
            return 0;
        }

        const maximumBunk =
            (
                (weightedAttended * 100) /
                threshold -
                weightedConducted
            ) / classWeight;

        return Math.max(
            0,
            Math.floor(maximumBunk)
        );
    }

    function calculateRecover(
        weightedAttended,
        weightedConducted,
        classWeight,
        threshold = DEFAULT_THRESHOLD
    ) {
        if (
            !Number.isFinite(weightedAttended) ||
            !Number.isFinite(weightedConducted) ||
            !Number.isFinite(classWeight) ||
            classWeight <= 0 ||
            threshold >= 100
        ) {
            return 0;
        }
        const needed =
            (threshold * weightedConducted - weightedAttended * 100) /
            (classWeight * (100 - threshold));
        return Math.max(0, Math.ceil(needed));
    }

    function calculate(courses, threshold = DEFAULT_THRESHOLD, presentCount = 0) {
        const num = Number(threshold);
        const target = Number.isFinite(num) && num >= 1 && num <= 99 ? num : DEFAULT_THRESHOLD;
        const simPresent = Math.max(0, Math.min(200, Math.floor(Number(presentCount) || 0)));

        return courses.map(course => {

            const courseComponents =
                Array.isArray(course.components)
                    ? course.components
                    : [];

            let weightedAttended = 0;
            let weightedConducted = 0;

            const calculatedComponents = [];

            courseComponents.forEach(component => {

                const type =
                    String(
                        component.lectureType || ""
                    )
                        .trim()
                        .toUpperCase();

                const weight =
                    WEIGHTS[type];

                const conducted =
                    Number(
                        component.totalClasses
                    );

                const attended =
                    Number(
                        component.attendedClasses
                    );

                if (!weight) {
                    return;
                }

                if (
                    !Number.isFinite(conducted) ||
                    !Number.isFinite(attended) ||
                    conducted <= 0 ||
                    attended < 0 ||
                    attended > conducted
                ) {
                    return;
                }

                const componentWeightedAttended =
                    attended * weight;

                const componentWeightedConducted =
                    conducted * weight;

                weightedAttended +=
                    componentWeightedAttended;

                weightedConducted +=
                    componentWeightedConducted;

                calculatedComponents.push({
                    type,
                    attended,
                    conducted,
                    percentage:
                        (attended / conducted) * 100,
                    weight,
                    weightedAttended:
                        componentWeightedAttended,
                    weightedConducted:
                        componentWeightedConducted
                });

            });

            const rawPercentage =
                weightedConducted > 0
                    ? (
                        weightedAttended /
                        weightedConducted
                    ) * 100
                    : 0;

            const percentage =
                Math.ceil(rawPercentage);

            let simulatedPercentage = null;
            if (simPresent > 0 && weightedConducted > 0) {
                const extraAttended = calculatedComponents.reduce(
                    (sum, c) => sum + c.weight * simPresent,
                    0
                );
                const simRaw =
                    ((weightedAttended + extraAttended) / (weightedConducted + extraAttended)) * 100;
                simulatedPercentage = Math.ceil(simRaw);
            }

            const availableTypes =
                [
                    ...new Set(
                        calculatedComponents.map(
                            component =>
                                component.type
                        )
                    )
                ];

            const bunking = {};
            const recover = {};

            availableTypes.forEach(type => {

                bunking[type] =
                    calculateBunk(
                        weightedAttended,
                        weightedConducted,
                        WEIGHTS[type],
                        target
                    );

                recover[type] =
                    calculateRecover(
                        weightedAttended,
                        weightedConducted,
                        WEIGHTS[type],
                        target
                    );

            });

            console.log(
                "Attendance: Course calculation:",
                {
                    courseCode:
                        course.courseCode,

                    courseName:
                        course.courseName,

                    components:
                        calculatedComponents,

                    weightedAttended,

                    weightedConducted,

                    rawPercentage,

                    percentage,

                    bunking
                }
            );

            return {

                ...course,

                percentage,

                threshold:
                    target,

                weightedAttended,

                weightedConducted,

                components:
                    calculatedComponents,

                bunking,
                recover,
                isBelowTarget: rawPercentage < target,
                simulatedPercentage,
                simPresent

            };

        });

    }

    return {
        calculate
    };

})();