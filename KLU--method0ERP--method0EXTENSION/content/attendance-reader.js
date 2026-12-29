const AttendanceReader = (() => {

    function getTable() {

        const tables = [
            ...document.querySelectorAll("table")
        ];

        const attendanceTable =
            tables.find(table => {

                const text =
                    table.innerText
                        .toLowerCase();

                return (
                    text.includes("course") &&
                    (
                        text.includes("attended") ||
                        text.includes("attendance")
                    )
                );

            });

        if (!attendanceTable) {
            return null;
        }

        return attendanceTable;

    }


    function getRows() {

        const table =
            getTable();

        if (!table) {
            return [];
        }

        const rows = [
            ...table.querySelectorAll(
                "tbody tr"
            )
        ].filter(row => {

            const cells =
                row.querySelectorAll("td");

            return cells.length > 0;

        });

        return rows;

    }


    return {

        getTable,

        getRows

    };

})();