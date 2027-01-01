let processCount = 0;

const colors = [
    "#3978bb", "#269c88", "#d99b38",
    "#9066c3", "#c96060", "#64748b"
];

// 新增程序
function addProcess(arrival = 0, burst = 3) {
    processCount++;

    const row = document.createElement("tr");
    row.dataset.id = processCount;

    row.innerHTML = `
        <td>P${processCount}</td>
        <td><input class="arrival" type="number"
            min="0" value="${arrival}"></td>
        <td><input class="burst" type="number"
            min="1" value="${burst}"></td>
        <td><button onclick="this.closest('tr').remove()">
            刪除
        </button></td>
    `;

    document.getElementById("processTable").appendChild(row);
}

// 讀取輸入資料
function getProcesses() {
    const rows = document.querySelectorAll("#processTable tr");

    const processes = Array.from(rows).map(row => ({
        id: Number(row.dataset.id),
        arrival: row.querySelector(".arrival").valueAsNumber,
        burst: row.querySelector(".burst").valueAsNumber
    }));

    if (!processes.length || processes.some(p =>
        !Number.isInteger(p.arrival) ||
        !Number.isInteger(p.burst) ||
        p.arrival < 0 || p.arrival > 10000 ||
        p.burst < 1 || p.burst > 1000
    )) {
        throw new Error("請輸入有效的程序參數。");
    }

    return processes;
}

// 讀取 Time Quantum
function getQuantum() {
    const q = document.getElementById("quantum").valueAsNumber;

    if (!Number.isInteger(q) || q <= 0) {
        throw new Error("Time Quantum 必須為正整數。");
    }

    return q;
}

// 排程演算法核心
function schedule(processes, algorithm, quantum = 2) {
    const pending = processes.map(p => ({
        ...p,
        remaining: p.burst
    })).sort((a, b) =>
        a.arrival - b.arrival || a.id - b.id
    );

    let time = 0;
    let index = 0;
    const ready = [];
    const gantt = [];
    const completed = [];

    function enqueue() {
        while (index < pending.length &&
               pending[index].arrival <= time) {
            ready.push(pending[index++]);
        }
    }

    while (index < pending.length || ready.length > 0) {
        enqueue();

        // CPU 閒置
        if (ready.length === 0) {
            const next = pending[index].arrival;

            gantt.push({
                id: 0,
                start: time,
                end: next
            });

            time = next;
            continue;
        }

        // SJF：選擇執行時間最短的程序
        if (algorithm === "SJF") {
            ready.sort((a, b) =>
                a.burst - b.burst ||
                a.arrival - b.arrival ||
                a.id - b.id
            );
        }

        const p = ready.shift();

        // RR：限制單次執行時間
        const duration = algorithm === "RR"
            ? Math.min(p.remaining, quantum)
            : p.remaining;

        gantt.push({
            id: p.id,
            start: time,
            end: time + duration
        });

        time += duration;
        p.remaining -= duration;

        // 將新抵達的程序加入佇列
        enqueue();

        if (p.remaining > 0) {
            ready.push(p);
        } else {
            p.completion = time;
            p.turnaround = time - p.arrival;
            p.waiting = p.turnaround - p.burst;

            completed.push(p);
        }
    }

    const avgWaiting = completed.reduce(
        (sum, p) => sum + p.waiting, 0
    ) / completed.length;

    const avgTurnaround = completed.reduce(
        (sum, p) => sum + p.turnaround, 0
    ) / completed.length;

    return {
        gantt,
        completed,
        avgWaiting,
        avgTurnaround
    };
}

// 繪製甘特圖
function drawGantt(gantt) {
    const chart = document.getElementById("ganttChart");
    chart.innerHTML = "";

    gantt.forEach(g => {
        const item = document.createElement("div");
        item.className = "gantt-item";

        const width = Math.max(35,
            Math.min(500, (g.end - g.start) * 35)
        );

        const color = g.id === 0
            ? "#94a3b8"
            : colors[(g.id - 1) % colors.length];

        item.style.width = width + "px";

        item.innerHTML = `
            <div class="gantt-block"
                 style="background:${color}"
                 title="${g.start} - ${g.end}">
                ${g.id === 0 ? "Idle" : "P" + g.id}
            </div>
            <div class="time-label">${g.start}</div>
        `;

        chart.appendChild(item);
    });

    const end = document.createElement("span");
    end.textContent = gantt[gantt.length - 1].end;
    end.style.alignSelf = "flex-end";
    chart.appendChild(end);
}

// 執行模擬
function simulate() {
    try {
        const algorithm =
            document.getElementById("algorithm").value;

        const quantum =
            algorithm === "RR" ? getQuantum() : 2;

        const result = schedule(
            getProcesses(), algorithm, quantum
        );

        drawGantt(result.gantt);

        document.getElementById("avgWaiting").textContent =
            result.avgWaiting.toFixed(2);

        document.getElementById("avgTurnaround").textContent =
            result.avgTurnaround.toFixed(2);

        document.getElementById("resultTable").innerHTML =
            result.completed.sort((a, b) => a.id - b.id)
                .map(p => `
                    <tr>
                        <td>P${p.id}</td>
                        <td>${p.completion}</td>
                        <td>${p.waiting}</td>
                        <td>${p.turnaround}</td>
                    </tr>
                `).join("");

    } catch (error) {
        alert(error.message);
    }
}

// 比較三種演算法
function compareAlgorithms() {
    try {
        const processes = getProcesses();
        const quantum = getQuantum();

        document.getElementById("comparisonTable").innerHTML =
            ["FCFS", "SJF", "RR"].map(algorithm => {
                const r = schedule(
                    processes, algorithm, quantum
                );

                return `
                    <tr>
                        <td>${algorithm}</td>
                        <td>${r.avgWaiting.toFixed(2)}</td>
                        <td>${r.avgTurnaround.toFixed(2)}</td>
                    </tr>
                `;
            }).join("");

    } catch (error) {
        alert(error.message);
    }
}

// 載入預設測試資料
function loadExample(number) {
    document.getElementById("processTable").innerHTML = "";
    document.getElementById("comparisonTable").innerHTML = "";
    processCount = 0;

    const examples = number === 1
        ? [[0, 5], [1, 3], [2, 2]]
        : [[0, 8], [1, 4], [2, 2], [3, 1]];

    examples.forEach(p => addProcess(p[0], p[1]));
    simulate();
}

// 切換 RR 時顯示 Time Quantum
document.getElementById("algorithm")
    .addEventListener("change", function () {
        document.getElementById("quantumArea").hidden =
            this.value !== "RR";
        simulate();
    });

// 初始化
loadExample(1);
