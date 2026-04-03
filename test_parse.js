const { format, isValid } = require('date-fns');

function testParse(ts) {
    const extractDate = (ts) => ts.includes(',') ? ts.split(',')[0].trim() : ts.split(' ')[0].trim();
    const currentMsgDate = extractDate(ts);
    let displayDate = currentMsgDate;
    try {
        const parts = currentMsgDate.replace(/^[^\d]+|[^\d]+$/g, '').split(/[\/\.-]/);
        if (parts.length === 3) {
            let [p1, p2, p3] = parts.map(Number);
            let year = p3 < 100 ? p3 + 2000 : p3;
            let day = p1, month = p2;
            if (p2 > 12) { month = p1; day = p2; }
            const parsed = new Date(year, month - 1, day);
            if (isValid(parsed)) {
                displayDate = format(parsed, "eee, d MMM"); // Sun, 1 Mar
            }
        }
    } catch(e) { }
    console.log(ts, "->", displayDate);
}

testParse("1/3/26, 10:15 AM");
testParse("31/12/2023 - 10:15");
testParse("[12/04/23]");
testParse("1.3.26 10:15");
